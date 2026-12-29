import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { attendanceRecords, attendanceSessions } from "@/db/schema";
import { csvEscape, getClientIp, isValidUuid, requireApiRole, writeAuditLog } from "@/lib/security";

const recordItemSchema = z.object({
  memberName: z.string().trim().min(2).max(120),
  registerNumber: z.string().trim().max(40).default(""),
  department: z.string().trim().max(100).default(""),
  status: z.enum(["present", "absent", "late", "excused"]),
  remarks: z.string().trim().max(300).optional().nullable(),
});

const bulkSchema = z.object({
  records: z.array(recordItemSchema).min(1).max(300),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid attendance session ID." }, { status: 400 });
  }
  const db = getDb();

  const [session] = await db
    .select()
    .from(attendanceSessions)
    .where(eq(attendanceSessions.id, id))
    .limit(1);

  if (!session) {
    return NextResponse.json({ error: "Attendance session not found." }, { status: 404 });
  }

  const records = await db
    .select()
    .from(attendanceRecords)
    .where(eq(attendanceRecords.sessionId, id))
    .orderBy(asc(attendanceRecords.memberName));

  if (req.nextUrl.searchParams.get("format") === "csv") {
    const header = "session,date,member_name,register_number,department,status,remarks";
    const lines = records.map((r) =>
      [
        csvEscape(session.title),
        csvEscape(session.sessionDate),
        csvEscape(r.memberName),
        csvEscape(r.registerNumber),
        csvEscape(r.department),
        csvEscape(r.status),
        csvEscape(r.remarks ?? ""),
      ].join(",")
    );
    const slug = session.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
    return new NextResponse([header, ...lines].join("\r\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="attendance-${slug}-${session.sessionDate}.csv"`,
      },
    });
  }

  return NextResponse.json({ session, records });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid attendance session ID." }, { status: 400 });
  }
  const parsed = bulkSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid attendance payload." },
      { status: 400 }
    );
  }

  const db = getDb();
  const [session] = await db
    .select({ id: attendanceSessions.id })
    .from(attendanceSessions)
    .where(eq(attendanceSessions.id, id))
    .limit(1);

  if (!session) {
    return NextResponse.json({ error: "Attendance session not found." }, { status: 404 });
  }

  for (const r of parsed.data.records) {
    await db
      .insert(attendanceRecords)
      .values({
        sessionId: id,
        memberName: r.memberName,
        registerNumber: r.registerNumber,
        department: r.department,
        status: r.status,
        remarks: r.remarks ?? null,
        markedBy: auth.user.id,
        markedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [
          attendanceRecords.sessionId,
          attendanceRecords.registerNumber,
          attendanceRecords.memberName,
        ],
        set: {
          department: r.department,
          status: r.status,
          remarks: r.remarks ?? null,
          markedBy: auth.user.id,
          markedAt: new Date(),
        },
      });
  }

  await writeAuditLog({
    actor: auth.user,
    action: "attendance.records_upsert",
    entityType: "attendance_session",
    entityId: id,
    metadata: { count: parsed.data.records.length },
    ipAddress: getClientIp(req),
  });

  const records = await db
    .select()
    .from(attendanceRecords)
    .where(eq(attendanceRecords.sessionId, id))
    .orderBy(asc(attendanceRecords.memberName));

  return NextResponse.json({ records });
}
