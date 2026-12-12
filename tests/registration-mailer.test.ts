import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, resetDbForTests } from "@/db";
import { runSeed } from "@/db/seed";
import { adminUsers, committees, newsletterIssues, teamMembers } from "@/db/schema";
import { createSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { getMailerStatus } from "@/lib/mailer";
import { POST as submitRegistration } from "@/app/api/register/route";
import { GET as listRegistrations } from "@/app/api/admin/registrations/route";
import { PATCH as updateRegistration } from "@/app/api/admin/registrations/[id]/route";
import { POST as sendNewsletterIssue } from "@/app/api/admin/newsletters/[id]/send/route";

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

describe("Member registration & CHRIST email service", () => {
  const tokens: Record<string, string> = {};
  let npuId = "";
  let firstIssueId = "";

  beforeAll(async () => {
    process.env.DATABASE_URL = "pglite://memory";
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

    const [npu] = await db
      .select()
      .from(committees)
      .where(eq(committees.code, "NPU"))
      .limit(1);
    npuId = npu.id;

    const [issue] = await db.select().from(newsletterIssues).limit(1);
    firstIssueId = issue.id;
  });

  afterAll(async () => {
    await resetDbForTests();
  });

  it("defaults sender to ai.lavasa@christuniversity.in in queued mode without SMTP_PASS", () => {
    const status = getMailerStatus();
    expect(status.senderEmail).toBe("ai.lavasa@christuniversity.in");
    expect(status.configured).toBe(false);
  });

  it("validates, stores, and deduplicates public member registrations", async () => {
    const bad = await submitRegistration(
      makeReq("http://localhost:3000/api/register", {
        method: "POST",
        body: { fullName: "A", email: "not-an-email" },
      })
    );
    expect(bad.status).toBe(400);

    const created = await submitRegistration(
      makeReq("http://localhost:3000/api/register", {
        method: "POST",
        body: {
          fullName: "=Test Applicant",
          email: "applicant@christuniversity.in",
          registerNumber: "24112999",
          program: "BCA",
          yearOfStudy: "2nd Year Undergraduate",
          preferredCommitteeId: npuId,
          interests: "Building open-weight RAG pipelines",
        },
      })
    );
    expect(created.status).toBe(201);
    const createdBody = await created.json();
    expect(createdBody.referenceCode).toMatch(/^CAI-\d{4}-[0-9A-F]{4}$/);
    expect(createdBody.confirmationEmailStatus).toBe("queued");

    const dup = await submitRegistration(
      makeReq("http://localhost:3000/api/register", {
        method: "POST",
        body: {
          fullName: "Test Applicant",
          email: "applicant@christuniversity.in",
          registerNumber: "24112999",
          program: "BCA",
          yearOfStudy: "2nd Year Undergraduate",
        },
      })
    );
    expect(dup.status).toBe(409);
  });

  it("enforces RBAC on /api/admin/registrations, escapes CSV, and approves to team_members", async () => {
    const unauth = await listRegistrations(
      makeReq("http://localhost:3000/api/admin/registrations", {})
    );
    expect(unauth.status).toBe(401);

    const newsDenied = await listRegistrations(
      makeReq("http://localhost:3000/api/admin/registrations", { token: tokens.newsletter })
    );
    expect(newsDenied.status).toBe(403);

    const docsList = await listRegistrations(
      makeReq("http://localhost:3000/api/admin/registrations", { token: tokens.documentation })
    );
    expect(docsList.status).toBe(200);
    const { registrations } = await docsList.json();
    expect(registrations.length).toBe(1);
    expect(registrations[0].answers.interests).toContain("RAG");

    const csvRes = await listRegistrations(
      makeReq("http://localhost:3000/api/admin/registrations?format=csv", {
        token: tokens.root,
      })
    );
    expect(csvRes.status).toBe(200);
    const csvText = await csvRes.text();
    expect(csvText).toContain("'=Test Applicant");

    const approveRes = await updateRegistration(
      makeReq(`http://localhost:3000/api/admin/registrations/${registrations[0].id}`, {
        method: "PATCH",
        token: tokens.root,
        body: { status: "approved", addToTeam: true },
      }),
      { params: Promise.resolve({ id: registrations[0].id }) }
    );
    expect(approveRes.status).toBe(200);
    const approveBody = await approveRes.json();
    expect(approveBody.addedMemberId).toBeTruthy();

    const db = getDb();
    const [member] = await db
      .select()
      .from(teamMembers)
      .where(eq(teamMembers.id, approveBody.addedMemberId))
      .limit(1);
    expect(member.committeeId).toBe(npuId);
    expect(member.department).toBe("NPU");
  });

  it("enforces RBAC on newsletter broadcast and queues cleanly without SMTP_PASS", async () => {
    const docsDenied = await sendNewsletterIssue(
      makeReq(`http://localhost:3000/api/admin/newsletters/${firstIssueId}/send`, {
        method: "POST",
        token: tokens.documentation,
      }),
      { params: Promise.resolve({ id: firstIssueId }) }
    );
    expect(docsDenied.status).toBe(403);

    const ok = await sendNewsletterIssue(
      makeReq(`http://localhost:3000/api/admin/newsletters/${firstIssueId}/send`, {
        method: "POST",
        token: tokens.newsletter,
      }),
      { params: Promise.resolve({ id: firstIssueId }) }
    );
    expect(ok.status).toBe(200);
    const body = await ok.json();
    expect(body.status).toBe("queued");
    expect(body.senderEmail).toBe("ai.lavasa@christuniversity.in");
  });
});
