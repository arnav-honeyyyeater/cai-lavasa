import { and, count, eq, inArray, isNull } from "drizzle-orm";
import { ensureSchema, getDb } from "./index";
import {
  adminUsers,
  attendanceRecords,
  attendanceSessions,
  committees,
  departmentPlaybooks,
  eventPhotos,
  events,
  newsItems,
  newsletterIssues,
  projects,
  registrationSettings,
  siteGoals,
  syncState,
  teamMembers,
  type AdminRole,
} from "./schema";
import {
  SEED_COMMITTEES,
  SEED_GOALS,
  SEED_HISTORICAL_EVENTS,
  SEED_NEWS,
  SEED_NEWSLETTERS,
  SEED_PHOTOS,
  SEED_PLAYBOOKS,
  SEED_PROJECTS,
  SEED_TEAM,
  SEED_UPCOMING_EVENTS,
} from "./seed-data";
import { hashPassword } from "@/lib/auth";

let seededPromise: Promise<void> | null = null;

async function hasSeedMarker(key: string): Promise<boolean> {
  const db = getDb();
  const [row] = await db
    .select({ key: syncState.key })
    .from(syncState)
    .where(eq(syncState.key, key))
    .limit(1);
  return Boolean(row);
}

async function markSeedComplete(key: string): Promise<void> {
  const db = getDb();
  await db
    .insert(syncState)
    .values({
      key,
      lastSyncedAt: new Date(),
      lastStatus: "ok",
      lastMessage: "Initial seed applied",
      syncedCount: 1,
      updatedAt: new Date(),
    })
    .onConflictDoNothing({ target: syncState.key });
}

function resolveSeedPassword(envKey: string, devFallback: string): string {
  const raw = process.env[envKey]?.trim();
  if (raw) return raw;
  if (process.env.NODE_ENV === "production") {
    throw new Error(`Missing required environment variable ${envKey} for production seeding.`);
  }
  return devFallback;
}

