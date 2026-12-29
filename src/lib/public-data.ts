import { and, asc, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import {
  committees,
  eventPhotos,
  events,
  newsItems,
  newsletterIssues,
  registrationSettings,
  siteGoals,
  teamMembers,
} from "@/db/schema";
import { maybeTriggerBackgroundInstagramSync } from "@/lib/instagram-sync";

const DEFAULT_MEMBER_PORTRAITS_BY_NAME: Record<string, string | null> = {
  "Arnav Sharma": "/team/member-10.jpg",
  "Vedant Singh": "/team/member-9.jpg",
  Devarsh: "/team/member-5.jpg",
  "Shreyansh Patel": "/team/member-4.jpg",
  "Sambhrant Thapak": "/team/member-2.jpg",
  "Catherine Alan": "/team/member-3.jpg",
  Avika: "/team/member-8.jpg",
  "Durgesh Singh": "/team/member-6.jpg",
  Madhav: "/team/member-1.jpg",
  "Aditya Verma": "/team/member-7.jpg",
  "Salindra Sapam": null,
  "Soham Ghosh": null,
};

function resolveMemberPortrait(
  fullName: string,
  colorObjectId: string | null,
  staticColorPath: string | null
): string | null {
  if (colorObjectId) return mediaUrl(colorObjectId, null);
  if (Object.prototype.hasOwnProperty.call(DEFAULT_MEMBER_PORTRAITS_BY_NAME, fullName)) {
    return DEFAULT_MEMBER_PORTRAITS_BY_NAME[fullName];
  }
  return mediaUrl(null, staticColorPath);
}

export function mediaUrl(objectId: string | null, staticPath: string | null): string | null {
  if (objectId) return `/api/media/${objectId}`;
  return staticPath || null;
}

export async function getPublicHomeData() {
  await ensureInitialized();
  void maybeTriggerBackgroundInstagramSync();
  const db = getDb();

  const [goals, news, issues, photos, eventList, members, committeeRows] = await Promise.all([
    db.select().from(siteGoals).orderBy(asc(siteGoals.sortOrder)),
    db
      .select()
      .from(newsItems)
      .where(eq(newsItems.published, true))
      .orderBy(desc(newsItems.publishedAt), asc(newsItems.sortOrder))
      .limit(9),
    db
      .select()
      .from(newsletterIssues)
      .where(eq(newsletterIssues.published, true))
      .orderBy(desc(newsletterIssues.publishedAt))
      .limit(6),
    db
      .select({
        id: eventPhotos.id,
        eventId: eventPhotos.eventId,
        objectId: eventPhotos.objectId,
        staticPath: eventPhotos.staticPath,
        caption: eventPhotos.caption,
        tag: eventPhotos.tag,
        aspect: eventPhotos.aspect,
      })
      .from(eventPhotos)
      .where(eq(eventPhotos.published, true))
      .orderBy(asc(eventPhotos.sortOrder)),
    db
      .select()
      .from(events)
      .where(eq(events.published, true))
      .orderBy(desc(events.eventDate)),
    db
      .select({
        id: teamMembers.id,
        fullName: teamMembers.fullName,
        roleTitle: teamMembers.roleTitle,
        department: teamMembers.department,
        committeeId: teamMembers.committeeId,
        bio: teamMembers.bio,
        isFacultySpotlight: teamMembers.isFacultySpotlight,
        sketchObjectId: teamMembers.sketchObjectId,
        colorObjectId: teamMembers.colorObjectId,
        staticSketchPath: teamMembers.staticSketchPath,
        staticColorPath: teamMembers.staticColorPath,
        linkedinUrl: teamMembers.linkedinUrl,
      })
      .from(teamMembers)
      .where(eq(teamMembers.published, true))
      .orderBy(asc(teamMembers.sortOrder)),
    db
      .select({
        id: committees.id,
        code: committees.code,
        name: committees.name,
        subtitle: committees.subtitle,
        description: committees.description,
        sortOrder: committees.sortOrder,
        memberCount: sql<number>`count(${teamMembers.id})::int`,
      })
      .from(committees)
      .leftJoin(
        teamMembers,
        and(eq(teamMembers.committeeId, committees.id), eq(teamMembers.published, true))
      )
      .groupBy(committees.id)
      .orderBy(asc(committees.sortOrder)),
  ]);

  const committeeMap = new Map(committeeRows.map((c) => [c.id, c]));
  const eventMap = new Map(eventList.map((e) => [e.id, e]));

  return {
    goals,
    committees: committeeRows,
    news: news.map((n) => ({
      id: n.id,
      title: n.title,
      summary: n.summary,
      category: n.category,
      sourceLabel: n.sourceLabel,
      sourceType: n.sourceType,
      externalUrl: n.externalUrl,
      coverUrl: mediaUrl(n.coverObjectId, n.staticCoverPath),
      publishedAt: n.publishedAt?.toISOString() ?? n.createdAt.toISOString(),
    })),
    issues: issues.map((i) => ({
      id: i.id,
      slug: i.slug,
      issueLabel: i.issueLabel,
      title: i.title,
      excerpt: i.excerpt,
      bodyMarkdown: i.bodyMarkdown,
      pdfUrl: mediaUrl(i.pdfObjectId, null),
      publishedAt: i.publishedAt?.toISOString() ?? i.createdAt.toISOString(),
    })),
    photos: photos
      .map((p) => ({
        id: p.id,
        eventId: p.eventId,
        eventTitle: p.eventId ? (eventMap.get(p.eventId)?.title ?? null) : null,
        src: mediaUrl(p.objectId, p.staticPath) ?? "",
        caption: p.caption,
        tag: p.tag,
        aspect: p.aspect,
      }))
      .filter((p) => Boolean(p.src)),
    events: eventList.map((e) => ({
      id: e.id,
      title: e.title,
      eventDate: e.eventDate,
      venue: e.venue,
      summary: e.summary,
    })),
    facultySpotlight: members
      .filter((m) => m.isFacultySpotlight)
      .map((m) => ({
        id: m.id,
        fullName: m.fullName,
        roleTitle: m.roleTitle,
        department: m.department,
        bio: m.bio ?? "",
        sketchUrl: mediaUrl(m.sketchObjectId, m.staticSketchPath),
        colorUrl: resolveMemberPortrait(m.fullName, m.colorObjectId, m.staticColorPath),
        linkedinUrl: m.linkedinUrl,
      })),
    teamPreview: members.map((m) => {
      const c = m.committeeId ? committeeMap.get(m.committeeId) : undefined;
      return {
        id: m.id,
        fullName: m.fullName,
        roleTitle: m.roleTitle,
        department: c ? c.name : m.department,
        committeeId: m.committeeId,
        committeeCode: c?.code ?? null,
        committeeName: c?.name ?? null,
        bio: m.bio ?? "",
        colorUrl: resolveMemberPortrait(m.fullName, m.colorObjectId, m.staticColorPath),
        linkedinUrl: m.linkedinUrl,
      };
    }),
  };
}

export async function getPublicTeamData() {
  await ensureInitialized();
  const db = getDb();

  const [members, committeeRows] = await Promise.all([
    db
      .select()
      .from(teamMembers)
      .where(eq(teamMembers.published, true))
      .orderBy(asc(teamMembers.sortOrder)),
    db.select().from(committees).orderBy(asc(committees.sortOrder)),
  ]);

  const committeeMap = new Map(committeeRows.map((c) => [c.id, c]));

  return {
    committees: committeeRows,
    members: members.map((m) => {
      const c = m.committeeId ? committeeMap.get(m.committeeId) : undefined;
      return {
        id: m.id,
        fullName: m.fullName,
        roleTitle: m.roleTitle,
        department: c ? c.name : m.department,
        committeeId: m.committeeId,
        committeeCode: c?.code ?? null,
        committeeName: c?.name ?? null,
        bio: m.bio ?? "",
        isFacultySpotlight: m.isFacultySpotlight,
        sketchUrl: mediaUrl(m.sketchObjectId, m.staticSketchPath),
        colorUrl: resolveMemberPortrait(m.fullName, m.colorObjectId, m.staticColorPath),
        linkedinUrl: m.linkedinUrl,
      };
    }),
  };
}

export async function getPublicNewsArchive() {
  await ensureInitialized();
  void maybeTriggerBackgroundInstagramSync();
  const db = getDb();
  const rows = await db
    .select()
    .from(newsItems)
    .where(eq(newsItems.published, true))
    .orderBy(desc(newsItems.publishedAt), asc(newsItems.sortOrder));

  return rows.map((n) => ({
    id: n.id,
    title: n.title,
    summary: n.summary,
    category: n.category,
    sourceLabel: n.sourceLabel,
    sourceType: n.sourceType,
    externalUrl: n.externalUrl,
    coverUrl: mediaUrl(n.coverObjectId, n.staticCoverPath),
    publishedAt: n.publishedAt?.toISOString() ?? n.createdAt.toISOString(),
  }));
}

export async function getPublishedIssues() {
  await ensureInitialized();
  const db = getDb();
  const rows = await db
    .select()
    .from(newsletterIssues)
    .where(eq(newsletterIssues.published, true))
    .orderBy(desc(newsletterIssues.publishedAt));

  return rows.map((i) => ({
    id: i.id,
    slug: i.slug,
    issueLabel: i.issueLabel,
    title: i.title,
    excerpt: i.excerpt,
    bodyMarkdown: i.bodyMarkdown,
    pdfUrl: mediaUrl(i.pdfObjectId, null),
    publishedAt: i.publishedAt?.toISOString() ?? i.createdAt.toISOString(),
  }));
}

export async function getIssueBySlug(slug: string) {
  await ensureInitialized();
  const db = getDb();
  const [row] = await db
    .select()
    .from(newsletterIssues)
    .where(and(eq(newsletterIssues.slug, slug), eq(newsletterIssues.published, true)))
    .limit(1);

  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    issueLabel: row.issueLabel,
    title: row.title,
    excerpt: row.excerpt,
    bodyMarkdown: row.bodyMarkdown,
    pdfUrl: mediaUrl(row.pdfObjectId, null),
    publishedAt: row.publishedAt?.toISOString() ?? row.createdAt.toISOString(),
  };
}

export async function getPublicCommittees() {
  await ensureInitialized();
  const db = getDb();
  return db
    .select({
      id: committees.id,
      code: committees.code,
      name: committees.name,
      subtitle: committees.subtitle,
      description: committees.description,
      sortOrder: committees.sortOrder,
    })
    .from(committees)
    .orderBy(asc(committees.sortOrder));
}

export async function getPublicRegistrationSettings() {
  await ensureInitialized();
  const db = getDb();
  const [row] = await db
    .select()
    .from(registrationSettings)
    .where(eq(registrationSettings.id, "default"))
    .limit(1);

  return {
    isOpen: row?.isOpen ?? true,
    cycleLabel: row?.cycleLabel ?? "Membership Intake",
    interviewDate: row?.interviewDate ?? null,
    interviewTime: row?.interviewTime ?? null,
    interviewVenue:
      row?.interviewVenue ??
      "Block 4, First Floor, Innovation Centre, CHRIST Pune Lavasa",
    instructions: row?.instructions ?? null,
    closedMessage:
      row?.closedMessage ??
      "Student membership registrations are currently closed. Subscribe to our newsletter for the next intake announcement.",
  };
}
