import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, resetDbForTests } from "@/db";
import { runSeed } from "@/db/seed";
import { adminUsers, committees, teamMembers } from "@/db/schema";
import { createSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { parseInstagramCaption } from "@/lib/instagram-sync";
import { GET as getIgSyncStatus, POST as triggerIgSync } from "@/app/api/admin/instagram/sync/route";
import { PATCH as patchTeamMember } from "@/app/api/admin/team/[id]/route";

function makeReq(url: string, init: { method?: string; body?: unknown; token?: string }) {
  const headers = new Headers({
    host: "localhost:3000",
    origin: "http://localhost:3000",
  });
  if (init.body) headers.set("content-type", "application/json");
  if (init.token) headers.set("cookie", `${SESSION_COOKIE_NAME}=${init.token}`);

  return new NextRequest(url, {
    method: init.method ?? "GET",
    headers,
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
}

describe("Instagram sync & committee assignment", () => {
  const tokens: Record<string, string> = {};

  beforeAll(async () => {
    process.env.DATABASE_URL = "pglite://memory";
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
  });

  afterAll(async () => {
    await resetDbForTests();
  });

  it("parses Instagram captions cleanly without markdown, hashtags, or em-dashes", () => {
    const parsed = parseInstagramCaption(
      "**QWEN4 – The Next Step in Open-Weight AI.**\n\nMeet **Qwen4-35B-A3B**, an open-weight multimodal AI model.\n\n@cai.christlavasa #qwen4 #AI",
      new Date("2026-12-08T00:00:00Z")
    );
    expect(parsed.title).toBe("QWEN4: The Next Step in Open-Weight AI.");
    expect(parsed.title).not.toContain("**");
    expect(parsed.title).not.toContain("—");
    expect(parsed.summary).toContain("Qwen4-35B-A3B");
    expect(parsed.summary).not.toContain("#qwen4");
    expect(parsed.category).toBe("Research");
  });

  it("enforces RBAC on /api/admin/instagram/sync", async () => {
    const unauth = await getIgSyncStatus(
      makeReq("http://localhost:3000/api/admin/instagram/sync", {})
    );
    expect(unauth.status).toBe(401);

    const docsDenied = await triggerIgSync(
      makeReq("http://localhost:3000/api/admin/instagram/sync", {
        method: "POST",
        token: tokens.documentation,
      })
    );
    expect(docsDenied.status).toBe(403);

    const newsAllowed = await getIgSyncStatus(
      makeReq("http://localhost:3000/api/admin/instagram/sync", {
        token: tokens.newsletter,
      })
    );
    expect(newsAllowed.status).toBe(200);
    const data = await newsAllowed.json();
    expect(data.handle).toBe("@cai.christlavasa");
  });

  it("assigns a student member to one of the 7 committees via PATCH /api/admin/team/[id]", async () => {
    const db = getDb();
    const [arnav] = await db
      .select()
      .from(teamMembers)
      .where(eq(teamMembers.fullName, "Arnav Sharma"))
      .limit(1);
    const [npu] = await db
      .select()
      .from(committees)
      .where(eq(committees.code, "NPU"))
      .limit(1);

    expect(arnav).toBeDefined();
    expect(arnav.committeeId).toBeNull();
    expect(npu).toBeDefined();

    const res = await patchTeamMember(
      makeReq(`http://localhost:3000/api/admin/team/${arnav.id}`, {
        method: "PATCH",
        token: tokens.root,
        body: { committeeId: npu.id, roleTitle: "R&D Lead" },
      }),
      { params: Promise.resolve({ id: arnav.id }) }
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.member.committeeId).toBe(npu.id);
    expect(body.member.department).toBe("NPU");
    expect(body.member.roleTitle).toBe("R&D Lead");
  });
});
