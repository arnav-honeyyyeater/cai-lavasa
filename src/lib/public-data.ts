import { and, asc, desc, eq, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import {
  committees,
  departmentPlaybooks,
  eventPhotos,
  eventRsvps,
  events,
  newsItems,
  newsletterIssues,
  projects,
  registrationSettings,
  siteGoals,
  teamMembers,
  type PlaybookStarterPrompt,
} from "@/db/schema";
import { getCommitteeHubMeta } from "@/lib/committee-hubs";
import { getTodayIstDate } from "@/lib/date-utils";
import { maybeTriggerBackgroundInstagramSync } from "@/lib/instagram-sync";
import { isValidUuid } from "@/lib/security";

export interface PublicNewsItem {
  id: string;
  title: string;
  summary: string;
  bodyMarkdown: string | null;
  category: string;
  sourceLabel: string;
  sourceType: string;
  externalUrl: string | null;
  coverUrl: string | null;
  publishedAt: string;
}

export interface PublicProjectItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  problemStatement: string;
  committeeId: string | null;
  committeeCode: string | null;
  committeeName: string | null;
  builders: string[];
  techStack: string[];
  status: string;
  githubUrl: string | null;
  demoUrl: string | null;
  coverUrl: string | null;
  featured: boolean;
  sortOrder: number;
}

export interface PublicEventPhotoSummary {
  id: string;
  src: string;
  caption: string;
  tag: string;
  aspect: string;
}

export interface PublicEventDetail {
  id: string;
  slug: string | null;
  title: string;
  eventType: string;
  eventDate: string | null;
  startTime: string | null;
  endTime: string | null;
  venue: string | null;
  summary: string;
  committeeId: string | null;
  committeeCode: string | null;
  committeeName: string | null;
  rsvpEnabled: boolean;
  maxCapacity: number | null;
  rsvpCount: number;
  seatsRemaining: number | null;
  isFull: boolean;
  isUpcoming: boolean;
  recapMarkdown: string | null;
  slidesUrl: string | null;
  coverUrl: string | null;
  photos: PublicEventPhotoSummary[];
}

export interface PublicPlaybookItem {
  id: string;
  slug: string;
  department: string;
  title: string;
  summary: string;
  recommendedToolIds: string[];
  starterPrompts: PlaybookStarterPrompt[];
  verificationChecklist: string[];
  sortOrder: number;
}

export interface CommitteeAvatarPreview {
  id: string;
  fullName: string;
  colorUrl: string | null;
}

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

function buildPublicEventDetail(
  row: typeof events.$inferSelect,
  committeeMap: Map<string, { code: string; name: string }>,
  rsvpCountMap: Map<string, number>,
  photosByEventId: Map<string, PublicEventPhotoSummary[]>,
  todayIst: string
): PublicEventDetail {
  const committee = row.committeeId ? committeeMap.get(row.committeeId) : undefined;
  const rsvpCount = rsvpCountMap.get(row.id) ?? 0;
  const seatsRemaining =
    row.maxCapacity !== null ? Math.max(0, row.maxCapacity - rsvpCount) : null;
  const isFull = row.maxCapacity !== null && rsvpCount >= row.maxCapacity;
  const isUpcoming = row.eventDate === null || row.eventDate >= todayIst;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    eventType: row.eventType,
    eventDate: row.eventDate,
    startTime: row.startTime,
    endTime: row.endTime,
    venue: row.venue,
    summary: row.summary,
    committeeId: row.committeeId,
    committeeCode: committee?.code ?? null,
    committeeName: committee?.name ?? null,
    rsvpEnabled: row.rsvpEnabled,
    maxCapacity: row.maxCapacity,
    rsvpCount,
    seatsRemaining,
    isFull,
    isUpcoming,
    recapMarkdown: row.recapMarkdown,
    slidesUrl: row.slidesUrl,
    coverUrl: mediaUrl(row.coverObjectId, row.staticCoverPath),
    photos: photosByEventId.get(row.id) ?? [],
  };
}

