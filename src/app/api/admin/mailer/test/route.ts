import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { registrationSettings } from "@/db/schema";
import {
  getMailerStatus,
  sendRegistrationConfirmationEmail,
  verifySmtpConnection,
} from "@/lib/mailer";
import {
  getClientIp,
  isRateLimited,
  recordAttempt,
  requireApiRole,
  writeAuditLog,
} from "@/lib/security";

const testSchema = z.object({
  to: z.string().trim().email("Enter a valid test recipient email.").max(180),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  const status = getMailerStatus();
  const verification = await verifySmtpConnection();
  return NextResponse.json({
    ...status,
    verified: verification.ok,
    verifyMessage: verification.message,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  const parsed = testSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Enter a valid email address." },
      { status: 400 }
    );
  }

  const rateKey = `mailer-test:${auth.user.id}`;
  if (await isRateLimited(rateKey, 5, 15)) {
    return NextResponse.json(
      { error: "Too many test emails sent. Please wait 15 minutes before retrying." },
      { status: 429 }
    );
  }
  await recordAttempt(rateKey, false);

  await ensureInitialized();
  const db = getDb();
  const [settings] = await db
    .select()
    .from(registrationSettings)
    .where(eq(registrationSettings.id, "default"))
    .limit(1);

  const result = await sendRegistrationConfirmationEmail({
    to: parsed.data.to,
    fullName: `${auth.user.displayName} (Test Preview)`,
    registerNumber: "TEST-0001",
    program: "CAI Admin Verification",
    yearOfStudy: "System Test",
    preferredCommitteeName: "NPU (R&D)",
    referenceCode: `CAI-${new Date().getFullYear()}-TEST`,
    cycleLabel: settings?.cycleLabel ?? "Membership Intake",
    interviewDate: settings?.interviewDate ?? null,
    interviewTime: settings?.interviewTime ?? null,
    interviewVenue: settings?.interviewVenue ?? null,
    instructions: settings?.instructions ?? null,
    submittedAt: new Date(),
  });

  await writeAuditLog({
    actor: auth.user,
    action: "mailer.test_send",
    entityType: "mailer",
    metadata: { to: parsed.data.to, status: result.status },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({
    ...result,
    configured: getMailerStatus().configured,
  });
}
