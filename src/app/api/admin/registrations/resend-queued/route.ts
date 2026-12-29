import { NextRequest, NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { committees, memberRegistrations, registrationSettings } from "@/db/schema";
import { getMailerStatus, sendRegistrationConfirmationEmail } from "@/lib/mailer";
import { getClientIp, requireApiRole, writeAuditLog } from "@/lib/security";

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  await ensureInitialized();
  const db = getDb();
  const mailer = getMailerStatus();

  const pending = await db
    .select()
    .from(memberRegistrations)
    .where(inArray(memberRegistrations.confirmationEmailStatus, ["queued", "failed"]));

  if (!mailer.configured) {
    return NextResponse.json({
      status: "queued",
      configured: false,
      total: pending.length,
      sentCount: 0,
      failedCount: 0,
      message: `SMTP_PASS for ${mailer.senderEmail} is not set in .env yet. ${pending.length} email(s) remain queued.`,
    });
  }

  const [[settings], committeeRows] = await Promise.all([
    db
      .select()
      .from(registrationSettings)
      .where(eq(registrationSettings.id, "default"))
      .limit(1),
    db.select({ id: committees.id, code: committees.code, name: committees.name }).from(committees),
  ]);
  const committeeMap = new Map(
    committeeRows.map((c) => [c.id, `${c.code} (${c.name})`])
  );

  let sentCount = 0;
  let failedCount = 0;

  for (let i = 0; i < pending.length; i += 5) {
    const batch = pending.slice(i, i + 5);
    await Promise.all(
      batch.map(async (row) => {
        const res = await sendRegistrationConfirmationEmail({
          to: row.email,
          fullName: row.fullName,
          registerNumber: row.registerNumber,
          program: row.program,
          yearOfStudy: row.yearOfStudy,
          preferredCommitteeName: row.preferredCommitteeId
            ? committeeMap.get(row.preferredCommitteeId) ?? null
            : null,
          referenceCode: row.referenceCode,
          cycleLabel: settings?.cycleLabel ?? "Membership Intake",
          interviewDate: row.interviewDate ?? settings?.interviewDate ?? null,
          interviewTime: row.interviewTime ?? settings?.interviewTime ?? null,
          interviewVenue: row.interviewVenue ?? settings?.interviewVenue ?? null,
          instructions: settings?.instructions ?? null,
          submittedAt: row.createdAt,
        });
        if (res.status === "sent") sentCount += 1;
        else failedCount += 1;

        await db
          .update(memberRegistrations)
          .set({
            confirmationEmailStatus: res.status,
            confirmationEmailError: res.status === "failed" ? res.message : null,
            confirmationEmailSentAt: res.status === "sent" ? new Date() : row.confirmationEmailSentAt,
            updatedAt: new Date(),
          })
          .where(eq(memberRegistrations.id, row.id));
      })
    );
  }

  await writeAuditLog({
    actor: auth.user,
    action: "registration.email_bulk_retry",
    entityType: "member_registration",
    metadata: { total: pending.length, sentCount, failedCount },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({
    status: failedCount === 0 ? "sent" : "partial",
    configured: true,
    total: pending.length,
    sentCount,
    failedCount,
    message: `Processed ${pending.length} email(s): ${sentCount} sent, ${failedCount} failed.`,
  });
}
