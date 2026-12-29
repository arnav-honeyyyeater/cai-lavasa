import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { eventRsvps, events } from "@/db/schema";
import {
  csvEscape,
  getClientIp,
  isValidUuid,
  requireApiRole,
  writeAuditLog,
} from "@/lib/security";

function buildCsvFilename(slugOrTitle: string): string {
  const slug = slugOrTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || "cai-event"}-rsvps.csv`;
}

export async function GET(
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

  const [event] = await db
    .select({
      id: events.id,
      slug: events.slug,
      title: events.title,
      eventDate: events.eventDate,
      rsvpEnabled: events.rsvpEnabled,
      maxCapacity: events.maxCapacity,
    })
    .from(events)
    .where(eq(events.id, id))
    .limit(1);

  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const rsvps = await db
    .select()
    .from(eventRsvps)
    .where(eq(eventRsvps.eventId, id))
    .orderBy(desc(eventRsvps.createdAt));

  if (req.nextUrl.searchParams.get("format") === "csv") {
    const header = [
      "Full Name",
      "Email",
      "Register Number",
      "Department",
      "Status",
      "Submitted At",
    ]
      .map(csvEscape)
      .join(",");

    const lines = rsvps.map((r) =>
      [
        csvEscape(r.fullName),
        csvEscape(r.email),
        csvEscape(r.registerNumber),
        csvEscape(r.department),
        csvEscape(r.status),
        csvEscape(r.createdAt.toISOString()),
      ].join(",")
    );

    const filename = buildCsvFilename(event.slug || event.title);

    return new NextResponse([header, ...lines].join("\r\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  const confirmedCount = rsvps.filter((r) => r.status === "confirmed").length;

  return NextResponse.json({
    event,
    rsvps,
    confirmedCount,
  });
}

const patchRsvpSchema = z.object({
  rsvpId: z.string().uuid(),
  status: z.enum(["confirmed", "cancelled"]),
});

class RsvpRestoreError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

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

  const parsed = patchRsvpSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid RSVP status update." }, { status: 400 });
  }

  await ensureInitialized();
  const db = getDb();

  let updated: typeof eventRsvps.$inferSelect;
  try {
    updated = await db.transaction(async (tx) => {
      const [event] = await tx
        .select()
        .from(events)
        .where(eq(events.id, id))
        .for("update")
        .limit(1);

      if (!event) {
        throw new RsvpRestoreError("Event not found.", 404);
      }

      const [existing] = await tx
        .select()
        .from(eventRsvps)
        .where(and(eq(eventRsvps.id, parsed.data.rsvpId), eq(eventRsvps.eventId, id)))
        .limit(1);

      if (!existing) {
        throw new RsvpRestoreError("RSVP record not found.", 404);
      }

      if (
        parsed.data.status === "confirmed" &&
        existing.status !== "confirmed" &&
        event.maxCapacity !== null
      ) {
        const [countRow] = await tx
          .select({ count: sql<number>`count(*)::int` })
          .from(eventRsvps)
          .where(and(eq(eventRsvps.eventId, id), eq(eventRsvps.status, "confirmed")));

        if ((countRow?.count ?? 0) >= event.maxCapacity) {
          throw new RsvpRestoreError(
            "Cannot restore RSVP: this session has already reached full capacity.",
            409
          );
        }
      }

      const [row] = await tx
        .update(eventRsvps)
        .set({ status: parsed.data.status })
        .where(and(eq(eventRsvps.id, existing.id), eq(eventRsvps.eventId, id)))
        .returning();

      return row;
    });
  } catch (err) {
    if (err instanceof RsvpRestoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }

  await writeAuditLog({
    actor: auth.user,
    action: "event.rsvp_update",
    entityType: "event_rsvp",
    entityId: updated.id,
    metadata: { eventId: id, status: updated.status },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ rsvp: updated });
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

  let rsvpId = req.nextUrl.searchParams.get("rsvpId");
  if (!rsvpId) {
    const body = (await req.json().catch(() => null)) as { rsvpId?: unknown } | null;
    if (body && typeof body.rsvpId === "string") {
      rsvpId = body.rsvpId;
    }
  }

  if (!isValidUuid(rsvpId)) {
    return NextResponse.json({ error: "Invalid RSVP ID." }, { status: 400 });
  }

  await ensureInitialized();
  const db = getDb();

  const [deleted] = await db
    .delete(eventRsvps)
    .where(and(eq(eventRsvps.id, rsvpId), eq(eventRsvps.eventId, id)))
    .returning({ id: eventRsvps.id, email: eventRsvps.email });

  if (!deleted) {
    return NextResponse.json({ error: "RSVP record not found." }, { status: 404 });
  }

  await writeAuditLog({
    actor: auth.user,
    action: "event.rsvp_delete",
    entityType: "event_rsvp",
    entityId: deleted.id,
    metadata: { eventId: id, email: deleted.email },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
