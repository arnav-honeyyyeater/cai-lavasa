import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  committees,
  departmentPlaybooks,
  events,
  newsItems,
  newsletterIssues,
  projects,
  registrationSettings,
  siteGoals,
  teamMembers,
} from "@/db/schema";
import { ensureInitialized } from "@/db/seed";
import { AI_TOOLS, type AiToolItem } from "@/content/ai-tools";
import { MANIFESTO_FACTS, SITE_INFO } from "@/content/site";
import { getCommitteeHubMeta } from "@/lib/committee-hubs";
import { getTodayIstDate } from "@/lib/date-utils";

export type AskCaiEntityType =
  | "committee"
  | "project"
  | "event"
  | "tool"
  | "playbook"
  | "person"
  | "news"
  | "newsletter"
  | "register"
  | "pillar";

export interface AskCaiActionLink {
  label: string;
  href: string;
  type: AskCaiEntityType;
  detail: string;
}

export interface AskCaiHighlight {
  title: string;
  subtitle: string;
  type: AskCaiEntityType;
  href: string;
}

export interface RetrievedCommittee {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  description: string;
  activityTags: string[];
  score: number;
}

export interface RetrievedProject {
  id: string;
  slug: string;
  title: string;
  summary: string;
  problemStatement: string;
  committeeCode: string | null;
  builders: string[];
  techStack: string[];
  status: string;
  score: number;
}

export interface RetrievedEvent {
  id: string;
  slug: string | null;
  title: string;
  eventType: string;
  eventDate: string | null;
  startTime: string | null;
  endTime: string | null;
  venue: string | null;
  summary: string;
  committeeCode: string | null;
  rsvpEnabled: boolean;
  isUpcoming: boolean;
  score: number;
}

export interface RetrievedPlaybook {
  id: string;
  slug: string;
  department: string;
  title: string;
  summary: string;
  recommendedToolIds: string[];
  score: number;
}

export interface RetrievedTool {
  tool: AiToolItem;
  score: number;
}

export interface RetrievedPerson {
  id: string;
  fullName: string;
  roleTitle: string;
  department: string;
  committeeCode: string | null;
  isFacultySpotlight: boolean;
  bio: string | null;
  score: number;
}

export interface RetrievedNews {
  id: string;
  title: string;
  summary: string;
  category: string;
  sourceLabel: string;
  score: number;
}

export interface RetrievedNewsletter {
  slug: string;
  issueLabel: string;
  title: string;
  excerpt: string;
  score: number;
}

export interface PublicIntakeSummary {
  isOpen: boolean;
  cycleLabel: string;
  interviewDate: string | null;
  interviewTime: string | null;
  interviewVenue: string;
  closedMessage: string;
}

export interface AskCaiRetrievalResult {
  query: string;
  tokens: string[];
  topScore: number;
  committees: RetrievedCommittee[];
  allCommittees: RetrievedCommittee[];
  allCommitteesCount: number;
  projects: RetrievedProject[];
  featuredProjects: RetrievedProject[];
  events: RetrievedEvent[];
  upcomingEvents: RetrievedEvent[];
  upcomingEventsCount: number;
  tools: RetrievedTool[];
  playbooks: RetrievedPlaybook[];
  allPlaybooks: RetrievedPlaybook[];
  people: RetrievedPerson[];
  facultyMentors: RetrievedPerson[];
  news: RetrievedNews[];
  recentNews: RetrievedNews[];
  newsletters: RetrievedNewsletter[];
  intake: PublicIntakeSummary;
  links: AskCaiActionLink[];
  highlights: AskCaiHighlight[];
  contextSnippets: string[];
}

const STOP_WORDS = new Set([
  "a",
  "about",
  "an",
  "and",
  "any",
  "are",
  "at",
  "be",
  "can",
  "do",
  "does",
  "find",
  "for",
  "give",
  "how",
  "i",
  "in",
  "is",
  "it",
  "list",
  "me",
  "my",
  "of",
  "on",
  "or",
  "please",
  "show",
  "tell",
  "that",
  "the",
  "there",
  "this",
  "to",
  "us",
  "was",
  "we",
  "what",
  "when",
  "where",
  "which",
  "who",
  "with",
  "you",
]);

