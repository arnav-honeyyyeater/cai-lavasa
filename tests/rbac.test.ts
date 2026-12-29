import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, resetDbForTests } from "@/db";
import { runSeed } from "@/db/seed";
import { adminUsers } from "@/db/schema";
import { createSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { POST as createNews } from "@/app/api/admin/news/route";
import { POST as createProject } from "@/app/api/admin/projects/route";
import { POST as createEvent } from "@/app/api/admin/events/route";
import { POST as createPlaybook } from "@/app/api/admin/playbooks/route";
import {
  GET as getAttendance,
  POST as createSessionRoute,
} from "@/app/api/admin/attendance/sessions/route";
import { POST as createTeam } from "@/app/api/admin/team/route";
import { GET as getAuditLogs } from "@/app/api/admin/audit-logs/route";
import { POST as subscribe } from "@/app/api/newsletter/subscribe/route";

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

describe("PostgreSQL RBAC enforcement across /api/admin/*", () => {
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

  it("rejects unauthenticated requests with 401", async () => {
    const res = await getAttendance(makeReq("http://localhost:3000/api/admin/attendance/sessions", {}));
    expect(res.status).toBe(401);
  });

  it("allows documentation account to manage attendance but blocks news and team writes", async () => {
    const okRes = await createSessionRoute(
      makeReq("http://localhost:3000/api/admin/attendance/sessions", {
        method: "POST",
        token: tokens.documentation,
        body: { title: "AI Ethics Seminar", sessionDate: "2026-12-12", category: "Workshop" },
      })
    );
    expect(okRes.status).toBe(201);

    const forbiddenNews = await createNews(
      makeReq("http://localhost:3000/api/admin/news", {
        method: "POST",
        token: tokens.documentation,
        body: { title: "Blocked", summary: "Documentation should not post news." },
      })
    );
    expect(forbiddenNews.status).toBe(403);

    const forbiddenAudit = await getAuditLogs(
      makeReq("http://localhost:3000/api/admin/audit-logs", { token: tokens.documentation })
    );
    expect(forbiddenAudit.status).toBe(403);
  });

  it("allows newsletter account to post news but blocks attendance and team writes", async () => {
    const okNews = await createNews(
      makeReq("http://localhost:3000/api/admin/news", {
        method: "POST",
        token: tokens.newsletter,
        body: {
          title: "New Spring Research Colloquium",
          summary: "Student teams present applied ML work at Block 4 Innovation Centre.",
          category: "Research",
          published: true,
        },
      })
    );
    expect(okNews.status).toBe(201);

    const forbiddenAtt = await getAttendance(
      makeReq("http://localhost:3000/api/admin/attendance/sessions", { token: tokens.newsletter })
    );
    expect(forbiddenAtt.status).toBe(403);

    const forbiddenTeam = await createTeam(
      makeReq("http://localhost:3000/api/admin/team", {
        method: "POST",
        token: tokens.newsletter,
        body: { fullName: "Test", roleTitle: "Lead", department: "Core Head" },
      })
    );
    expect(forbiddenTeam.status).toBe(403);

    const forbiddenProject = await createProject(
      makeReq("http://localhost:3000/api/admin/projects", {
        method: "POST",
        token: tokens.newsletter,
        body: {
          title: "Blocked Newsletter Project",
          summary: "Newsletter role cannot write projects.",
          problemStatement: "RBAC check for project creation.",
        },
      })
    );
    expect(forbiddenProject.status).toBe(403);

    const forbiddenEvent = await createEvent(
      makeReq("http://localhost:3000/api/admin/events", {
        method: "POST",
        token: tokens.newsletter,
        body: {
          title: "Blocked Newsletter Event",
          summary: "Newsletter role cannot write events.",
        },
      })
    );
    expect(forbiddenEvent.status).toBe(403);

    const okPlaybook = await createPlaybook(
      makeReq("http://localhost:3000/api/admin/playbooks", {
        method: "POST",
        token: tokens.newsletter,
        body: {
          department: "RBAC Test Dept",
          title: "Newsletter Role Playbook",
          summary: "Newsletter role is permitted to manage departmental playbooks.",
        },
      })
    );
    expect(okPlaybook.status).toBe(201);
  });

  it("allows root full access and records immutable audit logs", async () => {
    const teamRes = await createTeam(
      makeReq("http://localhost:3000/api/admin/team", {
        method: "POST",
        token: tokens.root,
        body: {
          fullName: "Dr. Ananya Rao",
          roleTitle: "Associate Professor, AI Systems",
          department: "Faculty",
          isFacultySpotlight: true,
        },
      })
    );
    expect(teamRes.status).toBe(201);

    const auditRes = await getAuditLogs(
      makeReq("http://localhost:3000/api/admin/audit-logs", { token: tokens.root })
    );
    expect(auditRes.status).toBe(200);
    const body = await auditRes.json();
    expect(body.logs.length).toBeGreaterThanOrEqual(3);
  });

  it("accepts valid public newsletter subscriptions", async () => {
    const res = await subscribe(
      makeReq("http://localhost:3000/api/newsletter/subscribe", {
        method: "POST",
        body: { email: "student@christuniversity.in" },
      })
    );
    expect(res.status).toBe(200);
  });
});
