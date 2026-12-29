import { and, count, eq } from "drizzle-orm";
import { ensureSchema, getDb } from "./index";
import {
  adminUsers,
  attendanceRecords,
  attendanceSessions,
  committees,
  eventPhotos,
  events,
  newsItems,
  newsletterIssues,
  registrationSettings,
  siteGoals,
  teamMembers,
  type AdminRole,
} from "./schema";
import {
  SEED_COMMITTEES,
  SEED_GOALS,
  SEED_NEWS,
  SEED_NEWSLETTERS,
  SEED_PHOTOS,
  SEED_TEAM,
} from "./seed-data";
import { hashPassword } from "@/lib/auth";

let seededPromise: Promise<void> | null = null;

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

  const existingEvents = await db.select({ n: count() }).from(events);
  let outreachEventId: string | null = null;
  if ((existingEvents[0]?.n ?? 0) === 0) {
    const inserted = await db
      .insert(events)
      .values([
        {
          title: "VidyalAI Awareness Sessions, Coimbatore Outreach",
          eventDate: "2026-11-26",
          venue: "Partner Schools, Coimbatore",
          summary:
            "Two days of school auditorium presentations, classroom demos, and one-to-one AI literacy mentoring.",
          published: true,
        },
        {
          title: "Inauguration of the Centre for Artificial Intelligence",
          eventDate: "2025-10-10",
          venue: "Block 4, Innovation Centre, CHRIST Pune Lavasa",
          summary:
            "Launch of CAI Lavasa with the 2025-26 academic theme AI Integration in Education and InclusiAI'25 Ideathon finale.",
          published: true,
        },
      ])
      .returning({ id: events.id });
    outreachEventId = inserted[0]?.id ?? null;
  }

  const existingPhotos = await db.select({ n: count() }).from(eventPhotos);
  if ((existingPhotos[0]?.n ?? 0) === 0) {
    await db.insert(eventPhotos).values(
      SEED_PHOTOS.map((p) => ({
        ...p,
        eventId: outreachEventId,
        published: true,
      }))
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
