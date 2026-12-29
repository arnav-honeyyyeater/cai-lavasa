import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { registrationSettings } from "@/db/schema";
import { isValidIsoDate } from "@/lib/date-utils";
import { renderRegistrationConfirmationEmail } from "@/lib/mailer";
import { requireApiRole } from "@/lib/security";

const previewSchema = z.object({
  cycleLabel: z.string().trim().max(80).optional().nullable(),
  interviewDate: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine(
      (val) => !val || isValidIsoDate(val),
      "Interview date must be YYYY-MM-DD."
    ),
  interviewTime: z.string().trim().max(80).optional().nullable(),
  interviewVenue: z.string().trim().max(200).optional().nullable(),
  instructions: z.string().trim().max(600).optional().nullable(),
  fullName: z.string().trim().max(120).optional(),
  registerNumber: z.string().trim().max(40).optional(),
  program: z.string().trim().max(120).optional(),
  yearOfStudy: z.string().trim().max(60).optional(),
  committeeName: z.string().trim().max(120).optional().nullable(),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  const parsed = previewSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid preview payload." },
      { status: 400 }
    );
  }

  await ensureInitialized();
  const db = getDb();
  const [settings] = await db
    .select()
    .from(registrationSettings)
    .where(eq(registrationSettings.id, "default"))
    .limit(1);

  const rendered = renderRegistrationConfirmationEmail({
    fullName: parsed.data.fullName || "Aarav Deshmukh (Sample)",
    registerNumber: parsed.data.registerNumber || "25112042",
    program: parsed.data.program || "B.Tech CSE (AI & ML)",
    yearOfStudy: parsed.data.yearOfStudy || "2nd Year Undergraduate",
    preferredCommitteeName:
      parsed.data.committeeName === undefined
        ? "NPU (R&D)"
        : parsed.data.committeeName,
    referenceCode: `CAI-${new Date().getFullYear()}-A4F9`,
    cycleLabel:
      parsed.data.cycleLabel !== undefined
        ? parsed.data.cycleLabel
        : settings?.cycleLabel ?? "Membership Intake",
    interviewDate:
      parsed.data.interviewDate !== undefined
        ? parsed.data.interviewDate || null
        : settings?.interviewDate ?? null,
    interviewTime:
      parsed.data.interviewTime !== undefined
        ? parsed.data.interviewTime || null
        : settings?.interviewTime ?? null,
    interviewVenue:
      parsed.data.interviewVenue !== undefined
        ? parsed.data.interviewVenue || null
        : settings?.interviewVenue ?? null,
    instructions:
      parsed.data.instructions !== undefined
        ? parsed.data.instructions || null
        : settings?.instructions ?? null,
    submittedAt: new Date(),
  });

  return NextResponse.json(rendered);
}
