import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb, resetDbForTests } from "@/db";
import { runSeed } from "@/db/seed";
import {
  adminUsers,
  auditLogs,
  committees,
  departmentPlaybooks,
  eventRsvps,
  events,
  mediaObjects,
  projects,
} from "@/db/schema";
import { createSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { escapeIcsText, foldIcsLine, generateEventIcs } from "@/lib/ics";
import {
  getPublicEventByIdOrSlug,
  getPublicEvents,
  getPublicNewsArchive,
  getPublicPlaybooks,
  getPublicProjects,
  getPublicTeamData,
} from "@/lib/public-data";
import { putObject } from "@/lib/storage";
import { GET as getIcs } from "@/app/api/events/[id]/ics/route";
import { POST as submitRsvp } from "@/app/api/events/[id]/rsvp/route";
import { GET as adminGetProjects, POST as adminCreateProject } from "@/app/api/admin/projects/route";
import {
  PATCH as adminPatchProject,
  DELETE as adminDeleteProject,
} from "@/app/api/admin/projects/[id]/route";
import { GET as adminGetEvents, POST as adminCreateEvent } from "@/app/api/admin/events/route";
import {
  PATCH as adminPatchEvent,
  DELETE as adminDeleteEvent,
} from "@/app/api/admin/events/[id]/route";
import {
  GET as adminGetRsvps,
  PATCH as adminPatchRsvp,
  DELETE as adminDeleteRsvp,
} from "@/app/api/admin/events/[id]/rsvps/route";
import { GET as adminGetPlaybooks, POST as adminCreatePlaybook } from "@/app/api/admin/playbooks/route";
import {
  PATCH as adminPatchPlaybook,
  DELETE as adminDeletePlaybook,
} from "@/app/api/admin/playbooks/[id]/route";
import { POST as adminCreateNews } from "@/app/api/admin/news/route";
import {
  PATCH as adminPatchNews,
  DELETE as adminDeleteNews,
} from "@/app/api/admin/news/[id]/route";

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
    origin: "http://localhost:3000",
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

describe("R4 Directories: Projects, Events (.ics + RSVP), Departmental Playbooks & Admin CRUD", () => {
  const tokens: Record<string, string> = {};
  let privateDocId = "";

  beforeAll(async () => {
    process.env.DATABASE_URL = "pglite://memory";
    process.env.STORAGE_DRIVER = "local";
    process.env.LOCAL_STORAGE_DIR = "./data/test-objects-r4";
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

    const pdfBytes = Buffer.from("%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n");
    const priv = await putObject({
      bucket: "private-docs",
      folder: "reports",
      buffer: pdfBytes,
      originalName: "internal.pdf",
    });
    const [privRow] = await db
      .insert(mediaObjects)
      .values({
        bucket: priv.bucket,
        objectKey: priv.objectKey,
        originalName: "internal.pdf",
        mimeType: priv.mimeType,
        sizeBytes: priv.sizeBytes,
        sha256: priv.sha256,
      })
      .returning();
    privateDocId = privRow.id;
  });

  afterAll(async () => {
    await resetDbForTests();
  });

  it("serves seeded projects, committee hubs (including T2I), partitioned events, and departmental playbooks", async () => {
    const allProjects = await getPublicProjects();
    expect(allProjects.length).toBeGreaterThanOrEqual(5);

    const t2iProjects = await getPublicProjects({ committeeCode: "T2I" });
    expect(t2iProjects.length).toBeGreaterThanOrEqual(1);
    expect(t2iProjects.every((p) => p.committeeCode === "T2I")).toBe(true);

    const teamData = await getPublicTeamData();
    const t2iMembers = teamData.members.filter((m) => m.committeeCode === "T2I");
    expect(t2iMembers).toHaveLength(0);
    expect(teamData.projects.some((p) => p.committeeCode === "T2I")).toBe(true);

    const eventsData = await getPublicEvents();
    expect(eventsData.upcoming.length).toBeGreaterThanOrEqual(3);
    expect(eventsData.past.length).toBeGreaterThanOrEqual(2);
    expect(eventsData.upcoming.every((e) => e.isUpcoming)).toBe(true);
    expect(eventsData.past.every((e) => !e.isUpcoming)).toBe(true);

    const playbooks = await getPublicPlaybooks();
    expect(playbooks).toHaveLength(4);
    expect(playbooks.some((pb) => pb.department === "School of Law")).toBe(true);
    expect(playbooks.every((pb) => pb.verificationChecklist.length > 0)).toBe(true);
  });

  it("treats TBA events (eventDate === null) as upcoming and rejects .ics download with 400", async () => {
    const db = getDb();
    const [tba] = await db
      .insert(events)
      .values({
        slug: "tba-ai-colloquium",
        title: "Spring AI Colloquium (Date TBA)",
        eventType: "seminar",
        eventDate: null,
        summary: "Upcoming campus colloquium whose exact date will be announced shortly.",
        rsvpEnabled: false,
        published: true,
      })
      .returning();

    const { upcoming } = await getPublicEvents();
    expect(upcoming.some((e) => e.id === tba.id && e.isUpcoming)).toBe(true);

    const tbaIcsRes = await getIcs(
      makeReq(`http://localhost:3000/api/events/${tba.slug}/ics`),
      { params: Promise.resolve({ id: tba.slug! }) }
    );
    expect(tbaIcsRes.status).toBe(400);

    await db.delete(events).where(eq(events.id, tba.id));
  });

  it("generates RFC 5545 compliant .ics files with IST->UTC conversion, VALUE=DATE, escaping, folding, and 404 on unpublished", async () => {
    expect(escapeIcsText("A, B; C\\D\nLine2")).toBe("A\\, B\\; C\\\\D\\nLine2");
    const longLine = `SUMMARY:${"X".repeat(120)}`;
    const folded = foldIcsLine(longLine);
    expect(folded).toContain("\r\n ");
    for (const seg of folded.split("\r\n")) {
      expect(new TextEncoder().encode(seg).length).toBeLessThanOrEqual(75);
    }

    const timedDefaultEnd = generateEventIcs({
      id: "evt-1",
      title: "Workshop, Part 1; Intro",
      eventDate: "2027-01-18",
      startTime: "14:00",
      endTime: null,
      venue: "Block 4, Lavasa",
      summary: "Summary line 1\nSummary line 2",
      dtStamp: new Date("2026-12-29T00:00:00Z"),
    });
    expect(timedDefaultEnd).toContain("\r\n");
    expect(timedDefaultEnd).toContain("DTSTART:20270118T083000Z");
    expect(timedDefaultEnd).toContain("DTEND:20270118T103000Z");
    expect(timedDefaultEnd).toContain("SUMMARY:Workshop\\, Part 1\\; Intro");

    const allDay = generateEventIcs({
      id: "evt-2",
      title: "Full Day Ideathon",
      eventDate: "2027-02-10",
      startTime: null,
      summary: "All day showcase",
      dtStamp: new Date("2026-12-29T00:00:00Z"),
    });
    expect(allDay).toContain("DTSTART;VALUE=DATE:20270210");
    expect(allDay).toContain("DTEND;VALUE=DATE:20270211");

    const icsRes = await getIcs(
      makeReq("http://localhost:3000/api/events/agentic-ai-systems-lab-2027/ics"),
      { params: Promise.resolve({ id: "agentic-ai-systems-lab-2027" }) }
    );
    expect(icsRes.status).toBe(200);
    expect(icsRes.headers.get("content-type")).toBe("text/calendar; charset=utf-8");
    expect(icsRes.headers.get("content-disposition")).toContain(".ics");
    const body = await icsRes.text();
    expect(body).toContain("BEGIN:VCALENDAR\r\n");
    expect(body).toContain("DTSTART:20270118T083000Z");
    expect(body).toContain("DTEND:20270118T110000Z");

    const db = getDb();
    const [hidden] = await db
      .insert(events)
      .values({
        slug: "hidden-ics-event",
        title: "Unpublished Session",
        eventType: "workshop",
        eventDate: "2027-03-05",
        summary: "Draft event not visible publicly.",
        published: false,
      })
      .returning();

    const hiddenIcs = await getIcs(
      makeReq(`http://localhost:3000/api/events/${hidden.id}/ics`),
      { params: Promise.resolve({ id: hidden.id }) }
    );
    expect(hiddenIcs.status).toBe(404);
    await db.delete(events).where(eq(events.id, hidden.id));
  });

  it("enforces 1-click RSVP creation, duplicate email 409, transactional capacity limit, past/disabled rejections, and zero public PII exposure", async () => {
    const db = getDb();

    // Past event RSVP rejection
    const pastRes = await submitRsvp(
      makeReq("http://localhost:3000/api/events/vidyalai-awareness-coimbatore-2026/rsvp", {
        method: "POST",
        body: { fullName: "Test Student", email: "past@christuniversity.in" },
      }),
      { params: Promise.resolve({ id: "vidyalai-awareness-coimbatore-2026" }) }
    );
    expect([400, 403]).toContain(pastRes.status);

    // Past event with rsvpEnabled=true explicitly returns 400
    const [pastOpen] = await db
      .insert(events)
      .values({
        slug: "past-open-rsvp-check",
        title: "Past Open RSVP Check",
        eventType: "workshop",
        eventDate: "2025-11-01",
        summary: "Past event with RSVP flag set.",
        rsvpEnabled: true,
        published: true,
      })
      .returning();
    const pastOpenRes = await submitRsvp(
      makeReq(`http://localhost:3000/api/events/${pastOpen.id}/rsvp`, {
        method: "POST",
        body: { fullName: "Test Student", email: "past2@christuniversity.in" },
      }),
      { params: Promise.resolve({ id: pastOpen.id }) }
    );
    expect(pastOpenRes.status).toBe(400);
    await db.delete(events).where(eq(events.id, pastOpen.id));

    // Create a capacity-2 upcoming event for deterministic RSVP tests
    const [capEvent] = await db
      .insert(events)
      .values({
        slug: "cap-two-workshop-test",
        title: "Capacity Two Workshop",
        eventType: "workshop",
        eventDate: "2027-04-10",
        startTime: "14:00",
        endTime: "16:00",
        summary: "Testing transactional capacity and duplicate email handling.",
        rsvpEnabled: true,
        maxCapacity: 2,
        published: true,
      })
      .returning();

    // Cross-origin blocked
    const csrfRes = await submitRsvp(
      makeReq(`http://localhost:3000/api/events/${capEvent.slug}/rsvp`, {
        method: "POST",
        headers: { origin: "https://evil.example" },
        body: { fullName: "Evil User", email: "evil@christuniversity.in" },
      }),
      { params: Promise.resolve({ id: capEvent.slug! }) }
    );
    expect(csrfRes.status).toBe(403);

    // 1st RSVP succeeds
    const first = await submitRsvp(
      makeReq(`http://localhost:3000/api/events/${capEvent.slug}/rsvp`, {
        method: "POST",
        headers: { "x-forwarded-for": "198.51.100.11" },
        body: {
          fullName: "Aarav Mehta",
          email: "Aarav.Mehta@christuniversity.in",
          registerNumber: "2420001",
          department: "BSc Data Science",
        },
      }),
      { params: Promise.resolve({ id: capEvent.slug! }) }
    );
    expect(first.status).toBe(201);
    expect(await first.json()).toEqual({ ok: true, rsvpCount: 1, seatsRemaining: 1 });

    // Duplicate email (case-insensitive) -> 409
    const dup = await submitRsvp(
      makeReq(`http://localhost:3000/api/events/${capEvent.slug}/rsvp`, {
        method: "POST",
        headers: { "x-forwarded-for": "198.51.100.12" },
        body: {
          fullName: "Aarav Duplicate",
          email: "aarav.mehta@christuniversity.in",
        },
      }),
      { params: Promise.resolve({ id: capEvent.slug! }) }
    );
    expect(dup.status).toBe(409);

    // 2nd distinct RSVP fills capacity
    const second = await submitRsvp(
      makeReq(`http://localhost:3000/api/events/${capEvent.slug}/rsvp`, {
        method: "POST",
        headers: { "x-forwarded-for": "198.51.100.13" },
        body: {
          fullName: "Diya Nair",
          email: "diya.nair@christuniversity.in",
          registerNumber: "2420002",
          department: "BBA LLB",
        },
      }),
      { params: Promise.resolve({ id: capEvent.slug! }) }
    );
    expect(second.status).toBe(201);
    expect(await second.json()).toEqual({ ok: true, rsvpCount: 2, seatsRemaining: 0 });

    // 3rd distinct RSVP rejected at capacity -> 409
    const third = await submitRsvp(
      makeReq(`http://localhost:3000/api/events/${capEvent.slug}/rsvp`, {
        method: "POST",
        headers: { "x-forwarded-for": "198.51.100.14" },
        body: {
          fullName: "Rohan Iyer",
          email: "rohan.iyer@christuniversity.in",
        },
      }),
      { params: Promise.resolve({ id: capEvent.slug! }) }
    );
    expect(third.status).toBe(409);

    // Public helper exposes only aggregate count, never attendee PII
    const publicDetail = await getPublicEventByIdOrSlug(capEvent.id);
    expect(publicDetail?.rsvpCount).toBe(2);
    expect(publicDetail?.seatsRemaining).toBe(0);
    expect(publicDetail?.isFull).toBe(true);
    const serialized = JSON.stringify(publicDetail);
    expect(serialized).not.toContain("aarav.mehta@christuniversity.in");
    expect(serialized).not.toContain("2420001");

    await db.delete(events).where(eq(events.id, capEvent.id));
  });

  it("supports full admin CRUD, RBAC, CSV export escaping, News bodyMarkdown, and audit logging", async () => {
    const db = getDb();
    const [t2i] = await db
      .select()
      .from(committees)
      .where(eq(committees.code, "T2I"))
      .limit(1);

    // --- Projects CRUD & RBAC ---
    const nlForbiddenProj = await adminCreateProject(
      makeReq("http://localhost:3000/api/admin/projects", {
        method: "POST",
        token: tokens.newsletter,
        body: {
          title: "Newsletter Should Not Create Project",
          summary: "Blocked by RBAC check.",
          problemStatement: "RBAC must reject newsletter role.",
        },
      })
    );
    expect(nlForbiddenProj.status).toBe(403);

    const badMediaProj = await adminCreateProject(
      makeReq("http://localhost:3000/api/admin/projects", {
        method: "POST",
        token: tokens.documentation,
        body: {
          title: "Private Media Reference Attempt",
          summary: "Should fail verifyPublicMediaId check.",
          problemStatement: "Blocks attaching private-docs UUIDs.",
          coverObjectId: privateDocId,
        },
      })
    );
    expect(badMediaProj.status).toBe(400);

    const projCreate = await adminCreateProject(
      makeReq("http://localhost:3000/api/admin/projects", {
        method: "POST",
        token: tokens.documentation,
        body: {
          title: "Lavasa Visual Prompt Guide",
          slug: "lavasa-visual-prompt-guide",
          summary: "Curated design-system prompt templates for student posters.",
          problemStatement: "Maintain cohesive visual craft across chapter deliverables.",
          committeeId: t2i.id,
          builders: ["T2I Student Lead"],
          techStack: ["Recraft", "Figma"],
          status: "active",
          githubUrl: "javascript:alert(1)",
          demoUrl: "https://example.org/demo",
          featured: true,
          published: true,
        },
      })
    );
    expect(projCreate.status).toBe(201);
    const createdProj = (await projCreate.json()).project;
    expect(createdProj.githubUrl).toBeNull();
    expect(createdProj.demoUrl).toBe("https://example.org/demo");

    const projList = await adminGetProjects(
      makeReq("http://localhost:3000/api/admin/projects", { token: tokens.documentation })
    );
    expect(projList.status).toBe(200);

    const projPatch = await adminPatchProject(
      makeReq(`http://localhost:3000/api/admin/projects/${createdProj.id}`, {
        method: "PATCH",
        token: tokens.root,
        body: { status: "completed", published: true },
      }),
      { params: Promise.resolve({ id: createdProj.id }) }
    );
    expect(projPatch.status).toBe(200);

    const publicProj = await getPublicProjects({ committeeCode: "T2I" });
    expect(publicProj.some((p) => p.slug === "lavasa-visual-prompt-guide" && p.status === "completed")).toBe(
      true
    );

    const projDelete = await adminDeleteProject(
      makeReq(`http://localhost:3000/api/admin/projects/${createdProj.id}`, {
        method: "DELETE",
        token: tokens.root,
      }),
      { params: Promise.resolve({ id: createdProj.id }) }
    );
    expect(projDelete.status).toBe(200);

    // --- Events + RSVPs Admin CRUD, CSV export & RBAC ---
    const nlForbiddenEvt = await adminCreateEvent(
      makeReq("http://localhost:3000/api/admin/events", {
        method: "POST",
        token: tokens.newsletter,
        body: {
          title: "Newsletter Blocked Event",
          summary: "Newsletter role cannot manage events.",
        },
      })
    );
    expect(nlForbiddenEvt.status).toBe(403);

    const missingDateRsvpEvt = await adminCreateEvent(
      makeReq("http://localhost:3000/api/admin/events", {
        method: "POST",
        token: tokens.documentation,
        body: {
          title: "RSVP Without Date",
          summary: "Should fail because rsvpEnabled requires eventDate.",
          rsvpEnabled: true,
          eventDate: null,
        },
      })
    );
    expect(missingDateRsvpEvt.status).toBe(400);

    const evtCreate = await adminCreateEvent(
      makeReq("http://localhost:3000/api/admin/events", {
        method: "POST",
        token: tokens.documentation,
        body: {
          title: "Evaluations & Grounding Clinic",
          slug: "evals-grounding-clinic-test",
          eventType: "workshop",
          eventDate: "2027-05-15",
          startTime: "15:00",
          endTime: "17:00",
          venue: "Block 4 Lab",
          summary: "Hands-on clinic evaluating retrieval faithfulness and prompt safety.",
          committeeId: t2i.id,
          rsvpEnabled: true,
          maxCapacity: 30,
          published: true,
        },
      })
    );
    expect(evtCreate.status).toBe(201);
    const createdEvt = (await evtCreate.json()).event;

    const evtList = await adminGetEvents(
      makeReq("http://localhost:3000/api/admin/events", { token: tokens.documentation })
    );
    expect(evtList.status).toBe(200);

    // Submit an RSVP with a formula-like name to test CSV injection escaping
    const formulaRsvp = await submitRsvp(
      makeReq(`http://localhost:3000/api/events/${createdEvt.id}/rsvp`, {
        method: "POST",
        headers: { "x-forwarded-for": "198.51.100.88" },
        body: {
          fullName: "=CMD('calc')",
          email: "csv.guard@christuniversity.in",
          registerNumber: "2420999",
          department: "Data Science",
        },
      }),
      { params: Promise.resolve({ id: createdEvt.id }) }
    );
    expect(formulaRsvp.status).toBe(201);

    const rsvpListRes = await adminGetRsvps(
      makeReq(`http://localhost:3000/api/admin/events/${createdEvt.id}/rsvps`, {
        token: tokens.documentation,
      }),
      { params: Promise.resolve({ id: createdEvt.id }) }
    );
    expect(rsvpListRes.status).toBe(200);
    const rsvpListBody = await rsvpListRes.json();
    expect(rsvpListBody.confirmedCount).toBe(1);
    const rsvpRecordId = rsvpListBody.rsvps[0].id as string;

    const csvRes = await adminGetRsvps(
      makeReq(`http://localhost:3000/api/admin/events/${createdEvt.id}/rsvps?format=csv`, {
        token: tokens.documentation,
      }),
      { params: Promise.resolve({ id: createdEvt.id }) }
    );
    expect(csvRes.status).toBe(200);
    const csvText = await csvRes.text();
    expect(csvText).toContain("'=CMD('calc')");

    const patchRsvpRes = await adminPatchRsvp(
      makeReq(`http://localhost:3000/api/admin/events/${createdEvt.id}/rsvps`, {
        method: "PATCH",
        token: tokens.root,
        body: { rsvpId: rsvpRecordId, status: "cancelled" },
      }),
      { params: Promise.resolve({ id: createdEvt.id }) }
    );
    expect(patchRsvpRes.status).toBe(200);

    const delRsvpRes = await adminDeleteRsvp(
      makeReq(`http://localhost:3000/api/admin/events/${createdEvt.id}/rsvps?rsvpId=${rsvpRecordId}`, {
        method: "DELETE",
        token: tokens.root,
      }),
      { params: Promise.resolve({ id: createdEvt.id }) }
    );
    expect(delRsvpRes.status).toBe(200);

    const patchEvtRes = await adminPatchEvent(
      makeReq(`http://localhost:3000/api/admin/events/${createdEvt.id}`, {
        method: "PATCH",
        token: tokens.root,
        body: { venue: "Block 4 Auditorium" },
      }),
      { params: Promise.resolve({ id: createdEvt.id }) }
    );
    expect(patchEvtRes.status).toBe(200);

    const delEvtRes = await adminDeleteEvent(
      makeReq(`http://localhost:3000/api/admin/events/${createdEvt.id}`, {
        method: "DELETE",
        token: tokens.root,
      }),
      { params: Promise.resolve({ id: createdEvt.id }) }
    );
    expect(delEvtRes.status).toBe(200);

    // --- Playbooks Admin CRUD & RBAC ---
    const unauthPlaybook = await adminGetPlaybooks(
      makeReq("http://localhost:3000/api/admin/playbooks")
    );
    expect(unauthPlaybook.status).toBe(401);

    const pbCreate = await adminCreatePlaybook(
      makeReq("http://localhost:3000/api/admin/playbooks", {
        method: "POST",
        token: tokens.newsletter,
        body: {
          department: "Psychology",
          title: "Qualitative Coding & Ethics Workflow",
          slug: "psychology-playbook-test",
          summary: "Privacy-first thematic synthesis and literature mapping workflow.",
          recommendedToolIds: ["notebooklm", "elicit"],
          starterPrompts: [
            {
              title: "Codebook Theme Extraction",
              toolId: "notebooklm",
              prompt: "Summarize recurring themes from anonymized sample transcripts only.",
            },
          ],
          verificationChecklist: [
            "Anonymize all participant identifiers before uploading any text.",
          ],
          published: true,
        },
      })
    );
    expect(pbCreate.status).toBe(201);
    const createdPb = (await pbCreate.json()).playbook;

    const pbPatch = await adminPatchPlaybook(
      makeReq(`http://localhost:3000/api/admin/playbooks/${createdPb.id}`, {
        method: "PATCH",
        token: tokens.documentation,
        body: { title: "Qualitative Synthesis & Literature Ethics" },
      }),
      { params: Promise.resolve({ id: createdPb.id }) }
    );
    expect(pbPatch.status).toBe(200);

    const publicPlaybooks = await getPublicPlaybooks();
    expect(
      publicPlaybooks.some(
        (pb) =>
          pb.slug === "psychology-playbook-test" &&
          pb.title === "Qualitative Synthesis & Literature Ethics"
      )
    ).toBe(true);

    const pbDelete = await adminDeletePlaybook(
      makeReq(`http://localhost:3000/api/admin/playbooks/${createdPb.id}`, {
        method: "DELETE",
        token: tokens.root,
      }),
      { params: Promise.resolve({ id: createdPb.id }) }
    );
    expect(pbDelete.status).toBe(200);

    // --- News bodyMarkdown Admin CRUD ---
    const newsCreate = await adminCreateNews(
      makeReq("http://localhost:3000/api/admin/news", {
        method: "POST",
        token: tokens.newsletter,
        body: {
          title: "Full Dispatch Reader Story Test",
          summary: "Summary preview shown on the archive grid card.",
          bodyMarkdown: "First full story paragraph.\n\nSecond paragraph with key outcomes.",
          category: "Campus",
          published: true,
        },
      })
    );
    expect(newsCreate.status).toBe(201);
    const createdNews = (await newsCreate.json()).item;

    const newsPatch = await adminPatchNews(
      makeReq(`http://localhost:3000/api/admin/news/${createdNews.id}`, {
        method: "PATCH",
        token: tokens.root,
        body: { bodyMarkdown: "Updated dispatch body paragraph for on-site reader." },
      }),
      { params: Promise.resolve({ id: createdNews.id }) }
    );
    expect(newsPatch.status).toBe(200);

    const archive = await getPublicNewsArchive();
    expect(
      archive.some(
        (item) =>
          item.id === createdNews.id &&
          item.bodyMarkdown === "Updated dispatch body paragraph for on-site reader."
      )
    ).toBe(true);

    const newsDelete = await adminDeleteNews(
      makeReq(`http://localhost:3000/api/admin/news/${createdNews.id}`, {
        method: "DELETE",
        token: tokens.root,
      }),
      { params: Promise.resolve({ id: createdNews.id }) }
    );
    expect(newsDelete.status).toBe(200);

    // Verify audit logs recorded the lifecycle mutations
    const recentLogs = await db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.id))
      .limit(30);
    const actions = new Set(recentLogs.map((l) => l.action));
    for (const expectedAction of [
      "project.create",
      "project.update",
      "project.delete",
      "event.create",
      "event.rsvp_update",
      "event.rsvp_delete",
      "event.update",
      "event.delete",
      "playbook.create",
      "playbook.update",
      "playbook.delete",
      "news.create",
      "news.update",
      "news.delete",
    ]) {
      expect(actions.has(expectedAction), `Missing audit log action: ${expectedAction}`).toBe(true);
    }

    // Confirm deleted RSVP does not linger
    const remainingRsvps = await db
      .select()
      .from(eventRsvps)
      .where(and(eq(eventRsvps.id, rsvpRecordId)));
    expect(remainingRsvps).toHaveLength(0);
  });

  it("blocks RSVP spoofed X-Forwarded-For rotation and enforces per-email and per-event caps", async () => {
    const db = getDb();
    const prevEventLimit = process.env.RSVP_EVENT_MAX_PER_15M;

    const [capEvt] = await db
      .insert(events)
      .values({
        slug: "rate-limit-event-cap-test",
        title: "Event Rate Limit Test",
        eventType: "workshop",
        eventDate: "2027-06-15",
        summary: "Verifies secondary per-event and per-email RSVP limits.",
        rsvpEnabled: true,
        maxCapacity: 50,
        published: true,
      })
      .returning();

    const [ipEvt] = await db
      .insert(events)
      .values({
        slug: "rate-limit-ip-test",
        title: "IP Rotation Test Event",
        eventType: "workshop",
        eventDate: "2027-06-16",
        summary: "Verifies rightmost hop IP rate limiting.",
        rsvpEnabled: true,
        maxCapacity: 100,
        published: true,
      })
      .returning();

    try {
      // 1. Spoofed prepended X-Forwarded-For hops still hit the 20/15m per-IP cap
      let ipStatus = 201;
      for (let i = 0; i < 21; i += 1) {
        const res = await submitRsvp(
          makeReq(`http://localhost:3000/api/events/${ipEvt.id}/rsvp`, {
            method: "POST",
            headers: { "x-forwarded-for": `10.0.0.${i + 1}, 198.51.100.99` },
            body: {
              fullName: `Student ${i}`,
              email: `ip-test-${i}@christuniversity.in`,
            },
          }),
          { params: Promise.resolve({ id: ipEvt.id }) }
        );
        ipStatus = res.status;
      }
      expect(ipStatus).toBe(429);

      // 2. Per-email cap (5/15m) triggers across rotated rightmost IPs
      let emailStatus = 201;
      for (let i = 0; i < 6; i += 1) {
        const res = await submitRsvp(
          makeReq(`http://localhost:3000/api/events/${capEvt.id}/rsvp`, {
            method: "POST",
            headers: { "x-forwarded-for": `203.0.113.${20 + i}` },
            body: {
              fullName: "Same Email Tester",
              email: "repeat.email@christuniversity.in",
            },
          }),
          { params: Promise.resolve({ id: capEvt.id }) }
        );
        emailStatus = res.status;
      }
      expect(emailStatus).toBe(429);

      // 3. Per-event cap triggers across distinct IPs and distinct emails
      process.env.RSVP_EVENT_MAX_PER_15M = "3";
      const [strictEvt] = await db
        .insert(events)
        .values({
          slug: "strict-per-event-cap",
          title: "Strict Per-Event Cap",
          eventType: "workshop",
          eventDate: "2027-06-17",
          summary: "Verifies per-event rate cap stops distributed fake fills.",
          rsvpEnabled: true,
          maxCapacity: 50,
          published: true,
        })
        .returning();

      try {
        let evtStatus = 201;
        for (let i = 0; i < 4; i += 1) {
          const res = await submitRsvp(
            makeReq(`http://localhost:3000/api/events/${strictEvt.id}/rsvp`, {
              method: "POST",
              headers: { "x-forwarded-for": `198.51.100.${150 + i}` },
              body: {
                fullName: `Distinct ${i}`,
                email: `strict-${i}@christuniversity.in`,
              },
            }),
            { params: Promise.resolve({ id: strictEvt.id }) }
          );
          evtStatus = res.status;
        }
        expect(evtStatus).toBe(429);

        const inserted = await db
          .select()
          .from(eventRsvps)
          .where(eq(eventRsvps.eventId, strictEvt.id));
        expect(inserted).toHaveLength(3);
      } finally {
        await db.delete(events).where(eq(events.id, strictEvt.id));
      }
    } finally {
      if (prevEventLimit === undefined) delete process.env.RSVP_EVENT_MAX_PER_15M;
      else process.env.RSVP_EVENT_MAX_PER_15M = prevEventLimit;
      await db.delete(events).where(eq(events.id, capEvt.id));
      await db.delete(events).where(eq(events.id, ipEvt.id));
    }
  });

  it("preserves maxCapacity when toggling published without maxCapacity and enforces capacity on admin RSVP restore", async () => {
    const db = getDb();
    const createRes = await adminCreateEvent(
      makeReq("http://localhost:3000/api/admin/events", {
        method: "POST",
        token: tokens.root,
        body: {
          title: "Capacity Preservation Test Event",
          slug: "capacity-preservation-test",
          eventType: "workshop",
          eventDate: "2027-07-10",
          summary: "Ensures publishing/unpublishing does not clear maxCapacity.",
          rsvpEnabled: true,
          maxCapacity: 1,
          published: true,
        },
      })
    );
    expect(createRes.status).toBe(201);
    const evt = (await createRes.json()).event;
    expect(evt.maxCapacity).toBe(1);

    try {
      // Unpublish without maxCapacity field -> capacity must stay 1
      const unpubRes = await adminPatchEvent(
        makeReq(`http://localhost:3000/api/admin/events/${evt.id}`, {
          method: "PATCH",
          token: tokens.root,
          body: { published: false },
        }),
        { params: Promise.resolve({ id: evt.id }) }
      );
      expect(unpubRes.status).toBe(200);
      expect((await unpubRes.json()).event.maxCapacity).toBe(1);

      // Republish without maxCapacity field -> capacity must still be 1
      const pubRes = await adminPatchEvent(
        makeReq(`http://localhost:3000/api/admin/events/${evt.id}`, {
          method: "PATCH",
          token: tokens.root,
          body: { published: true },
        }),
        { params: Promise.resolve({ id: evt.id }) }
      );
      expect(pubRes.status).toBe(200);
      expect((await pubRes.json()).event.maxCapacity).toBe(1);

      // Capacity-1 restore check: A books -> admin cancels A -> B books -> restore A must 409
      const rsvpA = await submitRsvp(
        makeReq(`http://localhost:3000/api/events/${evt.id}/rsvp`, {
          method: "POST",
          headers: { "x-forwarded-for": "198.51.100.201" },
          body: { fullName: "Student A", email: "student.a@christuniversity.in" },
        }),
        { params: Promise.resolve({ id: evt.id }) }
      );
      expect(rsvpA.status).toBe(201);

      const listAfterA = await (
        await adminGetRsvps(
          makeReq(`http://localhost:3000/api/admin/events/${evt.id}/rsvps`, {
            token: tokens.root,
          }),
          { params: Promise.resolve({ id: evt.id }) }
        )
      ).json();
      const rsvpAId = listAfterA.rsvps[0].id as string;

      const cancelA = await adminPatchRsvp(
        makeReq(`http://localhost:3000/api/admin/events/${evt.id}/rsvps`, {
          method: "PATCH",
          token: tokens.root,
          body: { rsvpId: rsvpAId, status: "cancelled" },
        }),
        { params: Promise.resolve({ id: evt.id }) }
      );
      expect(cancelA.status).toBe(200);

      const rsvpB = await submitRsvp(
        makeReq(`http://localhost:3000/api/events/${evt.id}/rsvp`, {
          method: "POST",
          headers: { "x-forwarded-for": "198.51.100.202" },
          body: { fullName: "Student B", email: "student.b@christuniversity.in" },
        }),
        { params: Promise.resolve({ id: evt.id }) }
      );
      expect(rsvpB.status).toBe(201);

      const restoreA = await adminPatchRsvp(
        makeReq(`http://localhost:3000/api/admin/events/${evt.id}/rsvps`, {
          method: "PATCH",
          token: tokens.root,
          body: { rsvpId: rsvpAId, status: "confirmed" },
        }),
        { params: Promise.resolve({ id: evt.id }) }
      );
      expect(restoreA.status).toBe(409);

      const confirmed = await db
        .select()
        .from(eventRsvps)
        .where(and(eq(eventRsvps.eventId, evt.id), eq(eventRsvps.status, "confirmed")));
      expect(confirmed).toHaveLength(1);

      // Explicit null clears maxCapacity
      const clearCapRes = await adminPatchEvent(
        makeReq(`http://localhost:3000/api/admin/events/${evt.id}`, {
          method: "PATCH",
          token: tokens.root,
          body: { maxCapacity: null },
        }),
        { params: Promise.resolve({ id: evt.id }) }
      );
      expect(clearCapRes.status).toBe(200);
      expect((await clearCapRes.json()).event.maxCapacity).toBeNull();
    } finally {
      await db.delete(events).where(eq(events.id, evt.id));
    }
  });

  it("does not re-insert deleted seeded events, projects, or playbooks when runSeed() runs again", async () => {
    const db = getDb();
    const [seedEvt] = await db
      .select()
      .from(events)
      .where(eq(events.slug, "agentic-ai-systems-lab-2027"))
      .limit(1);
    const [seedProj] = await db.select().from(projects).limit(1);
    const [seedPb] = await db.select().from(departmentPlaybooks).limit(1);

    expect(seedEvt).toBeDefined();
    expect(seedProj).toBeDefined();
    expect(seedPb).toBeDefined();

    await db.delete(events).where(eq(events.id, seedEvt.id));
    await db.delete(projects).where(eq(projects.id, seedProj.id));
    await db.delete(departmentPlaybooks).where(eq(departmentPlaybooks.id, seedPb.id));

    await runSeed();

    const afterEvt = await db
      .select()
      .from(events)
      .where(eq(events.slug, seedEvt.slug!));
    const afterProj = await db
      .select()
      .from(projects)
      .where(eq(projects.slug, seedProj.slug));
    const afterPb = await db
      .select()
      .from(departmentPlaybooks)
      .where(eq(departmentPlaybooks.slug, seedPb.slug));

    expect(afterEvt).toHaveLength(0);
    expect(afterProj).toHaveLength(0);
    expect(afterPb).toHaveLength(0);
  });
});
