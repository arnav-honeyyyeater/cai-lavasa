import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { committees, memberRegistrations } from "@/db/schema";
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
  const ip = getClientIp(req);
  const rateKey = `register:${ip}`;
  if (await isRateLimited(rateKey, 8, 15)) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again in 15 minutes." },
      { status: 429 }
    );
  }

  await recordAttempt(rateKey, false);
  const db = getDb();
  const normalizedEmail = parsed.data.email.toLowerCase();

  const existing = await db
    .select({
      id: memberRegistrations.id,
      referenceCode: memberRegistrations.referenceCode,
      status: memberRegistrations.status,
    })
    .from(memberRegistrations)
    .where(
      and(
        eq(sql`lower(${memberRegistrations.email})`, normalizedEmail),
        inArray(memberRegistrations.status, ["pending", "approved", "waitlisted"])
      )
    )
    .limit(1);

  if (existing.length > 0) {
    return NextResponse.json(
      {
        error: `An application for ${normalizedEmail} is already on file (Reference: ${existing[0].referenceCode}).`,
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
      return NextResponse.json({ error: "Selected committee does not exist." }, { status: 400 });
    }
    committeeName = `${committee.code} (${committee.name})`;
  }

  const mergedAnswers: Record<string, string> = { ...(parsed.data.answers ?? {}) };
  if (parsed.data.interests) {
    mergedAnswers.interests = parsed.data.interests;
  }

  const referenceCode = generateReferenceCode();
  const [created] = await db
    .insert(memberRegistrations)
    .values({
      referenceCode,
      fullName: parsed.data.fullName,
      email: normalizedEmail,
      registerNumber: parsed.data.registerNumber,
      program: parsed.data.program,
      yearOfStudy: parsed.data.yearOfStudy,
      preferredCommitteeId,
      answers: mergedAnswers,
      status: "pending",
      confirmationEmailStatus: "queued",
    })
    .returning();

  const mailRes = await sendRegistrationConfirmationEmail({
    to: normalizedEmail,
    fullName: parsed.data.fullName,
    registerNumber: parsed.data.registerNumber,
    program: parsed.data.program,
    preferredCommitteeName: committeeName,
    referenceCode,
  });

  if (mailRes.status !== "queued") {
    await db
      .update(memberRegistrations)
      .set({ confirmationEmailStatus: mailRes.status, updatedAt: new Date() })
      .where(eq(memberRegistrations.id, created.id));
  }

  return NextResponse.json(
    {
      ok: true,
      id: created.id,
      referenceCode,
      confirmationEmailStatus: mailRes.status,
      message:
        mailRes.status === "sent"
          ? `Registration submitted. A confirmation email has been sent to ${normalizedEmail} from ai.lavasa@christuniversity.in.`
          : `Registration submitted (${referenceCode}). Confirmation email is queued for delivery from ai.lavasa@christuniversity.in.`,
    },
    { status: 201 }
  );
}
