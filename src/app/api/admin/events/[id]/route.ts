import { NextRequest, NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { committees, events } from "@/db/schema";
import { isValidIsoDate } from "@/lib/date-utils";
import {
  getClientIp,
  isValidUuid,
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
    if (v === undefined) return undefined;
    if (v === "" || v === null) return null;
    const n = Number(v);
    return Number.isNaN(n) ? v : n;
  },
  z.number().int().min(1).max(5000).nullable().optional()
);

const patchEventSchema = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  slug: z.string().trim().max(120).optional(),
  eventType: z.enum(["workshop", "seminar", "outreach", "ideathon"]).optional(),
  eventDate: optionalIsoDate,
  startTime: optionalTime,
  endTime: optionalTime,
  venue: z.string().trim().max(240).optional().nullable(),
  summary: z.string().trim().min(10).max(1200).optional(),
  committeeId: optionalUuid,
  rsvpEnabled: z.boolean().optional(),
  maxCapacity: optionalCapacity,
  recapMarkdown: z.string().trim().max(25000).optional().nullable(),
  slidesUrl: z.string().trim().max(400).optional().nullable(),
  coverObjectId: optionalUuid,
  published: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  const parsed = patchEventSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid event update payload." },
      { status: 400 }
    );
  }

  await ensureInitialized();
  const db = getDb();

  const [existing] = await db
    .select()
    .from(events)
    .where(eq(events.id, id))
    .limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const data = parsed.data;
  const nextRsvpEnabled = data.rsvpEnabled ?? existing.rsvpEnabled;
  const nextEventDate =
    data.eventDate !== undefined ? data.eventDate : existing.eventDate;

  if (nextRsvpEnabled && !nextEventDate) {
    return NextResponse.json(
      { error: "An event date is required whenever RSVP registration is enabled." },
      { status: 400 }
    );
  }

  const nextStartTime =
    data.startTime !== undefined ? data.startTime : existing.startTime;
  const nextEndTime = data.endTime !== undefined ? data.endTime : existing.endTime;
  if (nextStartTime && nextEndTime && nextEndTime <= nextStartTime) {
    return NextResponse.json(
      { error: "End time must be later than start time." },
      { status: 400 }
    );
  }

  const patch: Record<string, unknown> = { updatedAt: new Date() };

  if (data.slug !== undefined) {
    const slug = normalizeSlug(data.slug);
    if (slug.length < 2) {
      return NextResponse.json(
        { error: "Event slug must contain at least 2 alphanumeric characters." },
        { status: 400 }
      );
    }
    const [collision] = await db
      .select({ id: events.id })
      .from(events)
      .where(and(eq(events.slug, slug), ne(events.id, id)))
      .limit(1);
    if (collision) {
      return NextResponse.json(
        { error: "Another event already uses this slug." },
        { status: 409 }
      );
    }
    patch.slug = slug;
  }

  if (data.committeeId !== undefined) {
    if (data.committeeId === null) {
      patch.committeeId = null;
    } else {
      const [committee] = await db
        .select({ id: committees.id })
        .from(committees)
        .where(eq(committees.id, data.committeeId))
        .limit(1);
      if (!committee) {
        return NextResponse.json({ error: "Invalid committee ID." }, { status: 400 });
      }
      patch.committeeId = committee.id;
    }
  }

  if (data.coverObjectId !== undefined) {
    const coverErr = await verifyPublicMediaId(data.coverObjectId, "image");
    if (coverErr) return NextResponse.json({ error: coverErr }, { status: 400 });
    patch.coverObjectId = data.coverObjectId;
  }

  if (data.title !== undefined) patch.title = data.title;
  if (data.eventType !== undefined) patch.eventType = data.eventType;
  if (data.eventDate !== undefined) patch.eventDate = data.eventDate;
  if (data.startTime !== undefined) patch.startTime = data.startTime;
  if (data.endTime !== undefined) patch.endTime = data.endTime;
  if (data.venue !== undefined) patch.venue = data.venue?.trim() || null;
  if (data.summary !== undefined) patch.summary = data.summary;
  if (data.rsvpEnabled !== undefined) patch.rsvpEnabled = data.rsvpEnabled;
  if (data.maxCapacity !== undefined) patch.maxCapacity = data.maxCapacity;
  if (data.recapMarkdown !== undefined) {
    patch.recapMarkdown = data.recapMarkdown?.trim() || null;
  }
  if (data.slidesUrl !== undefined) {
    patch.slidesUrl = sanitizeExternalUrl(data.slidesUrl);
  }
  if (data.published !== undefined) patch.published = data.published;

  const [updated] = await db
    .update(events)
    .set(patch)
    .where(eq(events.id, id))
    .returning();

  await writeAuditLog({
    actor: auth.user,
    action: "event.update",
    entityType: "event",
    entityId: updated.id,
    metadata: {
      title: updated.title,
      slug: updated.slug,
      eventDate: updated.eventDate,
      rsvpEnabled: updated.rsvpEnabled,
      published: updated.published,
    },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ event: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  await ensureInitialized();
  const db = getDb();
  const [deleted] = await db
    .delete(events)
    .where(eq(events.id, id))
    .returning({ id: events.id, title: events.title, slug: events.slug });

  if (!deleted) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  await writeAuditLog({
    actor: auth.user,
    action: "event.delete",
    entityType: "event",
    entityId: deleted.id,
    metadata: { title: deleted.title, slug: deleted.slug },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
