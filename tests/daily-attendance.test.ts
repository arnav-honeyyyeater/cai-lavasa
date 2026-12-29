import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, resetDbForTests } from "@/db";
import { runSeed } from "@/db/seed";
import { adminUsers, attendanceRecords, attendanceSessions } from "@/db/schema";
import { createSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import {
  buildMonthGrid,
  formatDisplayDate,
  getMonthKey,
  getTodayIstDate,
  isValidIsoDate,
  shiftIsoDate,
  shiftMonthKey,
} from "@/lib/date-utils";
import {
  DELETE as deleteAttendanceRecord,
  GET as getDayAttendance,
  POST as saveDayAttendance,
} from "@/app/api/admin/attendance/day/route";

function makeReq(url: string, init: { method?: string; body?: unknown; token?: string }) {
  const headers = new Headers({
    host: "localhost:3000",
    origin: "http://localhost:3000",
  });
  if (init.body) headers.set("content-type", "application/json");
  if (init.token) headers.set("cookie", `${SESSION_COOKIE_NAME}=${init.token}`);

  return new NextRequest(url, {
    method: init.method ?? "GET",
    headers,
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
}

describe("IST date utilities for auto-shifting attendance calendar", () => {
  it("computes IST today accurately across UTC midnight boundary", () => {
    // 2026-12-29T20:00:00Z is 2026-12-30T01:30:00+05:30 in IST
    const utcEvening = new Date("2026-12-29T20:00:00Z");
    expect(getTodayIstDate(utcEvening)).toBe("2026-12-30");
  });

  it("validates dates, shifts days/months across boundaries, and builds month grid", () => {
    expect(isValidIsoDate("2026-12-29")).toBe(true);
    expect(isValidIsoDate("2026-02-30")).toBe(false);
    expect(shiftIsoDate("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftIsoDate("2027-01-01", -1)).toBe("2026-12-31");
    expect(getMonthKey("2026-12-29")).toBe("2026-12");
    expect(shiftMonthKey("2026-12", 1)).toBe("2027-01");
    expect(shiftMonthKey("2027-01", -1)).toBe("2026-12");
    expect(formatDisplayDate("2027-01-10")).toContain("2027");

    const grid = buildMonthGrid("2026-12");
    expect([35, 42]).toContain(grid.length);
    expect(grid.some((c) => c.date === "2026-12-29" && c.inMonth)).toBe(true);
  });
});

describe("Daily attendance API (/api/admin/attendance/day)", () => {
  const tokens: Record<string, string> = {};

  beforeAll(async () => {
    process.env.DATABASE_URL = "pglite://memory";
    await resetDbForTests();
    await runSeed();

    const db = getDb();
    for (const uname of ["root", "documentation", "newsletter"]) {
      const [u] = await db
        .select()
        .from(adminUsers)
        .where(eq(adminUsers.username, uname))
        .limit(1);
      const sess = await createSession({ userId: u.id, ipAddress: "127.0.0.1" });
      tokens[uname] = sess.token;
    }
  });

  afterAll(async () => {
    await resetDbForTests();
  });

  it("enforces RBAC and rejects invalid dates", async () => {
    const unauth = await getDayAttendance(
      makeReq("http://localhost:3000/api/admin/attendance/day", {})
    );
    expect(unauth.status).toBe(401);

    const newsDenied = await getDayAttendance(
      makeReq("http://localhost:3000/api/admin/attendance/day", {
        token: tokens.newsletter,
      })
    );
    expect(newsDenied.status).toBe(403);

    const badDate = await getDayAttendance(
      makeReq("http://localhost:3000/api/admin/attendance/day?date=2026-02-31", {
        token: tokens.documentation,
      })
    );
    expect(badDate.status).toBe(400);
  });

  it("auto-creates a daily sheet with optional remarks/tasks, avoids duplicates on update, exports CSV, and deletes cleanly", async () => {
    const initial = await getDayAttendance(
      makeReq("http://localhost:3000/api/admin/attendance/day?date=2026-12-29", {
        token: tokens.documentation,
      })
    );
    expect(initial.status).toBe(200);
    const initBody = await initial.json();
    expect(initBody.roster.length).toBeGreaterThanOrEqual(10);
    expect(initBody.daySession).toBeNull();

    const firstMember = initBody.roster[0];
    const baselineSessions =
      initBody.memberRollup.find(
        (r: { memberName: string }) => r.memberName === firstMember.fullName
      )?.totalSessions ?? 0;

    // Mark without any dayTask or remark (both optional)
    const markRes = await saveDayAttendance(
      makeReq("http://localhost:3000/api/admin/attendance/day", {
        method: "POST",
        token: tokens.documentation,
        body: {
          date: "2026-12-29",
          records: [
            {
              teamMemberId: firstMember.id,
              memberName: firstMember.fullName,
              registerNumber: "",
              department: firstMember.department,
              status: "present",
            },
          ],
        },
      })
    );
    expect(markRes.status).toBe(200);
    const markBody = await markRes.json();
    expect(markBody.daySession.isDaily).toBe(true);
    expect(markBody.records.length).toBe(1);
    const savedRecId = markBody.records[0].id;

    // Marking the same member on another day under a different department label merges into 1 rollup row
    const otherDayRes = await saveDayAttendance(
      makeReq("http://localhost:3000/api/admin/attendance/day", {
        method: "POST",
        token: tokens.documentation,
        body: {
          date: "2026-12-28",
          records: [
            {
              memberName: firstMember.fullName,
              registerNumber: "",
              department: "CAI Lavasa",
              status: "present",
            },
          ],
        },
      })
    );
    expect(otherDayRes.status).toBe(200);
    const otherDayBody = await otherDayRes.json();
    const matchingRollup = otherDayBody.memberRollup.filter(
      (r: { memberName: string }) => r.memberName === firstMember.fullName
    );
    expect(matchingRollup.length).toBe(1);
    expect(matchingRollup[0].totalSessions).toBe(baselineSessions + 2);
    await deleteAttendanceRecord(
      makeReq(
        `http://localhost:3000/api/admin/attendance/day?recordId=${otherDayBody.records[0].id}`,
        { method: "DELETE", token: tokens.documentation }
      )
    );

    // Update same member with optional remark & status without duplicating
    const updateRes = await saveDayAttendance(
      makeReq("http://localhost:3000/api/admin/attendance/day", {
        method: "POST",
        token: tokens.documentation,
        body: {
          date: "2026-12-29",
          dayTask: "Slide prep & outreach review",
          records: [
            {
              id: savedRecId,
              teamMemberId: firstMember.id,
              memberName: firstMember.fullName,
              registerNumber: "=24112001",
              department: firstMember.department,
              status: "late",
              remarks: "Arrived after lab",
            },
          ],
        },
      })
    );
    expect(updateRes.status).toBe(200);
    const updateBody = await updateRes.json();
    expect(updateBody.records.length).toBe(1);
    expect(updateBody.records[0].status).toBe("late");
    expect(updateBody.records[0].remarks).toBe("Arrived after lab");
    expect(updateBody.daySession.notes).toBe("Slide prep & outreach review");

    // Month CSV export escapes formula-injection characters
    const monthCsv = await getDayAttendance(
      makeReq(
        "http://localhost:3000/api/admin/attendance/day?month=2026-12&scope=month&format=csv",
        { token: tokens.root }
      )
    );
    expect(monthCsv.status).toBe(200);
    const csvText = await monthCsv.text();
    expect(csvText).toContain("'=24112001");
    expect(csvText).toContain("Slide prep & outreach review");

    // Invalid UUID delete returns 400
    const badDel = await deleteAttendanceRecord(
      makeReq("http://localhost:3000/api/admin/attendance/day?recordId=not-a-uuid", {
        method: "DELETE",
        token: tokens.documentation,
      })
    );
    expect(badDel.status).toBe(400);

    // Valid delete removes the record
    const delRes = await deleteAttendanceRecord(
      makeReq(`http://localhost:3000/api/admin/attendance/day?recordId=${savedRecId}`, {
        method: "DELETE",
        token: tokens.documentation,
      })
    );
    expect(delRes.status).toBe(200);

    const afterDel = await getDayAttendance(
      makeReq("http://localhost:3000/api/admin/attendance/day?date=2026-12-29", {
        token: tokens.documentation,
      })
    );
    expect((await afterDel.json()).records.length).toBe(0);
  });

  it("handles concurrent first marks for the same date without unique errors", async () => {
    const db = getDb();
    const targetDate = "2027-02-14";
    const initial = await (
      await getDayAttendance(
        makeReq(`http://localhost:3000/api/admin/attendance/day?date=${targetDate}`, {
          token: tokens.root,
        })
      )
    ).json();
    const [m1, m2] = initial.roster;

    const [r1, r2] = await Promise.all([
      saveDayAttendance(
        makeReq("http://localhost:3000/api/admin/attendance/day", {
          method: "POST",
          token: tokens.root,
          body: {
            date: targetDate,
            records: [
              {
                teamMemberId: m1.id,
                memberName: m1.fullName,
                registerNumber: "",
                department: m1.department,
                status: "present",
              },
            ],
          },
        })
      ),
      saveDayAttendance(
        makeReq("http://localhost:3000/api/admin/attendance/day", {
          method: "POST",
          token: tokens.documentation,
          body: {
            date: targetDate,
            records: [
              {
                teamMemberId: m2.id,
                memberName: m2.fullName,
                registerNumber: "",
                department: m2.department,
                status: "late",
              },
            ],
          },
        })
      ),
    ]);

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);

    const sessions = await db
      .select()
      .from(attendanceSessions)
      .where(eq(attendanceSessions.sessionDate, targetDate));
    expect(sessions).toHaveLength(1);

    const recs = await db
      .select()
      .from(attendanceRecords)
      .where(eq(attendanceRecords.sessionId, sessions[0].id));
    expect(recs).toHaveLength(2);

    await db.delete(attendanceSessions).where(eq(attendanceSessions.sessionDate, targetDate));
  });

  it("loads and exports records from all sessions sharing the same date", async () => {
    const db = getDb();
    const multiDate = "2026-11-12";
    const [s1] = await db
      .insert(attendanceSessions)
      .values({
        title: "Morning Briefing",
        sessionDate: multiDate,
        category: "Meeting",
        isDaily: false,
      })
      .returning();
    const [s2] = await db
      .insert(attendanceSessions)
      .values({
        title: "Evening Lab",
        sessionDate: multiDate,
        category: "Lab",
        isDaily: false,
      })
      .returning();

    await db.insert(attendanceRecords).values([
      {
        sessionId: s1.id,
        memberName: "Morning Attendee",
        registerNumber: "24001",
        department: "CAI Lavasa",
        status: "present",
      },
      {
        sessionId: s2.id,
        memberName: "Evening Attendee",
        registerNumber: "24002",
        department: "CAI Lavasa",
        status: "late",
      },
    ]);

    const res = await getDayAttendance(
      makeReq(`http://localhost:3000/api/admin/attendance/day?date=${multiDate}`, {
        token: tokens.root,
      })
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.daySessions).toHaveLength(2);
    expect(body.records).toHaveLength(2);

    const csvRes = await getDayAttendance(
      makeReq(`http://localhost:3000/api/admin/attendance/day?date=${multiDate}&format=csv`, {
        token: tokens.root,
      })
    );
    const csv = await csvRes.text();
    expect(csv).toContain("Morning Attendee");
    expect(csv).toContain("Evening Attendee");
    expect(csv).toContain("Meeting");
    expect(csv).toContain("Lab");

    await db.delete(attendanceSessions).where(eq(attendanceSessions.sessionDate, multiDate));
  });
});
