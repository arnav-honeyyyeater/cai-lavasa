import { NextRequest, NextResponse } from "next/server";
import { and, eq, or, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { eventRsvps, events } from "@/db/schema";
import { getTodayIstDate } from "@/lib/date-utils";
import {
  getClientIp,
  isRequestRateLimited,
  isValidUuid,
  recordAttempt,
  verifySameOrigin,
} from "@/lib/security";

const rsvpSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your full name.")
    .max(120, "Full name must be 120 characters or fewer."),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(180, "Email address must be 180 characters or fewer."),
  registerNumber: z
    .string()
    .trim()
    .max(40, "Register number must be 40 characters or fewer.")
    .optional()
    .default(""),
  department: z
    .string()
    .trim()
    .max(120, "Department must be 120 characters or fewer.")
    .optional()
    .default(""),
});

function parseRsvpEventLimit(): number {
  const raw = process.env.RSVP_EVENT_MAX_PER_15M?.trim();
  if (!raw) return 40;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 40;
}

class RsvpConflictError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rateKey = `rsvp:${ip}`;
  if (await isRequestRateLimited(rateKey, 20, 15)) {
    return NextResponse.json(
      { error: "Too many RSVP attempts. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  await recordAttempt(rateKey, true);

  const parsed = rsvpSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid RSVP details." },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const trimmedId = id.trim();
  if (!trimmedId) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  await ensureInitialized();
  const db = getDb();
  const todayIst = getTodayIstDate();
  const normalizedEmail = parsed.data.email.toLowerCase();
  const emailRateKey = `rsvp-email:${normalizedEmail}`;
  if (await isRequestRateLimited(emailRateKey, 5, 15)) {
    return NextResponse.json(
      {
        error:
          "Too many RSVP attempts for this email. Please wait a few minutes and try again.",
      },
      { status: 429 }
    );
  }
  await recordAttempt(emailRateKey, true);

  const matchClause = isValidUuid(trimmedId)
    ? or(eq(events.id, trimmedId), eq(events.slug, trimmedId))
    : eq(events.slug, trimmedId);

  const [targetEvent] = await db
    .select({ id: events.id })
    .from(events)
    .where(and(matchClause, eq(events.published, true)))
    .limit(1);

  if (!targetEvent) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const eventRateKey = `rsvp-event:${targetEvent.id}`;
  const eventLimit = parseRsvpEventLimit();
  if (await isRequestRateLimited(eventRateKey, eventLimit, 15)) {
    return NextResponse.json(
      {
        error:
          "This session is receiving high RSVP volume right now. Please try again in a few minutes.",
      },
      { status: 429 }
    );
  }
  await recordAttempt(eventRateKey, true);

  try {
    const result = await db.transaction(async (tx) => {
      const [event] = await tx
        .select()
        .from(events)
        .where(and(eq(events.id, targetEvent.id), eq(events.published, true)))
        .for("update")
        .limit(1);

      if (!event) {
        throw new RsvpConflictError("Event not found.", 404);
      }

      if (!event.rsvpEnabled) {
        throw new RsvpConflictError(
          "RSVP registration is not open for this session.",
          403
        );
      }

      if (event.eventDate && event.eventDate < todayIst) {
        throw new RsvpConflictError(
          "RSVP registration has closed because this session has already taken place.",
          400
        );
      }

      const [existing] = await tx
        .select({
          id: eventRsvps.id,
          status: eventRsvps.status,
        })
        .from(eventRsvps)
        .where(
          and(
            eq(eventRsvps.eventId, event.id),
            eq(sql`lower(${eventRsvps.email})`, normalizedEmail)
          )
        )
        .limit(1);

      if (existing && existing.status === "confirmed") {
        throw new RsvpConflictError(
          "You have already reserved a seat for this session with this email.",
          409
        );
      }

      const [countRow] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(eventRsvps)
        .where(
          and(
            eq(eventRsvps.eventId, event.id),
            eq(eventRsvps.status, "confirmed")
          )
        );

      const confirmedCount = countRow?.count ?? 0;

      if (event.maxCapacity !== null && confirmedCount >= event.maxCapacity) {
        throw new RsvpConflictError(
          "This session has reached full capacity.",
          409
        );
      }

      if (existing && existing.status !== "confirmed") {
        await tx
          .update(eventRsvps)
          .set({
            fullName: parsed.data.fullName,
            email: normalizedEmail,
            registerNumber: parsed.data.registerNumber.trim().toUpperCase(),
            department: parsed.data.department.trim(),
            status: "confirmed",
          })
          .where(eq(eventRsvps.id, existing.id));
      } else {
        await tx.insert(eventRsvps).values({
          eventId: event.id,
          fullName: parsed.data.fullName,
          email: normalizedEmail,
          registerNumber: parsed.data.registerNumber.trim().toUpperCase(),
          department: parsed.data.department.trim(),
          status: "confirmed",
        });
      }

      return {
        rsvpCount: confirmedCount + 1,
        maxCapacity: event.maxCapacity,
      };
    });

    return NextResponse.json(
      {
        ok: true,
        rsvpCount: result.rsvpCount,
        seatsRemaining:
          result.maxCapacity !== null
            ? Math.max(0, result.maxCapacity - result.rsvpCount)
            : null,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof RsvpConflictError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : "";
    if (/unique|duplicate/i.test(msg)) {
      return NextResponse.json(
        { error: "You have already reserved a seat for this session with this email." },
        { status: 409 }
      );
    }
    throw err;
  }
}
