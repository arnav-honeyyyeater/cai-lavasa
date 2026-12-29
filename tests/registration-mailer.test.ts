import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, resetDbForTests } from "@/db";
import { runSeed } from "@/db/seed";
import { adminUsers, committees, newsletterIssues, teamMembers } from "@/db/schema";
import { createSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { getMailerStatus, renderRegistrationConfirmationEmail } from "@/lib/mailer";
import { POST as submitRegistration } from "@/app/api/register/route";
import { GET as listRegistrations } from "@/app/api/admin/registrations/route";
import { PATCH as updateRegistration } from "@/app/api/admin/registrations/[id]/route";
import { PATCH as updateIntakeSettings } from "@/app/api/admin/registration-settings/route";
import { POST as previewEmail } from "@/app/api/admin/registrations/email-preview/route";
import { POST as resendRegistrationEmail } from "@/app/api/admin/registrations/[id]/resend/route";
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
    delete process.env.SMTP_TEST_REDIRECT_TO;
    const status = getMailerStatus();
    expect(status.senderEmail).toBe("ai.lavasa@christuniversity.in");
    expect(status.configured).toBe(false);
    expect(status.testRedirectTo).toBeNull();

    process.env.SMTP_TEST_REDIRECT_TO = "arnav.sharma@bsccsdsh.christuniversity.in";
    expect(getMailerStatus().testRedirectTo).toBe(
      "arnav.sharma@bsccsdsh.christuniversity.in"
    );
    delete process.env.SMTP_TEST_REDIRECT_TO;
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

  it("enforces physical interview date when publishing intake open, blocks closed intake, and renders strict email template", async () => {
    // Reject opening without physical interview date
    const missingDate = await updateIntakeSettings(
      makeReq("http://localhost:3000/api/admin/registration-settings", {
        method: "PATCH",
        token: tokens.documentation,
        body: { isOpen: true, interviewDate: null },
      })
    );
    expect(missingDate.status).toBe(400);

    // Close registrations -> public /api/register returns 403
    const closedRes = await updateIntakeSettings(
      makeReq("http://localhost:3000/api/admin/registration-settings", {
        method: "PATCH",
        token: tokens.documentation,
        body: {
          isOpen: false,
          closedMessage: "Applications are closed until next semester.",
        },
      })
    );
    expect(closedRes.status).toBe(200);

    const blockedReg = await submitRegistration(
      makeReq("http://localhost:3000/api/register", {
        method: "POST",
        body: {
          fullName: "Blocked Student",
          email: "blocked@christuniversity.in",
          registerNumber: "25112001",
          program: "BCA",
          yearOfStudy: "1st Year Undergraduate",
        },
      })
    );
    expect(blockedReg.status).toBe(403);

    // Re-open with physical interview date, time, venue, and instructions
    const openRes = await updateIntakeSettings(
      makeReq("http://localhost:3000/api/admin/registration-settings", {
        method: "PATCH",
        token: tokens.documentation,
        body: {
          isOpen: true,
          cycleLabel: "Spring 2027 Intake",
          interviewDate: "2027-01-10",
          interviewTime: "4:00 PM - 5:30 PM IST",
          interviewVenue: "Block 4, Room 102, CHRIST Pune Lavasa",
          instructions: "Bring your Student ID and a brief project idea.",
        },
      })
    );
    expect(openRes.status).toBe(200);

    const regRes = await submitRegistration(
      makeReq("http://localhost:3000/api/register", {
        method: "POST",
        body: {
          fullName: "Priya Nair",
          email: "priya.nair@christuniversity.in",
          registerNumber: "25112077",
          program: "B.Tech CSE",
          yearOfStudy: "2nd Year Undergraduate",
          preferredCommitteeId: npuId,
        },
      })
    );
    expect(regRes.status).toBe(201);
    const regBody = await regRes.json();
    expect(regBody.interviewDate).toBe("2027-01-10");
    expect(regBody.interviewTime).toBe("4:00 PM - 5:30 PM IST");
    expect(regBody.interviewVenue).toContain("Block 4, Room 102");

    // Duplicate registerNumber with different email returns 409
    const dupRegNo = await submitRegistration(
      makeReq("http://localhost:3000/api/register", {
        method: "POST",
        body: {
          fullName: "Priya Duplicate",
          email: "other@christuniversity.in",
          registerNumber: "25112077",
          program: "B.Tech CSE",
          yearOfStudy: "2nd Year Undergraduate",
        },
      })
    );
    expect(dupRegNo.status).toBe(409);

    // Email renderer produces strict institutional HTML + text with escaped input and zero em-dashes
    const rendered = renderRegistrationConfirmationEmail({
      fullName: "<script>alert(1)</script> Priya",
      registerNumber: "25112077",
      program: "B.Tech CSE",
      yearOfStudy: "2nd Year Undergraduate",
      preferredCommitteeName: "NPU (R&D)",
      referenceCode: regBody.referenceCode,
      cycleLabel: "Spring 2027 Intake",
      interviewDate: "2027-01-10",
      interviewTime: "4:00 PM - 5:30 PM IST",
      interviewVenue: "Block 4, Room 102, CHRIST Pune Lavasa",
      instructions: "Bring your Student ID.",
    });
    expect(rendered.subject).toContain(regBody.referenceCode);
    expect(rendered.html).toContain("10 January 2027");
    expect(rendered.html).toContain("4:00 PM - 5:30 PM IST");
    expect(rendered.html).toContain("Block 4, Room 102");
    expect(rendered.html).toContain("MANDATORY PHYSICAL INTERVIEW SCHEDULE".toLowerCase().replace(/./g, (c) => c).toUpperCase().replace("MANDATORY PHYSICAL INTERVIEW SCHEDULE", "Mandatory Physical Interview Schedule"));
    expect(rendered.html).not.toContain("<script>");
    expect(rendered.html).toContain("&lt;script&gt;");
    expect(rendered.html).not.toContain("—");
    expect(rendered.text).toContain("10 January 2027");

    // Admin preview & resend endpoints work
    const prevRes = await previewEmail(
      makeReq("http://localhost:3000/api/admin/registrations/email-preview", {
        method: "POST",
        token: tokens.documentation,
        body: { interviewDate: "2027-01-15" },
      })
    );
    expect(prevRes.status).toBe(200);
    const prevBody = await prevRes.json();
    expect(prevBody.html).toContain("15 January 2027");

    const resendRes = await resendRegistrationEmail(
      makeReq(`http://localhost:3000/api/admin/registrations/${regBody.id}/resend`, {
        method: "POST",
        token: tokens.documentation,
        body: { useLatestSchedule: true },
      }),
      { params: Promise.resolve({ id: regBody.id }) }
    );
    expect(resendRes.status).toBe(200);
    expect((await resendRes.json()).mailResult.status).toBe("queued");

    // Invalid UUID returns 400 instead of 500
    const badId = await updateRegistration(
      makeReq("http://localhost:3000/api/admin/registrations/invalid-id", {
        method: "PATCH",
        token: tokens.root,
        body: { status: "approved" },
      }),
      { params: Promise.resolve({ id: "invalid-id" }) }
    );
    expect(badId.status).toBe(400);
  });
});
