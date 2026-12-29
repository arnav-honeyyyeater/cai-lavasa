import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { registrationSettings } from "@/db/schema";
import { isValidIsoDate } from "@/lib/date-utils";
import { getMailerStatus } from "@/lib/mailer";
import { getClientIp, requireApiRole, writeAuditLog } from "@/lib/security";

const patchSchema = z.object({
  isOpen: z.boolean(),
  cycleLabel: z.string().trim().min(2).max(80).optional(),
  interviewDate: z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine(
      (val) => val === undefined || val === null || val === "" || isValidIsoDate(val),
      "Physical interview date must be a valid YYYY-MM-DD date."
    ),
  interviewTime: z.string().trim().max(80).nullable().optional(),
  interviewVenue: z.string().trim().min(3).max(200).optional(),
  instructions: z.string().trim().max(600).nullable().optional(),
  closedMessage: z.string().trim().min(10).max(400).optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  await ensureInitialized();
  const db = getDb();
  const [settings] = await db
    .select()
    .from(registrationSettings)
    .where(eq(registrationSettings.id, "default"))
    .limit(1);

  return NextResponse.json({
    settings: settings ?? null,
    mailer: getMailerStatus(),
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid intake settings." },
      { status: 400 }
    );
  }

  await ensureInitialized();
  const db = getDb();
  const [existing] = await db
    .select()
    .from(registrationSettings)
    .where(eq(registrationSettings.id, "default"))
    .limit(1);

  const resolvedInterviewDate =
    parsed.data.interviewDate !== undefined
      ? parsed.data.interviewDate || null
      : existing?.interviewDate ?? null;

  if (parsed.data.isOpen && !resolvedInterviewDate) {
    return NextResponse.json(
      { error: "Select a physical interview date before publishing registrations open." },
      { status: 400 }
    );
  }

  const nextValues = {
    isOpen: parsed.data.isOpen,
    cycleLabel: parsed.data.cycleLabel ?? existing?.cycleLabel ?? "Membership Intake",
    interviewDate: resolvedInterviewDate,
    interviewTime:
      parsed.data.interviewTime !== undefined
        ? parsed.data.interviewTime || null
        : existing?.interviewTime ?? null,
    interviewVenue:
      parsed.data.interviewVenue ??
      existing?.interviewVenue ??
      "Block 4, First Floor, Innovation Centre, CHRIST Pune Lavasa",
    instructions:
      parsed.data.instructions !== undefined
        ? parsed.data.instructions || null
        : existing?.instructions ?? null,
    closedMessage:
      parsed.data.closedMessage ??
      existing?.closedMessage ??
      "Student membership registrations are currently closed. Subscribe to our newsletter for the next intake announcement.",
    publishedAt: parsed.data.isOpen ? new Date() : existing?.publishedAt ?? null,
    updatedBy: auth.user.id,
    updatedAt: new Date(),
  };

  const [updated] = existing
    ? await db
        .update(registrationSettings)
        .set(nextValues)
        .where(eq(registrationSettings.id, "default"))
        .returning()
    : await db
        .insert(registrationSettings)
        .values({ id: "default", ...nextValues })
        .returning();

  await writeAuditLog({
    actor: auth.user,
    action: "registration.settings_update",
    entityType: "registration_settings",
    entityId: "default",
    metadata: {
      isOpen: updated.isOpen,
      interviewDate: updated.interviewDate,
      cycleLabel: updated.cycleLabel,
    },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ settings: updated });
}