export async function runSeed(options?: { forcePasswords?: boolean }): Promise<void> {
  await ensureSchema();
  const db = getDb();

  const existingUsers = await db.select({ n: count() }).from(adminUsers);
  if ((existingUsers[0]?.n ?? 0) === 0) {
    const isProd = process.env.NODE_ENV === "production";
    const accounts: {
      username: string;
      email: string;
      displayName: string;
      role: AdminRole;
      password: string;
    }[] = [
      {
        username: "root",
        email: "root@cai.lavasa.christuniversity.in",
        displayName: "CAI Root Administrator",
        role: "root",
        password: resolveSeedPassword("SEED_ROOT_PASSWORD", "adminpassword"),
      },
      {
        username: "documentation",
        email: "documentation@cai.lavasa.christuniversity.in",
        displayName: "Documentation & Attendance Desk",
        role: "documentation",
        password: resolveSeedPassword("SEED_DOCUMENTATION_PASSWORD", "adminpassword"),
      },
      {
        username: "newsletter",
        email: "newsletter@cai.lavasa.christuniversity.in",
        displayName: "Newsletter & News Editorial Desk",
        role: "newsletter",
        password: resolveSeedPassword("SEED_NEWSLETTER_PASSWORD", "adminpassword"),
      },
    ];

    for (const acc of accounts) {
      await db
        .insert(adminUsers)
        .values({
          username: acc.username,
          email: acc.email,
          displayName: acc.displayName,
          role: acc.role,
          passwordHash: hashPassword(acc.password),
          mustChangePassword: isProd || Boolean(options?.forcePasswords),
          isActive: true,
        })
        .onConflictDoNothing();
    }
  }

  const existingCommittees = await db.select({ n: count() }).from(committees);
  if ((existingCommittees[0]?.n ?? 0) === 0) {
    await db.insert(committees).values(SEED_COMMITTEES).onConflictDoNothing();
  }

  const committeeRows = await db
    .select({ id: committees.id, code: committees.code })
    .from(committees);
  const committeeIdByCode = new Map(committeeRows.map((c) => [c.code, c.id]));

  await db
    .insert(registrationSettings)
    .values({
      id: "default",
      isOpen: true,
      cycleLabel: "Membership Intake",
      interviewVenue: "Block 4, First Floor, Innovation Centre, CHRIST Pune Lavasa",
      closedMessage:
        "Student membership registrations are currently closed. Subscribe to our newsletter for the next intake announcement.",
    })
    .onConflictDoNothing();

  const existingGoals = await db.select({ n: count() }).from(siteGoals);
  if ((existingGoals[0]?.n ?? 0) === 0) {
    await db.insert(siteGoals).values(SEED_GOALS);
  }

  const eventsSeeded = await hasSeedMarker("seed:events:v1");
  if (!eventsSeeded) {
    // Historical events: insert on fresh DB or backfill metadata where slug is still NULL
    for (const hist of SEED_HISTORICAL_EVENTS) {
      const committeeId = committeeIdByCode.get(hist.committeeCode) ?? null;
      const [existingByTitle] = await db
        .select({ id: events.id, slug: events.slug })
        .from(events)
        .where(eq(events.title, hist.title))
        .limit(1);

      if (existingByTitle) {
        if (existingByTitle.slug === null) {
          await db
            .update(events)
            .set({
              slug: hist.slug,
              eventType: hist.eventType,
              startTime: hist.startTime,
              endTime: hist.endTime,
              committeeId,
              rsvpEnabled: hist.rsvpEnabled,
              maxCapacity: hist.maxCapacity,
              recapMarkdown: hist.recapMarkdown,
              slidesUrl: hist.slidesUrl,
              staticCoverPath: hist.staticCoverPath,
              updatedAt: new Date(),
            })
            .where(and(eq(events.id, existingByTitle.id), isNull(events.slug)));
        }
      } else {
        await db
          .insert(events)
          .values({
            slug: hist.slug,
            title: hist.title,
            eventType: hist.eventType,
            eventDate: hist.eventDate,
            startTime: hist.startTime,
            endTime: hist.endTime,
            venue: hist.venue,
            summary: hist.summary,
            committeeId,
            rsvpEnabled: hist.rsvpEnabled,
            maxCapacity: hist.maxCapacity,
            recapMarkdown: hist.recapMarkdown,
            slidesUrl: hist.slidesUrl,
            staticCoverPath: hist.staticCoverPath,
            published: hist.published,
          })
          .onConflictDoNothing({ target: events.slug });
      }
    }

    // Upcoming workshops: insert once per unique slug on initial seed
    for (const upcoming of SEED_UPCOMING_EVENTS) {
      const committeeId = committeeIdByCode.get(upcoming.committeeCode) ?? null;
      await db
        .insert(events)
        .values({
          slug: upcoming.slug,
          title: upcoming.title,
          eventType: upcoming.eventType,
          eventDate: upcoming.eventDate,
          startTime: upcoming.startTime,
          endTime: upcoming.endTime,
          venue: upcoming.venue,
          summary: upcoming.summary,
          committeeId,
          rsvpEnabled: upcoming.rsvpEnabled,
          maxCapacity: upcoming.maxCapacity,
          recapMarkdown: upcoming.recapMarkdown,
          slidesUrl: upcoming.slidesUrl,
          staticCoverPath: upcoming.staticCoverPath,
          published: upcoming.published,
        })
        .onConflictDoNothing({ target: events.slug });
    }

    await markSeedComplete("seed:events:v1");
  }

  const coreContentSeeded = await hasSeedMarker("seed:core-content:v1");
  if (!coreContentSeeded) {
    const [outreachEvent] = await db
      .select({ id: events.id })
      .from(events)
      .where(eq(events.slug, "vidyalai-awareness-coimbatore-2026"))
      .limit(1);
    const outreachEventId = outreachEvent?.id ?? null;

    const existingPhotos = await db.select({ n: count() }).from(eventPhotos);
    if ((existingPhotos[0]?.n ?? 0) === 0) {
      await db.insert(eventPhotos).values(
        SEED_PHOTOS.map((p) => ({
          ...p,
          eventId: outreachEventId,
          published: true,
        }))
      );
    } else if (outreachEventId) {
      await db
        .update(eventPhotos)
        .set({ eventId: outreachEventId })
        .where(
          and(
            isNull(eventPhotos.eventId),
            inArray(
              eventPhotos.staticPath,
              SEED_PHOTOS.map((p) => p.staticPath)
            )
          )
        );
    }

    const existingNews = await db.select({ n: count() }).from(newsItems);
    if ((existingNews[0]?.n ?? 0) === 0) {
      await db.insert(newsItems).values(SEED_NEWS);
    }

    const existingIssues = await db.select({ n: count() }).from(newsletterIssues);
    if ((existingIssues[0]?.n ?? 0) === 0) {
      await db.insert(newsletterIssues).values(SEED_NEWSLETTERS);
    }

    const existingTeam = await db.select({ n: count() }).from(teamMembers);
    if ((existingTeam[0]?.n ?? 0) === 0) {
      await db.insert(teamMembers).values(SEED_TEAM);
    }

    const existingSessions = await db.select({ n: count() }).from(attendanceSessions);
    if ((existingSessions[0]?.n ?? 0) === 0) {
      const [session] = await db
        .insert(attendanceSessions)
        .values({
          title: "CAI Core Weekly Sync & VidyalAI Debrief",
          sessionDate: "2026-12-04",
          category: "Meeting",
          notes: "Starter attendance sheet for Documentation & Root accounts.",
        })
        .returning({ id: attendanceSessions.id });

      if (session) {
        await db.insert(attendanceRecords).values([
          {
            sessionId: session.id,
            memberName: "Arnav Sharma",
            registerNumber: "",
            department: "CAI Lavasa",
            status: "present",
            remarks: "Community lead",
          },
          {
            sessionId: session.id,
            memberName: "Vedant Singh",
            registerNumber: "",
            department: "CAI Lavasa",
            status: "present",
            remarks: "Outreach & operations",
          },
          {
            sessionId: session.id,
            memberName: "Soham Ghosh",
            registerNumber: "",
            department: "CAI Lavasa",
            status: "present",
            remarks: "R&D chapter",
          },
          {
            sessionId: session.id,
            memberName: "Salindra Sapam",
            registerNumber: "",
            department: "CAI Lavasa",
            status: "present",
            remarks: "Member attendance",
          },
        ]);
      }
    }

    await markSeedComplete("seed:core-content:v1");
  }

  // One-time backfill for body_markdown on existing news rows where NULL
  if (!(await hasSeedMarker("seed:news-body:v1"))) {
    for (const item of SEED_NEWS) {
      const matchCondition = item.instagramPostId
        ? eq(newsItems.instagramPostId, item.instagramPostId)
        : eq(newsItems.title, item.title);
      await db
        .update(newsItems)
        .set({
          bodyMarkdown: item.bodyMarkdown,
          updatedAt: new Date(),
        })
        .where(and(matchCondition, isNull(newsItems.bodyMarkdown)));
    }
    await markSeedComplete("seed:news-body:v1");
  }

  // Student builds / projects: one-time seed by slug so deleted rows do not reappear
  if (!(await hasSeedMarker("seed:projects:v1"))) {
    for (const proj of SEED_PROJECTS) {
      const committeeId = committeeIdByCode.get(proj.committeeCode) ?? null;
      await db
        .insert(projects)
        .values({
          slug: proj.slug,
          title: proj.title,
          summary: proj.summary,
          problemStatement: proj.problemStatement,
          committeeId,
          builders: proj.builders,
          techStack: proj.techStack,
          status: proj.status,
          githubUrl: proj.githubUrl,
          demoUrl: proj.demoUrl,
          staticCoverPath: proj.staticCoverPath,
          featured: proj.featured,
          published: proj.published,
          sortOrder: proj.sortOrder,
        })
        .onConflictDoNothing({ target: projects.slug });
    }
    await markSeedComplete("seed:projects:v1");
  }

  // Departmental AI playbooks: one-time seed by slug so deleted rows do not reappear
  if (!(await hasSeedMarker("seed:playbooks:v1"))) {
    for (const playbook of SEED_PLAYBOOKS) {
      await db
        .insert(departmentPlaybooks)
        .values({
          slug: playbook.slug,
          department: playbook.department,
          title: playbook.title,
          summary: playbook.summary,
          recommendedToolIds: playbook.recommendedToolIds,
          starterPrompts: playbook.starterPrompts,
          verificationChecklist: playbook.verificationChecklist,
          published: playbook.published,
          sortOrder: playbook.sortOrder,
        })
        .onConflictDoNothing({ target: departmentPlaybooks.slug });
    }
    await markSeedComplete("seed:playbooks:v1");
  }

  // Keep Dr. Vandana Yadav's faculty profile link synced on existing local databases
  await db
    .update(teamMembers)
    .set({
      linkedinUrl:
        "https://christuniversity.in/statistics_and-_data_science/faculty-details/MTA1Nzg=/MQ==",
    })
    .where(
      and(
        eq(teamMembers.fullName, "Dr. Vandana Yadav"),
        eq(
          teamMembers.linkedinUrl,
          "https://lavasa.christuniversity.in/computer-science/faculty-profile/MTA1Nzg=/NTA0"
        )
      )
    );
}

/** Ensures the database schema and initial institutional seed exist once per process. */
export async function ensureInitialized(): Promise<void> {
  if (!seededPromise) {
    seededPromise = runSeed().catch((err) => {
      seededPromise = null;
      throw err;
    });
  }
  return seededPromise;
}

if (require.main === module) {
  runSeed()
    .then(() => {
      console.log("Database schema verified and seeded successfully.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
