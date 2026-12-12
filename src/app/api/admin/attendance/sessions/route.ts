import { NextRequest, NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { attendanceRecords, attendanceSessions } from "@/db/schema";
import { getClientIp, requireApiRole, writeAuditLog } from "@/lib/security";

const createSessionSchema = z.object({
  title: z.string().trim().min(3).max(160),
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format."),
  category: z.string().trim().min(2).max(40).default("Meeting"),
  notes: z.string().trim().max(500).optional().nullable(),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  await ensureInitialized();
  const db = getDb();
  const sessions = await db
    .select({
      id: attendanceSessions.id,
      title: attendanceSessions.title,
      sessionDate: attendanceSessions.sessionDate,
      category: attendanceSessions.category,
      notes: attendanceSessions.notes,
      createdAt: attendanceSessions.createdAt,
      totalCount: sql<number>`count(${attendanceRecords.id})::int`,
      presentCount: sql<number>`count(*) filter (where ${attendanceRecords.status} in ('present', 'late'))::int`,
    })
    .from(attendanceSessions)
    .leftJoin(attendanceRecords, eq(attendanceSessions.id, attendanceRecords.sessionId))
    .groupBy(attendanceSessions.id)
    .orderBy(desc(attendanceSessions.sessionDate), desc(attendanceSessions.createdAt));

  // Member-level rollup across ALL sessions ("attendance of all")
  const memberRollup = await db
    .select({
      memberName: attendanceRecords.memberName,
      registerNumber: attendanceRecords.registerNumber,
      department: attendanceRecords.department,
      totalSessions: sql<number>`count(*)::int`,
      presentSessions: sql<number>`count(*) filter (where ${attendanceRecords.status} in ('present', 'late'))::int`,
    })
    .from(attendanceRecords)
    .groupBy(
      attendanceRecords.memberName,
      attendanceRecords.registerNumber,
      attendanceRecords.department
    );

  return NextResponse.json({ sessions, memberRollup });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  const parsed = createSessionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid session data." },
      { status: 400 }
    );
  }

  const db = getDb();
  const [created] = await db
    .insert(attendanceSessions)
    .values({
      title: parsed.data.title,
      sessionDate: parsed.data.sessionDate,
      category: parsed.data.category,
      notes: parsed.data.notes ?? null,
      createdBy: auth.user.id,
    })
    .returning();

  await writeAuditLog({
    actor: auth.user,
    action: "attendance.session_create",
    entityType: "attendance_session",
    entityId: created.id,
    metadata: { title: created.title, sessionDate: created.sessionDate },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ session: created }, { status: 201 });
}
