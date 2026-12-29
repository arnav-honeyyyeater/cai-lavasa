import { NextRequest, NextResponse } from "next/server";
import { and, count, eq, inArray, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import {
  attendanceRecords,
  attendanceSessions,
  departmentPlaybooks,
  eventPhotos,
  eventRsvps,
  events,
  memberRegistrations,
  newsItems,
  newsletterIssues,
  newsletterSubscribers,
  projects,
  registrationSettings,
  teamMembers,
} from "@/db/schema";
import { getTodayIstDate } from "@/lib/date-utils";
import { getMailerStatus } from "@/lib/mailer";
import { requireApiRole } from "@/lib/security";

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation", "newsletter"], {
    allowPendingPasswordChange: true,
  });
  if ("error" in auth) return auth.error;

  const todayIst = getTodayIstDate();
  if (auth.user.mustChangePassword) {
    return NextResponse.json({
      todayIst,
      passwordChangeRequired: true,
      mailer: getMailerStatus(),
      ops: null,
      editorial: null,
      directory: null,
      playbooks: null,
    });
  }

  await ensureInitialized();
  const db = getDb();
  const role = auth.user.role;
  const canOps = role === "root" || role === "documentation";
  const canEdit = role === "root" || role === "newsletter";
  const canPlaybooks = canOps || canEdit;
  const isRoot = role === "root";

  const [
    settingsRows,
    rosterCountRows,
    todaySessionRows,
    pendingRegRows,
    totalRegRows,
    queuedEmailRows,
    newsCountRows,
    issueCountRows,
    subCountRows,
    teamCountRows,
    photoCountRows,
    publishedProjectsRows,
    totalProjectsRows,
    publishedEventsRows,
    totalEventsRows,
    confirmedRsvpRows,
    publishedPlaybooksRows,
    totalPlaybooksRows,
  ] = await Promise.all([
    canOps
      ? db
          .select()
          .from(registrationSettings)
          .where(eq(registrationSettings.id, "default"))
          .limit(1)
      : Promise.resolve([]),
    canOps
      ? db
          .select({ n: count() })
          .from(teamMembers)
          .where(and(eq(teamMembers.published, true), ne(teamMembers.department, "Faculty")))
      : Promise.resolve([{ n: 0 }]),
    canOps
      ? db
          .select({ id: attendanceSessions.id, notes: attendanceSessions.notes })
          .from(attendanceSessions)
          .where(eq(attendanceSessions.sessionDate, todayIst))
      : Promise.resolve([]),
    canOps
      ? db
          .select({ n: count() })
          .from(memberRegistrations)
          .where(eq(memberRegistrations.status, "pending"))
      : Promise.resolve([{ n: 0 }]),
    canOps
      ? db.select({ n: count() }).from(memberRegistrations)
      : Promise.resolve([{ n: 0 }]),
    canOps
      ? db
          .select({ n: count() })
          .from(memberRegistrations)
          .where(inArray(memberRegistrations.confirmationEmailStatus, ["queued", "failed"]))
      : Promise.resolve([{ n: 0 }]),
    canEdit
      ? db
          .select({ n: count() })
          .from(newsItems)
          .where(eq(newsItems.published, true))
      : Promise.resolve([{ n: 0 }]),
    canEdit
      ? db
          .select({ n: count() })
          .from(newsletterIssues)
          .where(eq(newsletterIssues.published, true))
      : Promise.resolve([{ n: 0 }]),
    canEdit
      ? db
          .select({ n: count() })
          .from(newsletterSubscribers)
          .where(eq(newsletterSubscribers.isActive, true))
      : Promise.resolve([{ n: 0 }]),
    isRoot ? db.select({ n: count() }).from(teamMembers) : Promise.resolve([{ n: 0 }]),
    isRoot ? db.select({ n: count() }).from(eventPhotos) : Promise.resolve([{ n: 0 }]),
    canOps
      ? db
          .select({ n: count() })
          .from(projects)
          .where(eq(projects.published, true))
      : Promise.resolve([{ n: 0 }]),
    canOps ? db.select({ n: count() }).from(projects) : Promise.resolve([{ n: 0 }]),
    canOps
      ? db
          .select({ n: count() })
          .from(events)
          .where(eq(events.published, true))
      : Promise.resolve([{ n: 0 }]),
    canOps ? db.select({ n: count() }).from(events) : Promise.resolve([{ n: 0 }]),
    canOps
      ? db
          .select({ n: count() })
          .from(eventRsvps)
          .where(eq(eventRsvps.status, "confirmed"))
      : Promise.resolve([{ n: 0 }]),
    canPlaybooks
      ? db
          .select({ n: count() })
          .from(departmentPlaybooks)
          .where(eq(departmentPlaybooks.published, true))
      : Promise.resolve([{ n: 0 }]),
    canPlaybooks
      ? db.select({ n: count() }).from(departmentPlaybooks)
      : Promise.resolve([{ n: 0 }]),
  ]);

  let todayMarkedCount = 0;
  let todayPresentCount = 0;
  if (canOps && todaySessionRows.length > 0) {
    const ids = todaySessionRows.map((s) => s.id);
    const todayRecs = await db
      .select({ status: attendanceRecords.status })
      .from(attendanceRecords)
      .where(inArray(attendanceRecords.sessionId, ids));
    todayMarkedCount = todayRecs.length;
    todayPresentCount = todayRecs.filter(
      (r) => r.status === "present" || r.status === "late"
    ).length;
  }

  return NextResponse.json({
    todayIst,
    mailer: getMailerStatus(),
    ops: canOps
      ? {
          todayMarkedCount,
          todayPresentCount,
          totalRosterCount: rosterCountRows[0]?.n ?? 0,
          pendingRegistrations: pendingRegRows[0]?.n ?? 0,
          totalRegistrations: totalRegRows[0]?.n ?? 0,
          queuedOrFailedEmails: queuedEmailRows[0]?.n ?? 0,
          registrationSettings: settingsRows[0] ?? null,
          publishedProjectsCount: publishedProjectsRows[0]?.n ?? 0,
          totalProjectsCount: totalProjectsRows[0]?.n ?? 0,
          publishedEventsCount: publishedEventsRows[0]?.n ?? 0,
          totalEventsCount: totalEventsRows[0]?.n ?? 0,
          confirmedRsvpsCount: confirmedRsvpRows[0]?.n ?? 0,
        }
      : null,
    editorial: canEdit
      ? {
          publishedNewsCount: newsCountRows[0]?.n ?? 0,
          publishedIssuesCount: issueCountRows[0]?.n ?? 0,
          subscriberCount: subCountRows[0]?.n ?? 0,
        }
      : null,
    playbooks: canPlaybooks
      ? {
          publishedCount: publishedPlaybooksRows[0]?.n ?? 0,
          totalCount: totalPlaybooksRows[0]?.n ?? 0,
        }
      : null,
    directory: isRoot
      ? {
          teamCount: teamCountRows[0]?.n ?? 0,
          photoCount: photoCountRows[0]?.n ?? 0,
        }
      : null,
  });
}
