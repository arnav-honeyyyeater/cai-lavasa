import { NextRequest, NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { committees, eventRsvps, events } from "@/db/schema";
import { isValidIsoDate } from "@/lib/date-utils";
import {
  getClientIp,
  requireApiRole,
  sanitizeExternalUrl,
  writeAuditLog,
} from "@/lib/security";
import { verifyPublicMediaId } from "@/lib/media-guard";

const TIME_HH_MM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

const optionalUuid = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z.string().uuid().nullable().optional()
);

const optionalIsoDate = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z
    .string()
    .trim()
    .refine((val) => isValidIsoDate(val), "Event date must be a valid YYYY-MM-DD date.")
    .nullable()
    .optional()
);

const optionalTime = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z
    .string()
    .trim()
    .refine((val) => TIME_HH_MM_RE.test(val), "Time must be in 24-hour HH:MM format.")
    .nullable()
    .optional()
);

const optionalCapacity = z.preprocess(
  (v) => {
    if (v === "" || v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isNaN(n) ? v : n;
  },
  z.number().int().min(1).max(5000).nullable().optional()
);

const createEventSchema = z.object({
  title: z.string().trim().min(3).max(180),
  slug: z.string().trim().max(120).optional().nullable(),
  eventType: z.enum(["workshop", "seminar", "outreach", "ideathon"]).default("workshop"),
  eventDate: optionalIsoDate,
  startTime: optionalTime,
  endTime: optionalTime,
  venue: z.string().trim().max(240).optional().nullable(),
  summary: z.string().trim().min(10).max(1200),
  committeeId: optionalUuid,
  rsvpEnabled: z.boolean().default(false),
  maxCapacity: optionalCapacity,
  recapMarkdown: z.string().trim().max(25000).optional().nullable(),
  slidesUrl: z.string().trim().max(400).optional().nullable(),
  coverObjectId: optionalUuid,
  published: z.boolean().default(false),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  await ensureInitialized();
  const db = getDb();

  const [eventRows, rsvpCounts] = await Promise.all([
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
        committeeCode: committees.code,
        committeeName: committees.name,
        rsvpEnabled: events.rsvpEnabled,
        maxCapacity: events.maxCapacity,
        recapMarkdown: events.recapMarkdown,
        slidesUrl: events.slidesUrl,
        coverObjectId: events.coverObjectId,
        staticCoverPath: events.staticCoverPath,
        published: events.published,
        createdAt: events.createdAt,
        updatedAt: events.updatedAt,
      })
      .from(events)
      .leftJoin(committees, eq(events.committeeId, committees.id))
      .orderBy(desc(events.eventDate), desc(events.createdAt)),
    db
      .select({
        eventId: eventRsvps.eventId,
        count: sql<number>`count(*)::int`,
      })
      .from(eventRsvps)
      .where(eq(eventRsvps.status, "confirmed"))
      .groupBy(eventRsvps.eventId),
  ]);

  const countMap = new Map(rsvpCounts.map((r) => [r.eventId, r.count]));

  return NextResponse.json({
    events: eventRows.map((row) => ({
      ...row,
      rsvpCount: countMap.get(row.id) ?? 0,
    })),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  const parsed = createEventSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid event payload." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (data.rsvpEnabled && !data.eventDate) {
    return NextResponse.json(
      { error: "An event date is required whenever RSVP registration is enabled." },
      { status: 400 }
    );
  }

  if (data.startTime && data.endTime && data.endTime <= data.startTime) {
    return NextResponse.json(
      { error: "End time must be later than start time." },
      { status: 400 }
    );
  }

  const slug = normalizeSlug(
    data.slug && data.slug.trim() ? data.slug : data.title
  );
  if (slug.length < 2) {
    return NextResponse.json(
      { error: "Event slug must contain at least 2 alphanumeric characters." },
      { status: 400 }
    );
  }

  const coverErr = await verifyPublicMediaId(data.coverObjectId, "image");
  if (coverErr) return NextResponse.json({ error: coverErr }, { status: 400 });

  await ensureInitialized();
  const db = getDb();

  const [existingSlug] = await db
    .select({ id: events.id })
    .from(events)
    .where(eq(events.slug, slug))
    .limit(1);
  if (existingSlug) {
    return NextResponse.json(
      { error: "An event with this slug already exists." },
      { status: 409 }
    );
  }

  const committeeId = data.committeeId ?? null;
  if (committeeId) {
    const [committee] = await db
      .select({ id: committees.id })
      .from(committees)
      .where(eq(committees.id, committeeId))
      .limit(1);
    if (!committee) {
      return NextResponse.json({ error: "Invalid committee ID." }, { status: 400 });
    }
  }

  const [created] = await db
    .insert(events)
    .values({
      slug,
      title: data.title,
      eventType: data.eventType,
      eventDate: data.eventDate ?? null,
      startTime: data.startTime ?? null,
      endTime: data.endTime ?? null,
      venue: data.venue?.trim() || null,
      summary: data.summary,
      committeeId,
      rsvpEnabled: data.rsvpEnabled,
      maxCapacity: data.maxCapacity ?? null,
      recapMarkdown: data.recapMarkdown?.trim() || null,
      slidesUrl: sanitizeExternalUrl(data.slidesUrl),
      coverObjectId: data.coverObjectId ?? null,
      published: data.published,
      createdBy: auth.user.id,
    })
    .returning();

  await writeAuditLog({
    actor: auth.user,
    action: "event.create",
    entityType: "event",
    entityId: created.id,
    metadata: {
      title: created.title,
      slug: created.slug,
      eventDate: created.eventDate,
      rsvpEnabled: created.rsvpEnabled,
      published: created.published,
    },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ event: { ...created, rsvpCount: 0 } }, { status: 201 });
}
