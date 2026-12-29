import path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, resetDbForTests } from "@/db";
import { runSeed } from "@/db/seed";
import { adminUsers, attendanceSessions, mediaObjects } from "@/db/schema";
import { createSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { csvEscape, getClientIp, isSafePublicFetchUrl, verifySameOrigin } from "@/lib/security";
import { localPathFor, putObject } from "@/lib/storage";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as changePassword } from "@/app/api/auth/change-password/route";
import { GET as getMedia } from "@/app/api/media/[id]/route";
import { POST as createPhoto } from "@/app/api/admin/photos/route";
import { POST as createTeam } from "@/app/api/admin/team/route";
import { GET as listRegistrations } from "@/app/api/admin/registrations/route";
import { GET as getSummary } from "@/app/api/admin/summary/route";
import { POST as saveDayAttendance } from "@/app/api/admin/attendance/day/route";
import { POST as testMailer } from "@/app/api/admin/mailer/test/route";

function makeReq(
  url: string,
  init: {
    method?: string;
    body?: unknown;
    token?: string;
    headers?: Record<string, string>;
  } = {}
) {
  const headers = new Headers({
    host: "localhost:3000",
    ...(init.headers ?? {}),
  });
  if (init.body !== undefined) headers.set("content-type", "application/json");
  if (init.token) headers.set("cookie", `${SESSION_COOKIE_NAME}=${init.token}`);

  return new NextRequest(url, {
    method: init.method ?? "GET",
    headers,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
}

describe("Pen-test security controls & admin bug regressions", () => {
  const tokens: Record<string, string> = {};
  let privateDocId = "";
  let publicImgId = "";

  beforeAll(async () => {
    process.env.DATABASE_URL = "pglite://memory";
    process.env.STORAGE_DRIVER = "local";
    process.env.LOCAL_STORAGE_DIR = "./data/test-objects-pentest";
    delete process.env.SMTP_PASS;
    await resetDbForTests();
    await runSeed();

    const db = getDb();
    for (const uname of ["root", "documentation", "newsletter"]) {
      const [u] = await db
        .select()
        .from(adminUsers)
        .where(eq(adminUsers.username, uname))
        .limit(1);
      const sess = await createSession({ userId: u.id, ipAddress: "127.0.0.1" });
      tokens[uname] = sess.token;
    }

    // Store one private PDF and one public JPEG for authorization & attachment tests
    const pdfBytes = Buffer.from("%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n");
    const priv = await putObject({
      bucket: "private-docs",
      folder: "reports",
      buffer: pdfBytes,
      originalName: "secret.pdf",
    });
    const [privRow] = await db
      .insert(mediaObjects)
      .values({
        bucket: priv.bucket,
        objectKey: priv.objectKey,
        originalName: "secret.pdf",
        mimeType: priv.mimeType,
        sizeBytes: priv.sizeBytes,
        sha256: priv.sha256,
      })
      .returning();
    privateDocId = privRow.id;

    const jpgBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0, 0, 0, 0]);
    const pub = await putObject({
      bucket: "public-media",
      folder: "!!!",
      buffer: jpgBytes,
      originalName: "ok.jpg",
    });
    expect(pub.objectKey.startsWith("uploads/")).toBe(true);
    const [pubRow] = await db
      .insert(mediaObjects)
      .values({
        bucket: pub.bucket,
        objectKey: pub.objectKey,
        originalName: "ok.jpg",
        mimeType: pub.mimeType,
        sizeBytes: pub.sizeBytes,
        sha256: pub.sha256,
      })
      .returning();
    publicImgId = pubRow.id;
  });

  afterAll(async () => {
    await resetDbForTests();
  });

  it("blocks cross-site CSRF via Sec-Fetch-Site, null Origin, mismatched Origin, and mismatched Referer", () => {
    expect(
      verifySameOrigin(
        makeReq("http://localhost:3000/api/admin/news", {
          method: "POST",
          headers: { "sec-fetch-site": "cross-site" },
        })
      )
    ).toBe(false);

    expect(
      verifySameOrigin(
        makeReq("http://localhost:3000/api/admin/news", {
          method: "POST",
          headers: { origin: "null" },
        })
      )
    ).toBe(false);

    expect(
      verifySameOrigin(
        makeReq("http://localhost:3000/api/admin/news", {
          method: "POST",
          headers: { origin: "https://evil.example" },
        })
      )
    ).toBe(false);

    expect(
      verifySameOrigin(
        makeReq("http://localhost:3000/api/admin/news", {
          method: "POST",
          headers: { referer: "https://evil.example/attack" },
        })
      )
    ).toBe(false);

    expect(
      verifySameOrigin(
        makeReq("http://localhost:3000/api/admin/news", {
          method: "POST",
          headers: { origin: "http://localhost:3000" },
        })
      )
    ).toBe(true);
  });

  it("prevents storage path traversal and cross-bucket escapes", () => {
    expect(() => localPathFor("public-media", "../private-docs/secret.pdf")).toThrow();
    expect(() => localPathFor("public-media", "/etc/passwd")).toThrow();
    expect(() => localPathFor("public-media", "a/b\0.jpg")).toThrow();
    expect(() => localPathFor("public-media", "../../secret")).toThrow();

    const safe = localPathFor("public-media", "events/123.jpg");
    const expectedRoot = path.resolve(
      process.cwd(),
      process.env.LOCAL_STORAGE_DIR!,
      "public-media"
    );
    expect(safe.startsWith(expectedRoot + path.sep)).toBe(true);
  });

  it("sandboxes /api/media responses and protects private-docs from unauth & newsletter role", async () => {
    const anonPriv = await getMedia(
      makeReq(`http://localhost:3000/api/media/${privateDocId}`),
      { params: Promise.resolve({ id: privateDocId }) }
    );
    expect(anonPriv.status).toBe(403);

    const newsPriv = await getMedia(
      makeReq(`http://localhost:3000/api/media/${privateDocId}`, {
        token: tokens.newsletter,
      }),
      { params: Promise.resolve({ id: privateDocId }) }
    );
    expect(newsPriv.status).toBe(403);

    const pubRes = await getMedia(
      makeReq(`http://localhost:3000/api/media/${publicImgId}`),
      { params: Promise.resolve({ id: publicImgId }) }
    );
    expect(pubRes.status).toBe(200);
    expect(pubRes.headers.get("content-security-policy")).toContain("sandbox");
    expect(pubRes.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("blocks attaching private-docs or missing media UUIDs to public photos and team profiles", async () => {
    const photoPriv = await createPhoto(
      makeReq("http://localhost:3000/api/admin/photos", {
        method: "POST",
        token: tokens.root,
        body: { objectId: privateDocId, caption: "Exfil attempt", tag: "Session" },
      })
    );
    expect(photoPriv.status).toBe(400);

    const missingUuid = "00000000-0000-0000-0000-000000000000";
    const teamBad = await createTeam(
      makeReq("http://localhost:3000/api/admin/team", {
        method: "POST",
        token: tokens.root,
        body: {
          fullName: "Bad Ref Member",
          roleTitle: "Member",
          colorObjectId: missingUuid,
        },
      })
    );
    expect(teamBad.status).toBe(400);
  });

  it("blocks SSRF targets in isSafePublicFetchUrl", () => {
    expect(isSafePublicFetchUrl("http://scontent.cdninstagram.com/a.jpg")).toBe(false);
    expect(isSafePublicFetchUrl("https://localhost/admin")).toBe(false);
    expect(isSafePublicFetchUrl("https://127.0.0.1/secret")).toBe(false);
    expect(isSafePublicFetchUrl("https://169.254.169.254/latest/meta-data/")).toBe(false);
    expect(isSafePublicFetchUrl("https://10.0.0.5/internal")).toBe(false);
    expect(isSafePublicFetchUrl("https://172.16.0.1/internal")).toBe(false);
    expect(isSafePublicFetchUrl("https://192.168.1.1/router")).toBe(false);
    expect(isSafePublicFetchUrl("https://[::1]/loopback")).toBe(false);
    expect(isSafePublicFetchUrl("https://scontent.cdninstagram.com/media/123.jpg")).toBe(true);
  });

  it("guards CSV formulas even after leading whitespace", () => {
    expect(csvEscape("  =SUM(A1:A2)")).toBe("'  =SUM(A1:A2)");
    expect(csvEscape("\t+cmd|' /C calc'!A0")).toBe("'\t+cmd|' /C calc'!A0");
    expect(csvEscape("safe text")).toBe("safe text");
  });

  it("extracts client IP from the trusted rightmost X-Forwarded-For hop and honors TRUSTED_PROXY_HOPS", () => {
    const prevHops = process.env.TRUSTED_PROXY_HOPS;
    try {
      delete process.env.TRUSTED_PROXY_HOPS;
      expect(
        getClientIp(
          makeReq("http://localhost:3000/api/health", {
            headers: { "x-forwarded-for": "1.2.3.4, 203.0.113.9" },
          })
        )
      ).toBe("203.0.113.9");

      expect(
        getClientIp(
          makeReq("http://localhost:3000/api/health", {
            headers: { "x-forwarded-for": "1.2.3.4, , 198.51.100.7 , " },
          })
        )
      ).toBe("198.51.100.7");

      expect(
        getClientIp(
          makeReq("http://localhost:3000/api/health", {
            headers: { "x-real-ip": "192.0.2.55" },
          })
        )
      ).toBe("192.0.2.55");

      expect(getClientIp(makeReq("http://localhost:3000/api/health"))).toBe("127.0.0.1");

      process.env.TRUSTED_PROXY_HOPS = "2";
      expect(
        getClientIp(
          makeReq("http://localhost:3000/api/health", {
            headers: { "x-forwarded-for": "1.2.3.4, 203.0.113.9, 10.0.0.1" },
          })
        )
      ).toBe("203.0.113.9");
    } finally {
      if (prevHops === undefined) delete process.env.TRUSTED_PROXY_HOPS;
      else process.env.TRUSTED_PROXY_HOPS = prevHops;
    }
  });

  it("enforces global per-username lockout even when X-Forwarded-For is spoofed", async () => {
    let lastStatus = 0;
    for (let i = 0; i < 16; i += 1) {
      const res = await login(
        makeReq("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: { "x-forwarded-for": `203.0.113.${i + 1}` },
          body: { username: "newsletter", password: "wrong-password" },
        })
      );
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });

  it("enforces mustChangePassword on admin APIs, blocks password reuse, and rate-limits wrong current password", async () => {
    const db = getDb();
    await db
      .update(adminUsers)
      .set({ mustChangePassword: true })
      .where(eq(adminUsers.username, "documentation"));

    const blockedReg = await listRegistrations(
      makeReq("http://localhost:3000/api/admin/registrations", {
        token: tokens.documentation,
      })
    );
    expect(blockedReg.status).toBe(403);
    expect((await blockedReg.json()).code).toBe("PASSWORD_CHANGE_REQUIRED");

    const redactedSummary = await getSummary(
      makeReq("http://localhost:3000/api/admin/summary", {
        token: tokens.documentation,
      })
    );
    expect(redactedSummary.status).toBe(200);
    const sumBody = await redactedSummary.json();
    expect(sumBody.passwordChangeRequired).toBe(true);
    expect(sumBody.ops).toBeNull();

    // Reject reusing the exact same password
    const reuse = await changePassword(
      makeReq("http://localhost:3000/api/auth/change-password", {
        method: "POST",
        token: tokens.documentation,
        body: { currentPassword: "adminpassword", newPassword: "adminpassword" },
      })
    );
    expect(reuse.status).toBe(400);

    // Rate-limit repeated wrong current passwords and distinguish from session expiry
    let pwStatus = 0;
    let firstWrongCode = "";
    for (let i = 0; i < 6; i += 1) {
      const r = await changePassword(
        makeReq("http://localhost:3000/api/auth/change-password", {
          method: "POST",
          token: tokens.documentation,
          body: { currentPassword: "bad-current", newPassword: "NewStrongPassword!99" },
        })
      );
      if (i === 0) {
        firstWrongCode = ((await r.json()) as { code?: string }).code ?? "";
      }
      pwStatus = r.status;
    }
    expect(firstWrongCode).toBe("INVALID_CURRENT_PASSWORD");
    expect(pwStatus).toBe(429);

    // Reset flag for clean test state
    await db
      .update(adminUsers)
      .set({ mustChangePassword: false })
      .where(eq(adminUsers.username, "documentation"));
  });

  it("does not create ghost empty attendance sessions and rate-limits mailer test sends", async () => {
    const db = getDb();
    const emptySave = await saveDayAttendance(
      makeReq("http://localhost:3000/api/admin/attendance/day", {
        method: "POST",
        token: tokens.root,
        body: { date: "2027-03-14", dayTask: "   ", records: [] },
      })
    );
    expect(emptySave.status).toBe(200);
    expect((await emptySave.json()).daySession).toBeNull();
    const ghosts = await db
      .select()
      .from(attendanceSessions)
      .where(eq(attendanceSessions.sessionDate, "2027-03-14"));
    expect(ghosts.length).toBe(0);

    let mailerStatus = 0;
    for (let i = 0; i < 6; i += 1) {
      const r = await testMailer(
        makeReq("http://localhost:3000/api/admin/mailer/test", {
          method: "POST",
          token: tokens.root,
          body: { to: "admin@christuniversity.in" },
        })
      );
      mailerStatus = r.status;
    }
    expect(mailerStatus).toBe(429);
  });
});
