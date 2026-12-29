import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { committees, memberRegistrations, registrationSettings } from "@/db/schema";
import { csvEscape, requireApiRole } from "@/lib/security";
import { getMailerStatus } from "@/lib/mailer";

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  await ensureInitialized();
  const db = getDb();

  const [rows, settingsRows] = await Promise.all([
    db
      .select({
        id: memberRegistrations.id,
        referenceCode: memberRegistrations.referenceCode,
        fullName: memberRegistrations.fullName,
        email: memberRegistrations.email,
        registerNumber: memberRegistrations.registerNumber,
        program: memberRegistrations.program,
        yearOfStudy: memberRegistrations.yearOfStudy,
        preferredCommitteeId: memberRegistrations.preferredCommitteeId,
        committeeCode: committees.code,
        committeeName: committees.name,
        answers: memberRegistrations.answers,
        status: memberRegistrations.status,
        interviewDate: memberRegistrations.interviewDate,
        interviewTime: memberRegistrations.interviewTime,
        interviewVenue: memberRegistrations.interviewVenue,
        confirmationEmailStatus: memberRegistrations.confirmationEmailStatus,
        confirmationEmailError: memberRegistrations.confirmationEmailError,
        confirmationEmailSentAt: memberRegistrations.confirmationEmailSentAt,
        createdAt: memberRegistrations.createdAt,
      })
      .from(memberRegistrations)
      .leftJoin(committees, eq(memberRegistrations.preferredCommitteeId, committees.id))
      .orderBy(desc(memberRegistrations.createdAt)),
    db
      .select()
      .from(registrationSettings)
      .where(eq(registrationSettings.id, "default"))
      .limit(1),
  ]);

  if (req.nextUrl.searchParams.get("format") === "csv") {
    const header = [
      "Reference",
      "Full Name",
      "Email",
      "Register Number",
      "Programme",
      "Year",
      "Preferred Committee",
      "Interview Date",
      "Interview Time",
      "Interview Venue",
      "Interests / Answers",
      "Status",
      "Email Status",
      "Submitted At",
    ].join(",");

    const lines = rows.map((r) =>
      [
        csvEscape(r.referenceCode),
        csvEscape(r.fullName),
        csvEscape(r.email),
        csvEscape(r.registerNumber),
        csvEscape(r.program),
        csvEscape(r.yearOfStudy),
        csvEscape(r.committeeCode ? `${r.committeeCode} - ${r.committeeName}` : "Open to any"),
        csvEscape(r.interviewDate ?? ""),
        csvEscape(r.interviewTime ?? ""),
        csvEscape(r.interviewVenue ?? ""),
        csvEscape(r.answers?.interests || JSON.stringify(r.answers ?? {})),
        csvEscape(r.status),
        csvEscape(r.confirmationEmailStatus),
        csvEscape(r.createdAt.toISOString()),
      ].join(",")
    );

    return new NextResponse([header, ...lines].join("\r\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="cai-lavasa-registrations.csv"',
      },
    });
  }

  return NextResponse.json({
    registrations: rows,
    settings: settingsRows[0] ?? null,
    mailer: getMailerStatus(),
  });
}
