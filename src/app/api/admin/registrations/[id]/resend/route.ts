import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { committees, memberRegistrations, registrationSettings } from "@/db/schema";
import { sendRegistrationConfirmationEmail } from "@/lib/mailer";
import {
  getClientIp,
  isRateLimited,
  isValidUuid,
  recordAttempt,
  requireApiRole,
  writeAuditLog,
} from "@/lib/security";

const bodySchema = z.object({
  useLatestSchedule: z.boolean().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid registration ID." }, { status: 400 });
  }

  const rateKey = `reg-resend:${id}`;
  if (await isRateLimited(rateKey, 5, 15)) {
    return NextResponse.json(
      { error: "Too many resend requests for this applicant. Wait 15 minutes." },
      { status: 429 }
    );
  }
  await recordAttempt(rateKey, false);

  const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
  const useLatestSchedule = parsed.success ? Boolean(parsed.data.useLatestSchedule) : false;

  await ensureInitialized();
  const db = getDb();
  const [existing] = await db
    .select()
    .from(memberRegistrations)
    .where(eq(memberRegistrations.id, id))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Registration not found." }, { status: 404 });
  }

  const [[settings], committeeRow] = await Promise.all([
    db
      .select()
      .from(registrationSettings)
      .where(eq(registrationSettings.id, "default"))
      .limit(1),
    existing.preferredCommitteeId
      ? db
          .select({ code: committees.code, name: committees.name })
          .from(committees)
          .where(eq(committees.id, existing.preferredCommitteeId))
          .limit(1)
      : Promise.resolve([]),
  ]);

  const committeeName = committeeRow[0]
    ? `${committeeRow[0].code} (${committeeRow[0].name})`
    : null;

  const interviewDate = useLatestSchedule
    ? settings?.interviewDate ?? existing.interviewDate
    : existing.interviewDate ?? settings?.interviewDate ?? null;
  const interviewTime = useLatestSchedule
    ? settings?.interviewTime ?? existing.interviewTime
    : existing.interviewTime ?? settings?.interviewTime ?? null;
  const interviewVenue = useLatestSchedule
    ? settings?.interviewVenue ?? existing.interviewVenue
    : existing.interviewVenue ?? settings?.interviewVenue ?? null;

  const mailResult = await sendRegistrationConfirmationEmail({
    to: existing.email,
    fullName: existing.fullName,
    registerNumber: existing.registerNumber,
    program: existing.program,
    yearOfStudy: existing.yearOfStudy,
    preferredCommitteeName: committeeName,
    referenceCode: existing.referenceCode,
    cycleLabel: settings?.cycleLabel ?? "Membership Intake",
    interviewDate,
    interviewTime,
    interviewVenue,
    instructions: settings?.instructions ?? null,
    submittedAt: existing.createdAt,
  });

  const [updated] = await db
    .update(memberRegistrations)
    .set({
      interviewDate,
      interviewTime,
      interviewVenue,
      confirmationEmailStatus: mailResult.status,
      confirmationEmailError: mailResult.status === "failed" ? mailResult.message : null,
      confirmationEmailSentAt:
        mailResult.status === "sent" ? new Date() : existing.confirmationEmailSentAt,
      updatedAt: new Date(),
    })
    .where(eq(memberRegistrations.id, id))
    .returning();

  await writeAuditLog({
    actor: auth.user,
    action: "registration.email_resend",
    entityType: "member_registration",
    entityId: id,
    metadata: { status: mailResult.status, useLatestSchedule },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({
    registration: updated,
    mailResult,
  });
}
