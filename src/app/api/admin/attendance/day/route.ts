import { NextRequest, NextResponse } from "next/server";
import { and, asc, desc, eq, gte, inArray, lte, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import {
  attendanceRecords,
  attendanceSessions,
  committees,
  teamMembers,
} from "@/db/schema";
import {
  formatShortDate,
  getMonthBounds,
  getMonthKey,
  getTodayIstDate,
  isValidIsoDate,
  isValidMonthKey,
} from "@/lib/date-utils";
import {
  csvEscape,
  getClientIp,
  isValidUuid,
  requireApiRole,
  writeAuditLog,
} from "@/lib/security";

const dayRecordSchema = z.object({
  id: z.string().uuid().optional().nullable(),
  teamMemberId: z.string().uuid().optional().nullable(),
  memberName: z.string().trim().min(2, "Member name must be at least 2 characters.").max(120),
  registerNumber: z.string().trim().max(40).default(""),
  department: z.string().trim().max(100).default(""),
  status: z.enum(["present", "absent", "late", "excused"]),
  remarks: z.string().trim().max(300).optional().nullable(),
});

const daySaveSchema = z.object({
  date: z.string().refine(isValidIsoDate, "Use a valid YYYY-MM-DD date."),
  category: z.string().trim().min(2).max(40).optional(),
  dayTask: z.string().trim().max(500).optional().nullable(),
  records: z.array(dayRecordSchema).max(300).default([]),
});

async function loadMonthCalendarMarks(monthKey: string) {
  const db = getDb();
  const { start, end } = getMonthBounds(monthKey);

  const rows = await db
    .select({
      date: attendanceSessions.sessionDate,
      isDaily: attendanceSessions.isDaily,
      notes: attendanceSessions.notes,
      totalCount: sql<number>`count(${attendanceRecords.id})::int`,
      presentCount: sql<number>`count(*) filter (where ${attendanceRecords.status} = 'present')::int`,
      lateCount: sql<number>`count(*) filter (where ${attendanceRecords.status} = 'late')::int`,
      absentCount: sql<number>`count(*) filter (where ${attendanceRecords.status} = 'absent')::int`,
      excusedCount: sql<number>`count(*) filter (where ${attendanceRecords.status} = 'excused')::int`,
    })
    .from(attendanceSessions)
    .leftJoin(attendanceRecords, eq(attendanceSessions.id, attendanceRecords.sessionId))
    .where(
      and(
        gte(attendanceSessions.sessionDate, start),
        lte(attendanceSessions.sessionDate, end)
      )
    )
    .groupBy(attendanceSessions.id);

  const byDate = new Map<
    string,
    {
      date: string;
      presentCount: number;
      lateCount: number;
      absentCount: number;
      excusedCount: number;
      totalCount: number;
      hasTask: boolean;
      dayTask: string | null;
    }
  >();

  for (const r of rows) {
    const existing = byDate.get(r.date) ?? {
      date: r.date,
      presentCount: 0,
      lateCount: 0,
      absentCount: 0,
      excusedCount: 0,
      totalCount: 0,
      hasTask: false,
      dayTask: null,
    };
    existing.presentCount += r.presentCount;
    existing.lateCount += r.lateCount;
    existing.absentCount += r.absentCount;
    existing.excusedCount += r.excusedCount;
    existing.totalCount += r.totalCount;
    if (r.notes && r.notes.trim().length > 0) {
      existing.hasTask = true;
      if (r.isDaily || !existing.dayTask) existing.dayTask = r.notes;
    }
    byDate.set(r.date, existing);
  }

  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}

async function loadMemberRollup() {
  const db = getDb();
  const raw = await db
    .select({
      memberName: attendanceRecords.memberName,
      registerNumber: attendanceRecords.registerNumber,
      department: attendanceRecords.department,
      status: attendanceRecords.status,
      markedAt: attendanceRecords.markedAt,
    })
    .from(attendanceRecords)
    .orderBy(asc(attendanceRecords.markedAt));

  // Group by normalized register number + name so changing a member's department doesn't split their rollup row
  const grouped = new Map<
    string,
    {
      memberName: string;
      registerNumber: string;
      department: string;
      totalSessions: number;
      presentSessions: number;
      absentSessions: number;
      excusedSessions: number;
    }
  >();

  for (const r of raw) {
    const key = `${r.registerNumber.trim().toUpperCase()}::${r.memberName.trim().toLowerCase()}`;
    const existing = grouped.get(key) ?? {
      memberName: r.memberName.trim(),
      registerNumber: r.registerNumber.trim().toUpperCase(),
      department: r.department.trim() || "CAI Lavasa",
      totalSessions: 0,
      presentSessions: 0,
      absentSessions: 0,
      excusedSessions: 0,
    };
    if (r.department.trim() && r.department.trim() !== "Unassigned") {
      existing.department = r.department.trim();
    }
    existing.totalSessions += 1;
    if (r.status === "present" || r.status === "late") existing.presentSessions += 1;
    else if (r.status === "absent") existing.absentSessions += 1;
    else if (r.status === "excused") existing.excusedSessions += 1;
    grouped.set(key, existing);
  }

  return Array.from(grouped.values()).sort((a, b) =>
    a.memberName.localeCompare(b.memberName)
  );
}

async function loadDayState(date: string) {
  const db = getDb();
  const daySessions = await db
    .select()
    .from(attendanceSessions)
    .where(eq(attendanceSessions.sessionDate, date))
    .orderBy(desc(attendanceSessions.isDaily), asc(attendanceSessions.createdAt));

  const daySession = daySessions[0] ?? null;
  const sessionIds = daySessions.map((s) => s.id);

  const records =
    sessionIds.length > 0
      ? await db
          .select()
          .from(attendanceRecords)
          .where(inArray(attendanceRecords.sessionId, sessionIds))
          .orderBy(asc(attendanceRecords.memberName), asc(attendanceRecords.markedAt))
      : [];

  return { daySession, daySessions, records };
}

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  await ensureInitialized();
  const db = getDb();
  const todayIst = getTodayIstDate();
  const dateParam = req.nextUrl.searchParams.get("date") || todayIst;
  if (!isValidIsoDate(dateParam)) {
    return NextResponse.json({ error: "Invalid date. Use YYYY-MM-DD." }, { status: 400 });
  }

  const monthParam = req.nextUrl.searchParams.get("month") || getMonthKey(dateParam);
  if (!isValidMonthKey(monthParam)) {
    return NextResponse.json({ error: "Invalid month. Use YYYY-MM." }, { status: 400 });
  }

  const format = req.nextUrl.searchParams.get("format");
  const scope = req.nextUrl.searchParams.get("scope") || "day";

  if (format === "csv") {
    if (scope === "month") {
      const { start, end } = getMonthBounds(monthParam);
      const rows = await db
        .select({
          sessionDate: attendanceSessions.sessionDate,
          sessionTitle: attendanceSessions.title,
          category: attendanceSessions.category,
          dayTask: attendanceSessions.notes,
          memberName: attendanceRecords.memberName,
          registerNumber: attendanceRecords.registerNumber,
          department: attendanceRecords.department,
          status: attendanceRecords.status,
          remarks: attendanceRecords.remarks,
        })
        .from(attendanceSessions)
        .innerJoin(attendanceRecords, eq(attendanceSessions.id, attendanceRecords.sessionId))
        .where(
          and(
            gte(attendanceSessions.sessionDate, start),
            lte(attendanceSessions.sessionDate, end)
          )
        )
        .orderBy(asc(attendanceSessions.sessionDate), asc(attendanceRecords.memberName));

      const header = "date,category,day_task,member_name,register_number,department,status,remarks";
      const lines = rows.map((r) =>
        [
          csvEscape(r.sessionDate),
          csvEscape(r.category),
          csvEscape(r.dayTask ?? ""),
          csvEscape(r.memberName),
          csvEscape(r.registerNumber),
          csvEscape(r.department),
          csvEscape(r.status),
          csvEscape(r.remarks ?? ""),
        ].join(",")
      );
      return new NextResponse([header, ...lines].join("\r\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="cai-attendance-${monthParam}.csv"`,
        },
      });
    }

    const { daySession, daySessions, records } = await loadDayState(dateParam);
    const sessionById = new Map(daySessions.map((s) => [s.id, s]));
    const header = "date,category,day_task,member_name,register_number,department,status,remarks";
    const lines = records.map((r) => {
      const recSession = sessionById.get(r.sessionId) ?? daySession;
      return [
        csvEscape(dateParam),
        csvEscape(recSession?.category ?? "Daily"),
        csvEscape(recSession?.notes ?? ""),
        csvEscape(r.memberName),
        csvEscape(r.registerNumber),
        csvEscape(r.department),
        csvEscape(r.status),
        csvEscape(r.remarks ?? ""),
      ].join(",");
    });
    return new NextResponse([header, ...lines].join("\r\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="cai-attendance-${dateParam}.csv"`,
      },
    });
  }

  const [{ daySession, daySessions, records }, rosterRows, calendarMarks, memberRollup] =
    await Promise.all([
    loadDayState(dateParam),
    db
      .select({
        id: teamMembers.id,
        fullName: teamMembers.fullName,
        roleTitle: teamMembers.roleTitle,
        department: teamMembers.department,
        committeeId: teamMembers.committeeId,
        committeeCode: committees.code,
        committeeName: committees.name,
      })
      .from(teamMembers)
      .leftJoin(committees, eq(teamMembers.committeeId, committees.id))
      .where(and(eq(teamMembers.published, true), ne(teamMembers.department, "Faculty")))
      .orderBy(asc(teamMembers.sortOrder), asc(teamMembers.fullName)),
    loadMonthCalendarMarks(monthParam),
    loadMemberRollup(),
  ]);

  return NextResponse.json({
    date: dateParam,
    month: monthParam,
    todayIst,
    daySession,
    daySessions,
    records,
    roster: rosterRows,
    calendarMarks,
    memberRollup,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  const parsed = daySaveSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid attendance payload." },
      { status: 400 }
    );
  }

  await ensureInitialized();
  const db = getDb();
  const { date, category, dayTask, records: incoming } = parsed.data;

  // Prefer canonical daily session; otherwise reuse a legacy session on the same date if present
  const existingSessionsOnDate = await db
    .select()
    .from(attendanceSessions)
    .where(eq(attendanceSessions.sessionDate, date))
    .orderBy(desc(attendanceSessions.isDaily), asc(attendanceSessions.createdAt));

  let session = existingSessionsOnDate.find((s) => s.isDaily) ?? null;

  if (!session) {
    const existingOnDate = existingSessionsOnDate[0] ?? null;

    if (existingOnDate) {
      try {
        const [promoted] = await db
          .update(attendanceSessions)
          .set({
            isDaily: true,
            ...(category !== undefined ? { category } : {}),
            ...(dayTask !== undefined ? { notes: dayTask || null } : {}),
          })
          .where(eq(attendanceSessions.id, existingOnDate.id))
          .returning();
        session = promoted;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (!/unique|duplicate|23505/i.test(msg)) throw err;
        const [winner] = await db
          .select()
          .from(attendanceSessions)
          .where(and(eq(attendanceSessions.sessionDate, date), eq(attendanceSessions.isDaily, true)))
          .limit(1);
        if (!winner) throw err;
        session = winner;
      }
    } else if (incoming.length === 0 && !(dayTask && dayTask.trim())) {
      // Avoid creating empty ghost attendance sessions when saving a blank note with no marks
      const monthKey = getMonthKey(date);
      const [calendarMarks, memberRollup] = await Promise.all([
        loadMonthCalendarMarks(monthKey),
        loadMemberRollup(),
      ]);
      return NextResponse.json({
        date,
        month: monthKey,
        todayIst: getTodayIstDate(),
        daySession: null,
        daySessions: [],
        records: [],
        calendarMarks,
        memberRollup,
      });
    } else {
      const [created] = await db
        .insert(attendanceSessions)
        .values({
          title: `Daily Attendance · ${formatShortDate(date)}`,
          sessionDate: date,
          category: category || "Daily",
          notes: dayTask ? dayTask : null,
          isDaily: true,
          createdBy: auth.user.id,
        })
        .onConflictDoNothing()
        .returning();

      if (created) {
        session = created;
      } else {
        const [winner] = await db
          .select()
          .from(attendanceSessions)
          .where(and(eq(attendanceSessions.sessionDate, date), eq(attendanceSessions.isDaily, true)))
          .limit(1);
        if (!winner) {
          return NextResponse.json(
            { error: "Could not create or load the daily attendance session." },
            { status: 500 }
          );
        }
        if (dayTask !== undefined || category !== undefined) {
          const [updatedWinner] = await db
            .update(attendanceSessions)
            .set({
              ...(category !== undefined ? { category } : {}),
              ...(dayTask !== undefined ? { notes: dayTask || null } : {}),
            })
            .where(eq(attendanceSessions.id, winner.id))
            .returning();
          session = updatedWinner ?? winner;
        } else {
          session = winner;
        }
      }
    }
  } else if (dayTask !== undefined || category !== undefined) {
    const [updatedSession] = await db
      .update(attendanceSessions)
      .set({
        ...(category !== undefined ? { category } : {}),
        ...(dayTask !== undefined ? { notes: dayTask || null } : {}),
      })
      .where(eq(attendanceSessions.id, session.id))
      .returning();
    session = updatedSession;
  }

  const dateSessionIds = Array.from(
    new Set([session.id, ...existingSessionsOnDate.map((s) => s.id)])
  );

  for (const r of incoming) {
    const cleanReg = r.registerNumber.trim().toUpperCase();
    const cleanRemarks = r.remarks === undefined ? undefined : r.remarks?.trim() || null;

    let updatedExisting = false;
    if (r.id) {
      const [existingById] = await db
        .select({ id: attendanceRecords.id })
        .from(attendanceRecords)
        .where(
          and(
            eq(attendanceRecords.id, r.id),
            inArray(attendanceRecords.sessionId, dateSessionIds)
          )
        )
        .limit(1);
      if (existingById) {
        await db
          .update(attendanceRecords)
          .set({
            memberName: r.memberName,
            registerNumber: cleanReg,
            department: r.department || "CAI Lavasa",
            teamMemberId: r.teamMemberId ?? null,
            status: r.status,
            ...(cleanRemarks !== undefined ? { remarks: cleanRemarks } : {}),
            markedBy: auth.user.id,
            markedAt: new Date(),
          })
          .where(eq(attendanceRecords.id, existingById.id));
        updatedExisting = true;
      }
    }

    if (!updatedExisting && r.teamMemberId) {
      const [existingByMember] = await db
        .select({ id: attendanceRecords.id })
        .from(attendanceRecords)
        .where(
          and(
            eq(attendanceRecords.sessionId, session.id),
            eq(attendanceRecords.teamMemberId, r.teamMemberId)
          )
        )
        .limit(1);
      if (existingByMember) {
        await db
          .update(attendanceRecords)
          .set({
            memberName: r.memberName,
            registerNumber: cleanReg,
            department: r.department || "CAI Lavasa",
            status: r.status,
            ...(cleanRemarks !== undefined ? { remarks: cleanRemarks } : {}),
            markedBy: auth.user.id,
            markedAt: new Date(),
          })
          .where(eq(attendanceRecords.id, existingByMember.id));
        updatedExisting = true;
      }
    }

    if (!updatedExisting) {
      await db
        .insert(attendanceRecords)
        .values({
          sessionId: session.id,
          teamMemberId: r.teamMemberId ?? null,
          memberName: r.memberName,
          registerNumber: cleanReg,
          department: r.department || "CAI Lavasa",
          status: r.status,
          remarks: cleanRemarks ?? null,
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
            teamMemberId: r.teamMemberId ?? null,
            department: r.department || "CAI Lavasa",
            status: r.status,
            ...(cleanRemarks !== undefined ? { remarks: cleanRemarks } : {}),
            markedBy: auth.user.id,
            markedAt: new Date(),
          },
        });
    }
  }

  await writeAuditLog({
    actor: auth.user,
    action: "attendance.day_save",
    entityType: "attendance_session",
    entityId: session.id,
    metadata: { date, recordCount: incoming.length, hasTask: Boolean(session.notes) },
    ipAddress: getClientIp(req),
  });

  const monthKey = getMonthKey(date);
  const [state, calendarMarks, memberRollup] = await Promise.all([
    loadDayState(date),
    loadMonthCalendarMarks(monthKey),
    loadMemberRollup(),
  ]);

  return NextResponse.json({
    date,
    month: monthKey,
    todayIst: getTodayIstDate(),
    daySession: state.daySession,
    daySessions: state.daySessions,
    records: state.records,
    calendarMarks,
    memberRollup,
  });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  const recordId = req.nextUrl.searchParams.get("recordId");
  if (!isValidUuid(recordId)) {
    return NextResponse.json({ error: "Invalid attendance record ID." }, { status: 400 });
  }

  const db = getDb();
  const [deleted] = await db
    .delete(attendanceRecords)
    .where(eq(attendanceRecords.id, recordId))
    .returning({ id: attendanceRecords.id, memberName: attendanceRecords.memberName });

  if (!deleted) {
    return NextResponse.json({ error: "Attendance record not found." }, { status: 404 });
  }

  await writeAuditLog({
    actor: auth.user,
    action: "attendance.record_delete",
    entityType: "attendance_record",
    entityId: deleted.id,
    metadata: { memberName: deleted.memberName },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
