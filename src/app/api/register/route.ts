import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { committees, memberRegistrations, registrationSettings } from "@/db/schema";
import { getClientIp, isRateLimited, recordAttempt, verifySameOrigin } from "@/lib/security";
import { sendRegistrationConfirmationEmail } from "@/lib/mailer";

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(120),
  email: z.string().trim().email("Enter a valid email address.").max(180),
  registerNumber: z.string().trim().min(3, "Enter your university register number.").max(40),
  program: z.string().trim().min(2, "Enter your programme or department.").max(120),
  yearOfStudy: z.string().trim().min(1, "Select your year of study.").max(40),
  preferredCommitteeId: z.string().uuid().optional().nullable(),
  interests: z.string().trim().max(800).optional(),
  answers: z.record(z.string().max(80), z.string().max(800)).optional(),
  website: z.string().optional(), // honeypot
});

function generateReferenceCode(): string {
  const token = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `CAI-${new Date().getFullYear()}-${token}`;
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const parsed = registerSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid registration details." },
      { status: 400 }
    );
  }

  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return NextResponse.json(
      {
        ok: true,
        referenceCode: "CAI-2026-0000",
        confirmationEmailStatus: "queued",
        message: "Registration received.",
      },
      { status: 201 }
    );
  }

  await ensureInitialized();
  const db = getDb();

  const [settings] = await db
    .select()
    .from(registrationSettings)
    .where(eq(registrationSettings.id, "default"))
    .limit(1);

  if (settings && !settings.isOpen) {
    return NextResponse.json(
      {
        error:
          settings.closedMessage ||
          "Student membership registrations are currently closed.",
      },
      { status: 403 }
    );
  }

  const ip = getClientIp(req);
  const rateKey = `register:${ip}`;
  // Limit repeated failed/duplicate attempts per IP without locking out students on shared campus Wi-Fi
  if (await isRateLimited(rateKey, 20, 15)) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again in 15 minutes." },
      { status: 429 }
    );
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const normalizedRegNo = parsed.data.registerNumber.trim().toUpperCase();

  const existing = await db
    .select({
      id: memberRegistrations.id,
      referenceCode: memberRegistrations.referenceCode,
      email: memberRegistrations.email,
      registerNumber: memberRegistrations.registerNumber,
    })
    .from(memberRegistrations)
    .where(
      and(
        or(
          eq(sql`lower(${memberRegistrations.email})`, normalizedEmail),
          eq(sql`upper(${memberRegistrations.registerNumber})`, normalizedRegNo)
        ),
        inArray(memberRegistrations.status, ["pending", "approved", "waitlisted"])
      )
    )
    .limit(1);

  if (existing.length > 0) {
    await recordAttempt(rateKey, false);
    const conflictField =
      existing[0].email.toLowerCase() === normalizedEmail
        ? normalizedEmail
        : `register number ${normalizedRegNo}`;
    return NextResponse.json(
      {
        error: `An application for ${conflictField} is already on file (Reference: ${existing[0].referenceCode}).`,
      },
      { status: 409 }
    );
  }

  let committeeName: string | null = null;
  const preferredCommitteeId = parsed.data.preferredCommitteeId ?? null;
  if (preferredCommitteeId) {
    const [committee] = await db
      .select({ id: committees.id, name: committees.name, code: committees.code })
      .from(committees)
      .where(eq(committees.id, preferredCommitteeId))
      .limit(1);
    if (!committee) {
      await recordAttempt(rateKey, false);
      return NextResponse.json({ error: "Selected committee does not exist." }, { status: 400 });
    }
    committeeName = `${committee.code} (${committee.name})`;
  }

  const mergedAnswers: Record<string, string> = { ...(parsed.data.answers ?? {}) };
  if (parsed.data.interests) {
    mergedAnswers.interests = parsed.data.interests;
  }

  const interviewDate = settings?.interviewDate ?? null;
  const interviewTime = settings?.interviewTime ?? null;
  const interviewVenue =
    settings?.interviewVenue ??
    "Block 4, First Floor, Innovation Centre, CHRIST Pune Lavasa";
  const cycleLabel = settings?.cycleLabel ?? "Membership Intake";
  const instructions = settings?.instructions ?? null;

  let created: typeof memberRegistrations.$inferSelect | null = null;
  let referenceCode = generateReferenceCode();

  for (let attempt = 0; attempt < 5; attempt += 1) {
    referenceCode = generateReferenceCode();
    try {
      const [inserted] = await db
        .insert(memberRegistrations)
        .values({
          referenceCode,
          fullName: parsed.data.fullName,
          email: normalizedEmail,
          registerNumber: normalizedRegNo,
          program: parsed.data.program,
          yearOfStudy: parsed.data.yearOfStudy,
          preferredCommitteeId,
          answers: mergedAnswers,
          status: "pending",
          interviewDate,
          interviewTime,
          interviewVenue,
          confirmationEmailStatus: "queued",
        })
        .returning();
      created = inserted;
      break;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (attempt === 4 || !/unique|duplicate/i.test(msg)) {
        throw err;
      }
    }
  }

  if (!created) {
    return NextResponse.json(
      { error: "Unable to allocate a reference code right now. Please try again." },
      { status: 500 }
    );
  }

  await recordAttempt(rateKey, true);

  const mailRes = await sendRegistrationConfirmationEmail({
    to: normalizedEmail,
    fullName: parsed.data.fullName,
    registerNumber: normalizedRegNo,
    program: parsed.data.program,
    yearOfStudy: parsed.data.yearOfStudy,
    preferredCommitteeName: committeeName,
    referenceCode,
    cycleLabel,
    interviewDate,
    interviewTime,
    interviewVenue,
    instructions,
    submittedAt: created.createdAt,
  });

  if (mailRes.status !== "queued") {
    await db
      .update(memberRegistrations)
      .set({
        confirmationEmailStatus: mailRes.status,
        confirmationEmailError: mailRes.status === "failed" ? mailRes.message : null,
        confirmationEmailSentAt: mailRes.status === "sent" ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(memberRegistrations.id, created.id));
  }

  return NextResponse.json(
    {
      ok: true,
      id: created.id,
      referenceCode,
      cycleLabel,
      interviewDate,
      interviewTime,
      interviewVenue,
      confirmationEmailStatus: mailRes.status,
      message:
        mailRes.status === "sent"
          ? `Registration submitted. A confirmation email with your physical interview details has been sent to ${normalizedEmail} from ai.lavasa@christuniversity.in.`
          : `Registration submitted (${referenceCode}). Confirmation email is queued for delivery from ai.lavasa@christuniversity.in.`,
    },
    { status: 201 }
  );
}
