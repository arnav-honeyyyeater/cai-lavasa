import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { committees, memberRegistrations } from "@/db/schema";
import { csvEscape, requireApiRole } from "@/lib/security";
import { getMailerStatus } from "@/lib/mailer";

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  await ensureInitialized();
  const db = getDb();

  const rows = await db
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
      confirmationEmailStatus: memberRegistrations.confirmationEmailStatus,
      createdAt: memberRegistrations.createdAt,
    })
    .from(memberRegistrations)
    .leftJoin(committees, eq(memberRegistrations.preferredCommitteeId, committees.id))
    .orderBy(desc(memberRegistrations.createdAt));

  if (req.nextUrl.searchParams.get("format") === "csv") {
    const header = [
      "Reference",
      "Full Name",
      "Email",
      "Register Number",
      "Programme",
      "Year",
      "Preferred Committee",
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
    mailer: getMailerStatus(),
  });
}