export function tokenizeQuery(query: string): string[] {
  const cleaned = query
    .toLowerCase()
    .replace(/[^a-z0-9\s.+/-]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  const meaningful = cleaned.filter((t) => !STOP_WORDS.has(t));
  return Array.from(new Set(meaningful.length > 0 ? meaningful : cleaned));
}

function scoreFields(
  tokens: string[],
  rawQuery: string,
  primaryText: string,
  secondaryText: string
): number {
  if (tokens.length === 0) return 0;
  const primary = primaryText.toLowerCase();
  const secondary = secondaryText.toLowerCase();
  const qLower = rawQuery.trim().toLowerCase();

  let score = 0;
  if (qLower.length >= 3 && primary.includes(qLower)) {
    score += 6;
  } else if (qLower.length >= 4 && secondary.includes(qLower)) {
    score += 3;
  }

  let matchedCount = 0;
  for (const token of tokens) {
    const stem = token.length > 4 && token.endsWith("s") ? token.slice(0, -1) : token;
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const wordRe = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
    if (wordRe.test(primary)) {
      score += 4;
      matchedCount += 1;
    } else if (primary.includes(token) || (stem !== token && primary.includes(stem))) {
      score += 2.5;
      matchedCount += 1;
    } else if (wordRe.test(secondary)) {
      score += 2;
      matchedCount += 1;
    } else if (secondary.includes(token) || (stem !== token && secondary.includes(stem))) {
      score += 1;
      matchedCount += 1;
    }
  }

  if (tokens.length > 1 && matchedCount === tokens.length) {
    score += 3;
  }
  return score;
}

export async function retrieveAskCaiContext(query: string): Promise<AskCaiRetrievalResult> {
  await ensureInitialized();
  const db = getDb();
  const todayIst = getTodayIstDate();
  const tokens = tokenizeQuery(query);

  // Strictly query ONLY public records with published = true on every publishable table.
  // Never query adminUsers, adminSessions, auditLogs, loginAttempts, memberRegistrations,
  // newsletterSubscribers, attendanceSessions, attendanceRecords, or eventRsvps.
  const [
    committeeRows,
    goalRows,
    projectRows,
    eventRows,
    playbookRows,
    memberRows,
    newsRows,
    issueRows,
    intakeRows,
  ] = await Promise.all([
    db
      .select({
        id: committees.id,
        code: committees.code,
        name: committees.name,
        subtitle: committees.subtitle,
        description: committees.description,
      })
      .from(committees)
      .orderBy(asc(committees.sortOrder)),
    db
      .select({
        code: siteGoals.code,
        title: siteGoals.title,
        summary: siteGoals.summary,
      })
      .from(siteGoals)
      .orderBy(asc(siteGoals.sortOrder)),
    db
      .select({
        id: projects.id,
        slug: projects.slug,
        title: projects.title,
        summary: projects.summary,
        problemStatement: projects.problemStatement,
        committeeId: projects.committeeId,
        builders: projects.builders,
        techStack: projects.techStack,
        status: projects.status,
      })
      .from(projects)
      .where(eq(projects.published, true))
      .orderBy(desc(projects.featured), asc(projects.sortOrder)),
    db
      .select({
        id: events.id,
        slug: events.slug,
        title: events.title,
        eventType: events.eventType,
        eventDate: events.eventDate,
        startTime: events.startTime,
        endTime: events.endTime,
        venue: events.venue,
        summary: events.summary,
        committeeId: events.committeeId,
        rsvpEnabled: events.rsvpEnabled,
      })
      .from(events)
      .where(eq(events.published, true))
      .orderBy(desc(events.eventDate), asc(events.title)),
    db
      .select({
        id: departmentPlaybooks.id,
        slug: departmentPlaybooks.slug,
        department: departmentPlaybooks.department,
        title: departmentPlaybooks.title,
        summary: departmentPlaybooks.summary,
        recommendedToolIds: departmentPlaybooks.recommendedToolIds,
      })
      .from(departmentPlaybooks)
      .where(eq(departmentPlaybooks.published, true))
      .orderBy(asc(departmentPlaybooks.sortOrder)),
    db
      .select({
        id: teamMembers.id,
        fullName: teamMembers.fullName,
        roleTitle: teamMembers.roleTitle,
        department: teamMembers.department,
        committeeId: teamMembers.committeeId,
        bio: teamMembers.bio,
        isFacultySpotlight: teamMembers.isFacultySpotlight,
      })
      .from(teamMembers)
      .where(eq(teamMembers.published, true))
      .orderBy(asc(teamMembers.sortOrder)),
    db
      .select({
        id: newsItems.id,
        title: newsItems.title,
        summary: newsItems.summary,
        category: newsItems.category,
        sourceLabel: newsItems.sourceLabel,
      })
      .from(newsItems)
      .where(eq(newsItems.published, true))
      .orderBy(desc(newsItems.publishedAt), asc(newsItems.sortOrder)),
    db
      .select({
        slug: newsletterIssues.slug,
        issueLabel: newsletterIssues.issueLabel,
        title: newsletterIssues.title,
        excerpt: newsletterIssues.excerpt,
      })
      .from(newsletterIssues)
      .where(eq(newsletterIssues.published, true))
      .orderBy(desc(newsletterIssues.publishedAt)),
    db
      .select({
        isOpen: registrationSettings.isOpen,
        cycleLabel: registrationSettings.cycleLabel,
        interviewDate: registrationSettings.interviewDate,
        interviewTime: registrationSettings.interviewTime,
        interviewVenue: registrationSettings.interviewVenue,
        closedMessage: registrationSettings.closedMessage,
      })
      .from(registrationSettings)
      .where(eq(registrationSettings.id, "default"))
      .limit(1),
  ]);

  const committeeById = new Map(committeeRows.map((c) => [c.id, c]));

  const allCommittees: RetrievedCommittee[] = committeeRows.map((c) => {
    const meta = getCommitteeHubMeta(c.code);
    const tags = meta ? [...meta.activityTags] : [];
    const focus = meta?.focusSummary ?? "";
    const score = scoreFields(
      tokens,
      query,
      `${c.code} ${c.name} ${c.subtitle}`,
      `${c.description} ${tags.join(" ")} ${focus}`
    );
    return {
      id: c.id,
      code: c.code,
      name: c.name,
      subtitle: c.subtitle,
      description: c.description,
      activityTags: tags,
      score,
    };
  });

  const scoredCommittees = allCommittees
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score);

  const allProjects: RetrievedProject[] = projectRows.map((p) => {
    const committeeCode = p.committeeId ? (committeeById.get(p.committeeId)?.code ?? null) : null;
    const score = scoreFields(
      tokens,
      query,
      `${p.title} ${committeeCode ?? ""} ${p.techStack.join(" ")}`,
      `${p.summary} ${p.problemStatement} ${p.builders.join(" ")} ${p.status}`
    );
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      summary: p.summary,
      problemStatement: p.problemStatement,
      committeeCode,
      builders: p.builders,
      techStack: p.techStack,
      status: p.status,
      score,
    };
  });

  const scoredProjects = allProjects
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score);

  const detailedEvents = eventRows.map((e) => {
    const committeeCode = e.committeeId ? (committeeById.get(e.committeeId)?.code ?? null) : null;
    const isUpcoming = e.eventDate === null || e.eventDate >= todayIst;
    const score = scoreFields(
      tokens,
      query,
      `${e.title} ${e.eventType} ${committeeCode ?? ""}`,
      `${e.summary} ${e.venue ?? ""} ${e.eventDate ?? ""} ${isUpcoming ? "upcoming workshop rsvp" : "past"}`
    );
    return {
      id: e.id,
      slug: e.slug,
      title: e.title,
      eventType: e.eventType,
      eventDate: e.eventDate,
      startTime: e.startTime,
      endTime: e.endTime,
      venue: e.venue,
      summary: e.summary,
      committeeCode,
      rsvpEnabled: e.rsvpEnabled,
      isUpcoming,
      score,
    };
  });

  const upcomingEvents = detailedEvents
    .filter((e) => e.isUpcoming)
    .sort((a, b) => (a.eventDate ?? "9999").localeCompare(b.eventDate ?? "9999"));
  const upcomingEventsCount = upcomingEvents.length;
  const scoredEvents = detailedEvents
    .filter((e) => e.score > 0)
    .sort((a, b) => b.score - a.score);

  const allPlaybooks: RetrievedPlaybook[] = playbookRows.map((pb) => {
    const score = scoreFields(
      tokens,
      query,
      `${pb.department} ${pb.title}`,
      `${pb.summary} ${pb.recommendedToolIds.join(" ")} playbook workflow checklist`
    );
    return {
      id: pb.id,
      slug: pb.slug,
      department: pb.department,
      title: pb.title,
      summary: pb.summary,
      recommendedToolIds: pb.recommendedToolIds,
      score,
    };
  });

  const scoredPlaybooks = allPlaybooks
    .filter((pb) => pb.score > 0)
    .sort((a, b) => b.score - a.score);

  const scoredTools: RetrievedTool[] = AI_TOOLS.map((tool) => {
    const score = scoreFields(
      tokens,
      query,
      `${tool.name} ${tool.maker} ${tool.category}`,
      `${tool.purpose} ${tool.topModel} ${tool.description} ${tool.pricing} ${tool.licenseType} ${tool.deployment} ${tool.highlights.join(" ")} ${tool.keywords.join(" ")}`
    );
    return { tool, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  const allPeople: RetrievedPerson[] = memberRows.map((m) => {
    const committeeCode = m.committeeId ? (committeeById.get(m.committeeId)?.code ?? null) : null;
    const score = scoreFields(
      tokens,
      query,
      `${m.fullName} ${m.roleTitle} ${m.department}`,
      `${m.bio ?? ""} ${committeeCode ?? ""} ${m.isFacultySpotlight ? "faculty mentor" : "member"}`
    );
    return {
      id: m.id,
      fullName: m.fullName,
      roleTitle: m.roleTitle,
      department: m.department,
      committeeCode,
      isFacultySpotlight: m.isFacultySpotlight,
      bio: m.bio,
      score,
    };
  });

  const scoredPeople = allPeople
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score);
  const facultyMentors = allPeople.filter((m) => m.isFacultySpotlight);

  const allNews: RetrievedNews[] = newsRows.map((n) => {
    const score = scoreFields(
      tokens,
      query,
      `${n.title} ${n.category}`,
      `${n.summary} ${n.sourceLabel}`
    );
    return {
      id: n.id,
      title: n.title,
      summary: n.summary,
      category: n.category,
      sourceLabel: n.sourceLabel,
      score,
    };
  });

  const scoredNews = allNews
    .filter((n) => n.score > 0)
    .sort((a, b) => b.score - a.score);

  const scoredNewsletters: RetrievedNewsletter[] = issueRows
    .map((i) => {
      const score = scoreFields(
        tokens,
        query,
        `${i.issueLabel} ${i.title}`,
        `${i.excerpt} newsletter dispatch`
      );
      return {
        slug: i.slug,
        issueLabel: i.issueLabel,
        title: i.title,
        excerpt: i.excerpt,
        score,
      };
    })
    .filter((i) => i.score > 0)
    .sort((a, b) => b.score - a.score);

  const intakeRow = intakeRows[0];
  const intake: PublicIntakeSummary = {
    isOpen: intakeRow?.isOpen ?? true,
    cycleLabel: intakeRow?.cycleLabel ?? "Membership Intake",
    interviewDate: intakeRow?.interviewDate ?? null,
    interviewTime: intakeRow?.interviewTime ?? null,
    interviewVenue:
      intakeRow?.interviewVenue ??
      "Block 4, First Floor, Innovation Centre, CHRIST Pune Lavasa",
    closedMessage:
      intakeRow?.closedMessage ??
      "Student membership registrations are currently closed. Subscribe to our newsletter for the next intake announcement.",
  };

  const allScores = [
    scoredCommittees[0]?.score ?? 0,
    scoredProjects[0]?.score ?? 0,
    scoredEvents[0]?.score ?? 0,
    scoredPlaybooks[0]?.score ?? 0,
    scoredTools[0]?.score ?? 0,
    scoredPeople[0]?.score ?? 0,
    scoredNews[0]?.score ?? 0,
    scoredNewsletters[0]?.score ?? 0,
  ];
  const topScore = Math.max(0, ...allScores);

  // Build deduplicated verified in-app links and highlights
  const links: AskCaiActionLink[] = [];
  const highlights: AskCaiHighlight[] = [];
  const seenHrefs = new Set<string>();

  const pushLink = (
    link: AskCaiActionLink,
    highlightSubtitle?: string
  ) => {
    if (seenHrefs.has(link.href)) return;
    seenHrefs.add(link.href);
    links.push(link);
    if (highlightSubtitle) {
      highlights.push({
        title: link.label,
        subtitle: highlightSubtitle,
        type: link.type,
        href: link.href,
      });
    }
  };

  for (const c of scoredCommittees.slice(0, 2)) {
    pushLink(
      {
        label: `${c.code}: ${c.name}`,
        href: `/team?committee=${encodeURIComponent(c.code)}`,
        type: "committee",
        detail: `${c.subtitle} committee hub`,
      },
      c.description
    );
  }

  for (const p of scoredProjects.slice(0, 2)) {
    pushLink(
      {
        label: p.title,
        href: `/projects#${p.slug}`,
        type: "project",
        detail: `${p.committeeCode ?? "CAI"} · ${p.status}`,
      },
      p.summary
    );
  }

  for (const e of scoredEvents.slice(0, 2)) {
    pushLink(
      {
        label: e.title,
        href: `/events#${e.slug ?? e.id}`,
        type: "event",
        detail: e.eventDate ? `${e.eventDate} · ${e.eventType}` : e.eventType,
      },
      e.summary
    );
  }

  for (const pb of scoredPlaybooks.slice(0, 2)) {
    pushLink(
      {
        label: `${pb.department} Playbook`,
        href: "/tools#playbooks",
        type: "playbook",
        detail: pb.title,
      },
      pb.summary
    );
  }

  for (const t of scoredTools.slice(0, 2)) {
    pushLink(
      {
        label: t.tool.name,
        href: `/tools?tool=${encodeURIComponent(t.tool.id)}`,
        type: "tool",
        detail: `${t.tool.category} · ${t.tool.pricing}`,
      },
      `${t.tool.purpose} (${t.tool.topModel})`
    );
  }

  for (const m of scoredPeople.slice(0, 2)) {
    const href = m.committeeCode
      ? `/team?committee=${encodeURIComponent(m.committeeCode)}`
      : "/team";
    pushLink(
      {
        label: m.fullName,
        href,
        type: "person",
        detail: m.roleTitle,
      },
      m.bio ?? m.roleTitle
    );
  }

  for (const n of scoredNews.slice(0, 2)) {
    pushLink(
      {
        label: n.title,
        href: `/news?dispatch=${encodeURIComponent(n.id)}`,
        type: "news",
        detail: `${n.category} · ${n.sourceLabel}`,
      },
      n.summary
    );
  }

  for (const nl of scoredNewsletters.slice(0, 1)) {
    pushLink(
      {
        label: `${nl.issueLabel}: ${nl.title}`,
        href: `/newsletter/${nl.slug}`,
        type: "newsletter",
        detail: "Published Centre dispatch",
      },
      nl.excerpt
    );
  }

  const committeeSnippets =
    scoredCommittees.length > 0
      ? scoredCommittees
          .slice(0, 4)
          .map((c) => `Committee ${c.code} (${c.name}, ${c.subtitle}): ${c.description}`)
      : allCommittees.map(
          (c) => `Committee ${c.code} (${c.name}, ${c.subtitle}): ${c.description}`
        );

  const eventSnippets =
    scoredEvents.length > 0
      ? scoredEvents
          .slice(0, 4)
          .map(
            (e) =>
              `Event "${e.title}" (${e.eventType}, ${e.eventDate ?? "TBA"}, ${e.isUpcoming ? "upcoming" : "past"}): ${e.summary}`
          )
      : upcomingEvents
          .slice(0, 4)
          .map(
            (e) =>
              `Upcoming Event "${e.title}" (${e.eventType}, ${e.eventDate ?? "TBA"}): ${e.summary}`
          );

  const playbookSnippets =
    scoredPlaybooks.length > 0
      ? scoredPlaybooks
          .slice(0, 3)
          .map(
            (pb) =>
              `Departmental Playbook (${pb.department}): ${pb.title}. ${pb.summary} Tools: ${pb.recommendedToolIds.join(", ")}.`
          )
      : allPlaybooks.map(
          (pb) => `Departmental Playbook (${pb.department}): ${pb.title}.`
        );

  // Grounded text snippets for synthesis (strictly public, no PII)
  const contextSnippets: string[] = [
    `Organization: ${SITE_INFO.name} (${SITE_INFO.shortName}) at ${SITE_INFO.university}. Tagline: ${SITE_INFO.tagline}. Mission: ${SITE_INFO.mission}. Location: ${SITE_INFO.address}. Email: ${SITE_INFO.email}. Instagram: ${SITE_INFO.instagramHandle}. ${SITE_INFO.inauguratedLabel}.`,
    `Membership intake (${intake.cycleLabel}): ${intake.isOpen ? "OPEN" : "CLOSED"}. Interview venue: ${intake.interviewVenue}.`,
    `Five Pillars: ${goalRows.map((g) => `${g.code} (${g.title})`).join("; ")}.`,
    `Manifesto facts: ${MANIFESTO_FACTS.map((f) => `${f.title}: ${f.body}`).join(" | ")}.`,
    ...committeeSnippets,
    ...scoredProjects
      .slice(0, 4)
      .map(
        (p) =>
          `Project "${p.title}" [${p.status}, ${p.committeeCode ?? "CAI"}]: ${p.summary} Stack: ${p.techStack.join(", ")}.`
      ),
    ...eventSnippets,
    ...playbookSnippets,
    ...scoredTools
      .slice(0, 4)
      .map(
        ({ tool }) =>
          `AI Tool "${tool.name}" by ${tool.maker} (${tool.category}, ${tool.pricing}, ${tool.licenseType}, ${tool.deployment}): ${tool.purpose}. ${tool.description}`
      ),
    ...scoredPeople
      .slice(0, 3)
      .map((m) => `Person: ${m.fullName}, ${m.roleTitle} (${m.department}). ${m.bio ?? ""}`),
    ...scoredNews
      .slice(0, 3)
      .map((n) => `News (${n.category}): ${n.title}. ${n.summary}`),
  ];

  return {
    query,
    tokens,
    topScore,
    committees: scoredCommittees,
    allCommittees,
    allCommitteesCount: committeeRows.length,
    projects: scoredProjects,
    featuredProjects: allProjects.slice(0, 4),
    events: scoredEvents,
    upcomingEvents,
    upcomingEventsCount,
    tools: scoredTools,
    playbooks: scoredPlaybooks,
    allPlaybooks,
    people: scoredPeople,
    facultyMentors,
    news: scoredNews,
    recentNews: allNews.slice(0, 4),
    newsletters: scoredNewsletters,
    intake,
    links: links.slice(0, 6),
    highlights: highlights.slice(0, 4),
    contextSnippets,
  };
}