export async function getPublicHomeData() {
  await ensureInitialized();
  void maybeTriggerBackgroundInstagramSync();
  const db = getDb();
  const todayIst = getTodayIstDate();

  const [
    goals,
    news,
    issues,
    photos,
    eventList,
    members,
    committeeRows,
    projectRows,
    rsvpCounts,
  ] = await Promise.all([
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
    db
      .select()
      .from(projects)
      .where(eq(projects.published, true))
      .orderBy(desc(projects.featured), asc(projects.sortOrder), desc(projects.createdAt)),
    db
      .select({
        eventId: eventRsvps.eventId,
        count: sql<number>`count(*)::int`,
      })
      .from(eventRsvps)
      .where(eq(eventRsvps.status, "confirmed"))
      .groupBy(eventRsvps.eventId),
  ]);

  const committeeMap = new Map(committeeRows.map((c) => [c.id, c]));
  const eventMap = new Map(eventList.map((e) => [e.id, e]));
  const rsvpCountMap = new Map(rsvpCounts.map((r) => [r.eventId, r.count]));

  const photosByEventId = new Map<string, PublicEventPhotoSummary[]>();
  const publicPhotos = photos
    .map((p) => ({
      id: p.id,
      eventId: p.eventId,
      eventTitle: p.eventId ? (eventMap.get(p.eventId)?.title ?? null) : null,
      src: mediaUrl(p.objectId, p.staticPath) ?? "",
      caption: p.caption,
      tag: p.tag,
      aspect: p.aspect,
    }))
    .filter((p) => Boolean(p.src));

  for (const photo of publicPhotos) {
    if (!photo.eventId) continue;
    const list = photosByEventId.get(photo.eventId) ?? [];
    list.push({
      id: photo.id,
      src: photo.src,
      caption: photo.caption,
      tag: photo.tag,
      aspect: photo.aspect,
    });
    photosByEventId.set(photo.eventId, list);
  }

  const projectCountByCommittee = new Map<string, number>();
  for (const proj of projectRows) {
    if (!proj.committeeId) continue;
    projectCountByCommittee.set(
      proj.committeeId,
      (projectCountByCommittee.get(proj.committeeId) ?? 0) + 1
    );
  }

  const avatarsByCommittee = new Map<string, CommitteeAvatarPreview[]>();
  for (const m of members) {
    if (!m.committeeId) continue;
    const list = avatarsByCommittee.get(m.committeeId) ?? [];
    if (list.length < 3) {
      list.push({
        id: m.id,
        fullName: m.fullName,
        colorUrl: resolveMemberPortrait(m.fullName, m.colorObjectId, m.staticColorPath),
      });
      avatarsByCommittee.set(m.committeeId, list);
    }
  }

  const detailedEvents = eventList.map((e) =>
    buildPublicEventDetail(e, committeeMap, rsvpCountMap, photosByEventId, todayIst)
  );
  const upcomingEvents = detailedEvents
    .filter((e) => e.isUpcoming)
    .sort((a, b) => {
      if (a.eventDate && b.eventDate) return a.eventDate.localeCompare(b.eventDate);
      if (a.eventDate) return -1;
      if (b.eventDate) return 1;
      return a.title.localeCompare(b.title);
    });

  const featuredProjects: PublicProjectItem[] = projectRows.slice(0, 6).map((p) => {
    const c = p.committeeId ? committeeMap.get(p.committeeId) : undefined;
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      summary: p.summary,
      problemStatement: p.problemStatement,
      committeeId: p.committeeId,
      committeeCode: c?.code ?? null,
      committeeName: c?.name ?? null,
      builders: p.builders,
      techStack: p.techStack,
      status: p.status,
      githubUrl: p.githubUrl,
      demoUrl: p.demoUrl,
      coverUrl: mediaUrl(p.coverObjectId, p.staticCoverPath),
      featured: p.featured,
      sortOrder: p.sortOrder,
    };
  });

  return {
    goals,
    committees: committeeRows.map((c) => ({
      ...c,
      activeProjectCount: projectCountByCommittee.get(c.id) ?? 0,
      memberAvatars: avatarsByCommittee.get(c.id) ?? [],
      activityTags: getCommitteeHubMeta(c.code)?.activityTags ?? [],
    })),
    news: news.map((n): PublicNewsItem => ({
      id: n.id,
      title: n.title,
      summary: n.summary,
      bodyMarkdown: n.bodyMarkdown ?? null,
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
    photos: publicPhotos,
    events: eventList.map((e) => ({
      id: e.id,
      title: e.title,
      eventDate: e.eventDate,
      venue: e.venue,
      summary: e.summary,
    })),
    upcomingEvents,
    featuredProjects,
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

  const [members, committeeRows, projectRows] = await Promise.all([
    db
      .select()
      .from(teamMembers)
      .where(eq(teamMembers.published, true))
      .orderBy(asc(teamMembers.sortOrder)),
    db.select().from(committees).orderBy(asc(committees.sortOrder)),
    db
      .select()
      .from(projects)
      .where(eq(projects.published, true))
      .orderBy(desc(projects.featured), asc(projects.sortOrder), desc(projects.createdAt)),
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
    projects: projectRows.map((p): PublicProjectItem => {
      const c = p.committeeId ? committeeMap.get(p.committeeId) : undefined;
      return {
        id: p.id,
        slug: p.slug,
        title: p.title,
        summary: p.summary,
        problemStatement: p.problemStatement,
        committeeId: p.committeeId,
        committeeCode: c?.code ?? null,
        committeeName: c?.name ?? null,
        builders: p.builders,
        techStack: p.techStack,
        status: p.status,
        githubUrl: p.githubUrl,
        demoUrl: p.demoUrl,
        coverUrl: mediaUrl(p.coverObjectId, p.staticCoverPath),
        featured: p.featured,
        sortOrder: p.sortOrder,
      };
    }),
  };
}

export async function getPublicProjects(filters?: {
  committeeCode?: string;
  status?: string;
  featuredOnly?: boolean;
}): Promise<PublicProjectItem[]> {
  await ensureInitialized();
  const db = getDb();

  const [projectRows, committeeRows] = await Promise.all([
    db
      .select()
      .from(projects)
      .where(eq(projects.published, true))
      .orderBy(desc(projects.featured), asc(projects.sortOrder), desc(projects.createdAt)),
    db.select().from(committees).orderBy(asc(committees.sortOrder)),
  ]);

  const committeeMap = new Map(committeeRows.map((c) => [c.id, c]));
  const normalizedCode = filters?.committeeCode?.trim().toUpperCase();
  const normalizedStatus = filters?.status?.trim().toLowerCase();

  return projectRows
    .map((p): PublicProjectItem => {
      const c = p.committeeId ? committeeMap.get(p.committeeId) : undefined;
      return {
        id: p.id,
        slug: p.slug,
        title: p.title,
        summary: p.summary,
        problemStatement: p.problemStatement,
        committeeId: p.committeeId,
        committeeCode: c?.code ?? null,
        committeeName: c?.name ?? null,
        builders: p.builders,
        techStack: p.techStack,
        status: p.status,
        githubUrl: p.githubUrl,
        demoUrl: p.demoUrl,
        coverUrl: mediaUrl(p.coverObjectId, p.staticCoverPath),
        featured: p.featured,
        sortOrder: p.sortOrder,
      };
    })
    .filter((p) => {
      if (normalizedCode && p.committeeCode?.toUpperCase() !== normalizedCode) return false;
      if (normalizedStatus && p.status.toLowerCase() !== normalizedStatus) return false;
      if (filters?.featuredOnly && !p.featured) return false;
      return true;
    });
}

export async function getPublicEvents(): Promise<{
  upcoming: PublicEventDetail[];
  past: PublicEventDetail[];
  todayIst: string;
}> {
  await ensureInitialized();
  const db = getDb();
  const todayIst = getTodayIstDate();

  const [eventRows, committeeRows, rsvpCounts, photoRows] = await Promise.all([
    db
      .select()
      .from(events)
      .where(eq(events.published, true))
      .orderBy(desc(events.eventDate), asc(events.title)),
    db.select().from(committees).orderBy(asc(committees.sortOrder)),
    db
      .select({
        eventId: eventRsvps.eventId,
        count: sql<number>`count(*)::int`,
      })
      .from(eventRsvps)
      .where(eq(eventRsvps.status, "confirmed"))
      .groupBy(eventRsvps.eventId),
    db
      .select()
      .from(eventPhotos)
      .where(eq(eventPhotos.published, true))
      .orderBy(asc(eventPhotos.sortOrder)),
  ]);

  const committeeMap = new Map(committeeRows.map((c) => [c.id, c]));
  const rsvpCountMap = new Map(rsvpCounts.map((r) => [r.eventId, r.count]));
  const photosByEventId = new Map<string, PublicEventPhotoSummary[]>();

  for (const p of photoRows) {
    if (!p.eventId) continue;
    const src = mediaUrl(p.objectId, p.staticPath);
    if (!src) continue;
    const list = photosByEventId.get(p.eventId) ?? [];
    list.push({
      id: p.id,
      src,
      caption: p.caption,
      tag: p.tag,
      aspect: p.aspect,
    });
    photosByEventId.set(p.eventId, list);
  }

  const detailed = eventRows.map((row) =>
    buildPublicEventDetail(row, committeeMap, rsvpCountMap, photosByEventId, todayIst)
  );

  const upcoming = detailed
    .filter((e) => e.isUpcoming)
    .sort((a, b) => {
      if (a.eventDate && b.eventDate) return a.eventDate.localeCompare(b.eventDate);
      if (a.eventDate) return -1;
      if (b.eventDate) return 1;
      return a.title.localeCompare(b.title);
    });

  const past = detailed
    .filter((e) => !e.isUpcoming)
    .sort((a, b) => (b.eventDate ?? "").localeCompare(a.eventDate ?? ""));

  return { upcoming, past, todayIst };
}

export async function getPublicEventByIdOrSlug(
  idOrSlug: string
): Promise<PublicEventDetail | null> {
  await ensureInitialized();
  const db = getDb();
  const todayIst = getTodayIstDate();
  const trimmed = idOrSlug.trim();
  if (!trimmed) return null;

  const matchClause = isValidUuid(trimmed)
    ? or(eq(events.id, trimmed), eq(events.slug, trimmed))
    : eq(events.slug, trimmed);

  const [row] = await db
    .select()
    .from(events)
    .where(and(matchClause, eq(events.published, true)))
    .limit(1);

  if (!row) return null;

  const [committeeRows, rsvpCounts, photoRows] = await Promise.all([
    row.committeeId
      ? db.select().from(committees).where(eq(committees.id, row.committeeId))
      : Promise.resolve([]),
    db
      .select({
        eventId: eventRsvps.eventId,
        count: sql<number>`count(*)::int`,
      })
      .from(eventRsvps)
      .where(and(eq(eventRsvps.eventId, row.id), eq(eventRsvps.status, "confirmed")))
      .groupBy(eventRsvps.eventId),
    db
      .select()
      .from(eventPhotos)
      .where(and(eq(eventPhotos.eventId, row.id), eq(eventPhotos.published, true)))
      .orderBy(asc(eventPhotos.sortOrder)),
  ]);

  const committeeMap = new Map(committeeRows.map((c) => [c.id, c]));
  const rsvpCountMap = new Map(rsvpCounts.map((r) => [r.eventId, r.count]));
  const photosByEventId = new Map<string, PublicEventPhotoSummary[]>();
  const eventPhotosList = photoRows
    .map((p) => {
      const src = mediaUrl(p.objectId, p.staticPath);
      if (!src) return null;
      return {
        id: p.id,
        src,
        caption: p.caption,
        tag: p.tag,
        aspect: p.aspect,
      };
    })
    .filter((p): p is PublicEventPhotoSummary => Boolean(p));
  photosByEventId.set(row.id, eventPhotosList);

  return buildPublicEventDetail(row, committeeMap, rsvpCountMap, photosByEventId, todayIst);
}

export async function getPublicPlaybooks(): Promise<PublicPlaybookItem[]> {
  await ensureInitialized();
  const db = getDb();

  const rows = await db
    .select()
    .from(departmentPlaybooks)
    .where(eq(departmentPlaybooks.published, true))
    .orderBy(asc(departmentPlaybooks.sortOrder), asc(departmentPlaybooks.department));

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    department: row.department,
    title: row.title,
    summary: row.summary,
    recommendedToolIds: row.recommendedToolIds,
    starterPrompts: row.starterPrompts,
    verificationChecklist: row.verificationChecklist,
    sortOrder: row.sortOrder,
  }));
}

export async function getPublicNewsArchive(): Promise<PublicNewsItem[]> {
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
    bodyMarkdown: n.bodyMarkdown ?? null,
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
