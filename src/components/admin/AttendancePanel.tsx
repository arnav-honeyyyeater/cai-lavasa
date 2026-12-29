"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarBlank,
  CaretLeft,
  CaretRight,
  Check,
  DownloadSimple,
  MagnifyingGlass,
  Plus,
  UserPlus,
} from "@phosphor-icons/react";
import {
  buildMonthGrid,
  formatDisplayDate,
  formatMonthLabel,
  getMonthKey,
  getTodayIstDate,
  shiftIsoDate,
  shiftMonthKey,
} from "@/lib/date-utils";
import { adminFetch, ConfirmDeleteButton, type FlashFn } from "./admin-client";

type AttendanceStatus = "present" | "late" | "absent" | "excused";

interface DaySessionInfo {
  id: string;
  title: string;
  sessionDate: string;
  category: string;
  notes: string | null;
  isDaily?: boolean;
}

interface AttendanceRecordRow {
  id: string;
  sessionId?: string;
  teamMemberId: string | null;
  memberName: string;
  registerNumber: string;
  department: string;
  status: AttendanceStatus;
  remarks: string | null;
}

interface RosterMember {
  id: string;
  fullName: string;
  roleTitle: string;
  department: string;
  committeeId: string | null;
  committeeCode: string | null;
  committeeName: string | null;
}

interface CalendarMark {
  date: string;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  excusedCount: number;
  totalCount: number;
  hasTask: boolean;
  dayTask: string | null;
}

interface MemberRollupRow {
  memberName: string;
  registerNumber: string;
  department: string;
  totalSessions: number;
  presentSessions: number;
  absentSessions: number;
  excusedSessions: number;
}

interface DisplayRow {
  key: string;
  recordId: string | null;
  teamMemberId: string | null;
  memberName: string;
  registerNumber: string;
  department: string;
  committeeCode: string | null;
  status: AttendanceStatus | null;
  remarks: string;
  isWalkIn: boolean;
  sessionLabel?: string | null;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const STATUS_OPTIONS: AttendanceStatus[] = ["present", "late", "absent", "excused"];

export function AttendancePanel({
  flash,
  onDataChange,
}: {
  flash: FlashFn;
  onDataChange: () => void;
}) {
  const [todayIst, setTodayIst] = useState<string>(() => getTodayIstDate());
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayIstDate());
  const [loadedDate, setLoadedDate] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState<string>(() =>
    getMonthKey(getTodayIstDate())
  );
  const [calendarOpen, setCalendarOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [bulkSaving, setBulkSaving] = useState(false);

  const [category, setCategory] = useState("Daily");
  const [dayTask, setDayTask] = useState("");
  const [daySessions, setDaySessions] = useState<DaySessionInfo[]>([]);
  const [records, setRecords] = useState<AttendanceRecordRow[]>([]);
  const [roster, setRoster] = useState<RosterMember[]>([]);
  const [calendarMarks, setCalendarMarks] = useState<CalendarMark[]>([]);
  const [rollup, setRollup] = useState<MemberRollupRow[]>([]);

  const selectedDateRef = useRef(selectedDate);
  const calendarMonthRef = useRef(calendarMonth);
  useEffect(() => {
    selectedDateRef.current = selectedDate;
    calendarMonthRef.current = calendarMonth;
  }, [selectedDate, calendarMonth]);

  const [remarkDrafts, setRemarkDrafts] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [committeeFilter, setCommitteeFilter] = useState("all");
  const [rollupSearch, setRollupSearch] = useState("");

  const [showWalkIn, setShowWalkIn] = useState(false);
  const [walkInName, setWalkInName] = useState("");
  const [walkInReg, setWalkInReg] = useState("");
  const [walkInDept, setWalkInDept] = useState("");
  const [walkInStatus, setWalkInStatus] = useState<AttendanceStatus>("present");
  const [walkInRemark, setWalkInRemark] = useState("");

  const lastAutoTodayRef = useRef(todayIst);

  const applyDayPayload = useCallback(
    (
      data: {
        date?: string;
        month?: string;
        todayIst?: string;
        daySession?: DaySessionInfo | null;
        daySessions?: DaySessionInfo[];
        records?: AttendanceRecordRow[];
        roster?: RosterMember[];
        calendarMarks?: CalendarMark[];
        memberRollup?: MemberRollupRow[];
      },
      options?: { fullLoad?: boolean; clearRemarkKey?: string }
    ) => {
      if (data.todayIst) setTodayIst(data.todayIst);
      if (data.memberRollup) setRollup(data.memberRollup);
      if (
        data.calendarMarks &&
        (!data.month || data.month === calendarMonthRef.current)
      ) {
        setCalendarMarks(data.calendarMarks);
      }

      // Guard against stale async responses overwriting a newly selected date
      if (data.date && data.date !== selectedDateRef.current) {
        return;
      }

      if (options?.fullLoad) {
        if (data.date) setLoadedDate(data.date);
        setCategory(data.daySession?.category || "Daily");
        setDayTask(data.daySession?.notes ?? "");
        setRemarkDrafts({});
      } else if (options?.clearRemarkKey) {
        const keyToClear = options.clearRemarkKey;
        setRemarkDrafts((prev) => {
          if (!(keyToClear in prev)) return prev;
          const next = { ...prev };
          delete next[keyToClear];
          return next;
        });
      }
      if (data.daySessions) setDaySessions(data.daySessions);
      setRecords(data.records ?? []);
      if (data.roster) setRoster(data.roster);
    },
    []
  );

  const fetchDay = useCallback(
    async (dateStr: string, monthStr: string) => {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await adminFetch(
          `/api/admin/attendance/day?date=${encodeURIComponent(dateStr)}&month=${encodeURIComponent(monthStr)}`
        );
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          setLoadError(errData.error || "Failed to load daily attendance.");
          return;
        }
        const data = await res.json();
        applyDayPayload(data, { fullLoad: true });
      } catch {
        setLoadError("Network error while loading attendance.");
      } finally {
        setLoading(false);
      }
    },
    [applyDayPayload]
  );

  useEffect(() => {
    let active = true;
    adminFetch(
      `/api/admin/attendance/day?date=${encodeURIComponent(selectedDate)}&month=${encodeURIComponent(calendarMonth)}`
    )
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          setLoadError(errData.error || "Failed to load daily attendance.");
          return;
        }
        const data = await res.json();
        setLoadError(null);
        applyDayPayload(data, { fullLoad: true });
      })
      .catch(() => {
        if (active) setLoadError("Network error while loading attendance.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDate, calendarMonth, applyDayPayload]);

  // Automatically shift to the new IST day if the tab stays open across midnight
  useEffect(() => {
    const checkRollover = () => {
      const freshToday = getTodayIstDate();
      if (freshToday !== lastAutoTodayRef.current) {
        const wasOnPrevToday = selectedDate === lastAutoTodayRef.current;
        lastAutoTodayRef.current = freshToday;
        setTodayIst(freshToday);
        if (wasOnPrevToday) {
          setSelectedDate(freshToday);
          setCalendarMonth(getMonthKey(freshToday));
          flash("ok", `Calendar shifted automatically to ${formatDisplayDate(freshToday)}.`);
        }
      }
    };
    const interval = window.setInterval(checkRollover, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") checkRollover();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [selectedDate, flash]);

  const selectDate = (nextDate: string) => {
    const nextMonth = getMonthKey(nextDate);
    selectedDateRef.current = nextDate;
    calendarMonthRef.current = nextMonth;
    setSelectedDate(nextDate);
    setCalendarMonth(nextMonth);
  };

  const marksByDate = useMemo(() => {
    const map = new Map<string, CalendarMark>();
    for (const m of calendarMarks) map.set(m.date, m);
    return map;
  }, [calendarMarks]);

  const displayRows = useMemo<DisplayRow[]>(() => {
    const matchedRecordIds = new Set<string>();
    const rows: DisplayRow[] = [];
    const primarySessionId = daySessions[0]?.id ?? null;
    const sessionTitleById = new Map(daySessions.map((s) => [s.id, s.title]));

    const getExtraSessionLabel = (rec?: AttendanceRecordRow) => {
      if (!rec?.sessionId || daySessions.length <= 1 || rec.sessionId === primarySessionId) {
        return null;
      }
      return sessionTitleById.get(rec.sessionId) ?? "Extra session";
    };

    for (const m of roster) {
      const match = records.find(
        (r) =>
          r.teamMemberId === m.id ||
          r.memberName.toLowerCase() === m.fullName.toLowerCase()
      );
      if (match) matchedRecordIds.add(match.id);
      const dept = m.committeeName || m.department || "CAI Lavasa";
      rows.push({
        key: `member:${m.id}`,
        recordId: match?.id ?? null,
        teamMemberId: m.id,
        memberName: m.fullName,
        registerNumber: match?.registerNumber ?? "",
        department: match?.department || dept,
        committeeCode: m.committeeCode,
        status: match?.status ?? null,
        remarks: match?.remarks ?? "",
        isWalkIn: false,
        sessionLabel: getExtraSessionLabel(match),
      });
    }

    for (const r of records) {
      if (matchedRecordIds.has(r.id)) continue;
      rows.push({
        key: `rec:${r.id}`,
        recordId: r.id,
        teamMemberId: r.teamMemberId,
        memberName: r.memberName,
        registerNumber: r.registerNumber,
        department: r.department || "Walk-in",
        committeeCode: null,
        status: r.status,
        remarks: r.remarks ?? "",
        isWalkIn: true,
        sessionLabel: getExtraSessionLabel(r),
      });
    }

    return rows;
  }, [daySessions, roster, records]);

  const committeeCodes = useMemo(() => {
    const set = new Set<string>();
    for (const m of roster) {
      if (m.committeeCode) set.add(m.committeeCode);
    }
    return Array.from(set).sort();
  }, [roster]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return displayRows.filter((row) => {
      if (committeeFilter === "unassigned" && row.committeeCode) return false;
      if (
        committeeFilter !== "all" &&
        committeeFilter !== "unassigned" &&
        row.committeeCode !== committeeFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        row.memberName.toLowerCase().includes(q) ||
        row.registerNumber.toLowerCase().includes(q) ||
        row.department.toLowerCase().includes(q)
      );
    });
  }, [displayRows, search, committeeFilter]);

  const counts = useMemo(() => {
    let present = 0;
    let late = 0;
    let absent = 0;
    let excused = 0;
    let unmarked = 0;
    for (const r of displayRows) {
      if (r.status === "present") present += 1;
      else if (r.status === "late") late += 1;
      else if (r.status === "absent") absent += 1;
      else if (r.status === "excused") excused += 1;
      else unmarked += 1;
    }
    return { present, late, absent, excused, unmarked };
  }, [displayRows]);

  const filteredRollup = useMemo(() => {
    const q = rollupSearch.trim().toLowerCase();
    if (!q) return rollup;
    return rollup.filter(
      (r) =>
        r.memberName.toLowerCase().includes(q) ||
        r.registerNumber.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q)
    );
  }, [rollup, rollupSearch]);

  const flashSaved = (key: string) => {
    setSavedKey(key);
    window.setTimeout(() => {
      setSavedKey((prev) => (prev === key ? null : prev));
    }, 1600);
  };

  async function saveDayTask(e: React.FormEvent) {
    e.preventDefault();
    const requestDate = selectedDate;
    setSavingKey("day-task");
    try {
      const res = await adminFetch("/api/admin/attendance/day", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: requestDate,
          category,
          dayTask: dayTask.trim() || null,
          records: [],
        }),
      });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Could not save day note.");
      applyDayPayload(data);
      if (requestDate === selectedDateRef.current) flashSaved("day-task");
      onDataChange();
    } finally {
      setSavingKey(null);
    }
  }

  async function saveMemberStatus(
    row: DisplayRow,
    nextStatus: AttendanceStatus,
    overrideRemark?: string
  ) {
    const requestDate = selectedDate;
    const remarkToSave =
      overrideRemark !== undefined
        ? overrideRemark
        : remarkDrafts[row.key] !== undefined
          ? remarkDrafts[row.key]
          : row.remarks;

    setSavingKey(row.key);
    try {
      const res = await adminFetch("/api/admin/attendance/day", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: requestDate,
          category,
          records: [
            {
              id: row.recordId,
              teamMemberId: row.teamMemberId,
              memberName: row.memberName,
              registerNumber: row.registerNumber,
              department: row.department,
              status: nextStatus,
              remarks: remarkToSave.trim() || null,
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Could not save attendance.");
      applyDayPayload(data, { clearRemarkKey: row.key });
      if (requestDate === selectedDateRef.current) flashSaved(row.key);
      onDataChange();
    } finally {
      setSavingKey(null);
    }
  }

  async function saveRemarkOnly(row: DisplayRow) {
    const draft = remarkDrafts[row.key];
    if (draft === undefined || draft === row.remarks) return;
    if (!row.status) return;
    await saveMemberStatus(row, row.status, draft);
  }

  async function markAllUnmarkedPresent() {
    const targets = filteredRows.filter((r) => r.status === null);
    if (targets.length === 0) {
      return flash("ok", "Everyone in this view is already marked.");
    }
    const requestDate = selectedDate;
    setBulkSaving(true);
    try {
      const res = await adminFetch("/api/admin/attendance/day", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: requestDate,
          category,
          records: targets.map((r) => ({
            id: r.recordId,
            teamMemberId: r.teamMemberId,
            memberName: r.memberName,
            registerNumber: r.registerNumber,
            department: r.department,
            status: "present" as const,
            remarks: (remarkDrafts[r.key] ?? r.remarks).trim() || null,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Could not save bulk attendance.");
      applyDayPayload(data);
      onDataChange();
      flash("ok", `Marked ${targets.length} member(s) present.`);
    } finally {
      setBulkSaving(false);
    }
  }

  async function addWalkIn(e: React.FormEvent) {
    e.preventDefault();
    if (walkInName.trim().length < 2) return;
    const requestDate = selectedDate;
    setSavingKey("walkin");
    try {
      const res = await adminFetch("/api/admin/attendance/day", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: requestDate,
          category,
          records: [
            {
              memberName: walkInName.trim(),
              registerNumber: walkInReg.trim(),
              department: walkInDept.trim() || "CAI Lavasa",
              status: walkInStatus,
              remarks: walkInRemark.trim() || null,
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Could not add member.");
      setWalkInName("");
      setWalkInReg("");
      setWalkInDept("");
      setWalkInRemark("");
      setShowWalkIn(false);
      applyDayPayload(data);
      onDataChange();
      flash("ok", "Walk-in member recorded.");
    } finally {
      setSavingKey(null);
    }
  }

  async function deleteRecord(recordId: string) {
    const requestDate = selectedDate;
    const requestMonth = calendarMonth;
    const res = await adminFetch(
      `/api/admin/attendance/day?recordId=${encodeURIComponent(recordId)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return flash("err", data.error || "Could not remove attendance record.");
    }
    if (requestDate === selectedDateRef.current) {
      await fetchDay(requestDate, requestMonth);
    }
    onDataChange();
    flash("ok", "Attendance record removed.");
  }

  const gridCells = useMemo(() => buildMonthGrid(calendarMonth), [calendarMonth]);
  const isToday = selectedDate === todayIst;
  const isSwitchingDate = loadedDate !== null && loadedDate !== selectedDate;

  return (
    <div className="space-y-6">
      {/* Day Navigator & Calendar Header */}
      <section className="border border-ink-light/12 bg-night-900 p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex w-full items-center gap-1.5 sm:w-auto">
              <button
                type="button"
                aria-label="Previous day"
                onClick={() => selectDate(shiftIsoDate(selectedDate, -1))}
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center border border-ink-light/20 bg-night-800 text-ink-light transition-colors hover:border-gold-500 hover:text-gold-400"
              >
                <CaretLeft size={16} weight="bold" />
              </button>

              <button
                type="button"
                onClick={() => setCalendarOpen((v) => !v)}
                aria-expanded={calendarOpen}
                className="inline-flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 border border-gold-500/50 bg-night-800 px-3 text-left transition-colors hover:border-gold-400 sm:flex-none sm:px-4"
              >
                <CalendarBlank size={15} weight="bold" className="shrink-0 text-gold-400" />
                <span className="truncate text-xs font-semibold text-ink-light sm:text-sm">
                  {formatDisplayDate(selectedDate)}
                </span>
                {isToday && (
                  <span className="shrink-0 rounded-[2px] bg-gold-500 px-1.5 py-0.5 font-mono text-[9px] font-bold text-night-950 uppercase sm:text-[10px]">
                    Today
                  </span>
                )}
              </button>

              <button
                type="button"
                aria-label="Next day"
                onClick={() => selectDate(shiftIsoDate(selectedDate, 1))}
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center border border-ink-light/20 bg-night-800 text-ink-light transition-colors hover:border-gold-500 hover:text-gold-400"
              >
                <CaretRight size={16} weight="bold" />
              </button>
            </div>

            {!isToday && (
              <button
                type="button"
                onClick={() => selectDate(todayIst)}
                className="inline-flex h-10 cursor-pointer items-center border border-ink-light/20 px-3 font-mono text-[11px] font-semibold tracking-[0.1em] text-gold-400 uppercase transition-colors hover:border-gold-500"
              >
                Jump to Today
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/api/admin/attendance/day?date=${encodeURIComponent(selectedDate)}&format=csv`}
              className="inline-flex h-9 items-center gap-1.5 border border-ink-light/20 px-3 font-mono text-[10px] font-semibold tracking-[0.1em] whitespace-nowrap text-ink-light/85 uppercase transition-colors hover:border-gold-500 hover:text-gold-400"
            >
              <DownloadSimple size={13} weight="bold" />
              Day CSV
            </a>
            <a
              href={`/api/admin/attendance/day?month=${encodeURIComponent(calendarMonth)}&scope=month&format=csv`}
              className="inline-flex h-9 items-center gap-1.5 border border-ink-light/20 px-3 font-mono text-[10px] font-semibold tracking-[0.1em] whitespace-nowrap text-ink-light/85 uppercase transition-colors hover:border-gold-500 hover:text-gold-400"
            >
              <DownloadSimple size={13} weight="bold" />
              Month CSV
            </a>
          </div>
        </div>

        {/* Collapsible Monthly Calendar Grid */}
        {calendarOpen && (
          <div className="mt-5 border-t border-ink-light/12 pt-5">
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setCalendarMonth((m) => shiftMonthKey(m, -1))}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-ink-light/20 text-ink-light hover:border-gold-500"
                aria-label="Previous month"
              >
                <CaretLeft size={14} weight="bold" />
              </button>
              <p className="font-mono text-xs font-semibold tracking-[0.14em] text-gold-400 uppercase">
                {formatMonthLabel(calendarMonth)}
              </p>
              <button
                type="button"
                onClick={() => setCalendarMonth((m) => shiftMonthKey(m, 1))}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-ink-light/20 text-ink-light hover:border-gold-500"
                aria-label="Next month"
              >
                <CaretRight size={14} weight="bold" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center font-mono text-[10px] text-ink-light-muted uppercase">
              {WEEKDAYS.map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {gridCells.map((cell) => {
                const mark = marksByDate.get(cell.date);
                const selected = cell.date === selectedDate;
                const cellToday = cell.date === todayIst;
                return (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => {
                      selectDate(cell.date);
                      setCalendarOpen(false);
                    }}
                    className={`flex min-h-14 cursor-pointer flex-col items-center justify-between border p-1.5 text-xs transition-colors ${
                      selected
                        ? "border-gold-500 bg-gold-500/20 text-ink-light"
                        : cellToday
                          ? "border-gold-400/50 bg-night-800 text-gold-400"
                          : cell.inMonth
                            ? "border-ink-light/10 bg-night-950/60 text-ink-light hover:border-ink-light/30"
                            : "border-transparent bg-night-950/20 text-ink-light-muted/40 hover:border-ink-light/15"
                    }`}
                  >
                    <span className="font-mono text-[11px] font-semibold">
                      {cell.day}
                    </span>
                    {mark && mark.totalCount > 0 ? (
                      <span className="font-mono text-[9px] text-ok-light">
                        {mark.presentCount + mark.lateCount}/{mark.totalCount}
                      </span>
                    ) : mark?.hasTask ? (
                      <span className="h-1.5 w-1.5 rounded-full bg-gold-400" />
                    ) : (
                      <span className="h-2.5" />
                    )}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] text-ink-light-muted">
              Calendar auto-shifts daily to IST (Asia/Kolkata). Numbers show Present+Late / Marked for that day.
            </p>
          </div>
        )}

        {/* Optional Day Task / Focus */}
        <form
          onSubmit={saveDayTask}
          className="mt-4 flex flex-col gap-2.5 border-t border-ink-light/12 pt-4 sm:flex-row sm:items-center"
        >
          <select
            aria-label="Day category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-10 shrink-0 border border-ink-light/20 bg-night-800 px-3 text-xs text-ink-light focus:border-gold-500 focus:outline-none sm:w-36"
          >
            <option>Daily</option>
            <option>Meeting</option>
            <option>Workshop</option>
            <option>Outreach</option>
            <option>Lab</option>
          </select>
          <input
            value={dayTask}
            onChange={(e) => setDayTask(e.target.value)}
            placeholder="Optional task, agenda, or note for this day (not required)"
            className="h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light placeholder:text-ink-light-muted/60 focus:border-gold-500 focus:outline-none sm:flex-1"
          />
          <button
            type="submit"
            disabled={savingKey === "day-task"}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 border border-ink-light/25 bg-night-800 px-4 font-mono text-[11px] font-semibold tracking-[0.1em] text-ink-light uppercase transition-colors hover:border-gold-500 hover:text-gold-400 disabled:opacity-50"
          >
            {savedKey === "day-task" ? (
              <>
                <Check size={13} weight="bold" className="text-ok-light" />
                Saved
              </>
            ) : (
              "Save Note"
            )}
          </button>
        </form>

        {daySessions.length > 1 && (
          <div className="mt-3 border border-gold-500/35 bg-gold-500/10 px-3.5 py-2.5 font-mono text-[11px] text-ink-light">
            {daySessions.length} sessions on this date:{" "}
            {daySessions.map((s) => s.title).join(", ")}. All records are shown below and
            included in Day CSV.
          </div>
        )}
      </section>

      {/* Summary Counts */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        <div className="border border-ink-light/12 bg-night-900 px-4 py-3">
          <p className="font-mono text-[10px] text-ok-light uppercase">Present</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink-light">{counts.present}</p>
        </div>
        <div className="border border-ink-light/12 bg-night-900 px-4 py-3">
          <p className="font-mono text-[10px] text-gold-400 uppercase">Late</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink-light">{counts.late}</p>
        </div>
        <div className="border border-ink-light/12 bg-night-900 px-4 py-3">
          <p className="font-mono text-[10px] text-err-light uppercase">Absent</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink-light">{counts.absent}</p>
        </div>
        <div className="border border-ink-light/12 bg-night-900 px-4 py-3">
          <p className="font-mono text-[10px] text-ink-light-muted uppercase">Excused</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink-light">{counts.excused}</p>
        </div>
        <div className="col-span-2 border border-ink-light/12 bg-night-900 px-4 py-3 sm:col-span-1">
          <p className="font-mono text-[10px] text-ink-light-muted uppercase">Unmarked</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink-light">{counts.unmarked}</p>
        </div>
      </div>

      {/* Filters & Bulk Actions */}
      <div className="flex flex-col gap-3 border border-ink-light/12 bg-night-900 p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <MagnifyingGlass
              size={14}
              weight="bold"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-light-muted"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search member or reg. no..."
              className="h-9 w-full border border-ink-light/20 bg-night-800 pr-3 pl-9 text-xs text-ink-light placeholder:text-ink-light-muted/60 focus:border-gold-500 focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter by committee"
            value={committeeFilter}
            onChange={(e) => setCommitteeFilter(e.target.value)}
            className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
          >
            <option value="all">All Committees</option>
            <option value="unassigned">Unassigned</option>
            {committeeCodes.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={bulkSaving || counts.unmarked === 0}
            onClick={markAllUnmarkedPresent}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-gold-500 px-3 font-mono text-[11px] font-semibold tracking-[0.08em] text-night-950 uppercase transition-colors hover:bg-gold-400 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Check size={13} weight="bold" />
            {bulkSaving ? "Marking..." : "Mark Unmarked Present"}
          </button>
          <button
            type="button"
            onClick={() => setShowWalkIn((v) => !v)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-ink-light/25 px-3 font-mono text-[11px] font-semibold tracking-[0.08em] text-ink-light uppercase transition-colors hover:border-gold-500 hover:text-gold-400"
          >
            <UserPlus size={13} weight="bold" />
            Add Walk-in
          </button>
        </div>
      </div>

      {/* Collapsible Walk-in Form */}
      {showWalkIn && (
        <form
          onSubmit={addWalkIn}
          className="grid grid-cols-1 gap-3 border border-gold-500/40 bg-night-900 p-4 sm:grid-cols-12"
        >
          <div className="sm:col-span-4">
            <label className="block font-mono text-[10px] text-ink-light-muted uppercase">
              Member Name *
            </label>
            <input
              required
              value={walkInName}
              onChange={(e) => setWalkInName(e.target.value)}
              placeholder="Full name"
              className="mt-1 h-9 w-full border border-ink-light/20 bg-night-800 px-3 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-mono text-[10px] text-ink-light-muted uppercase">
              Reg. No (opt)
            </label>
            <input
              value={walkInReg}
              onChange={(e) => setWalkInReg(e.target.value)}
              placeholder="251120XX"
              className="mt-1 h-9 w-full border border-ink-light/20 bg-night-800 px-3 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block font-mono text-[10px] text-ink-light-muted uppercase">
              Dept / Team (opt)
            </label>
            <input
              value={walkInDept}
              onChange={(e) => setWalkInDept(e.target.value)}
              placeholder="Guest / Department"
              className="mt-1 h-9 w-full border border-ink-light/20 bg-night-800 px-3 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block font-mono text-[10px] text-ink-light-muted uppercase">
              Status
            </label>
            <select
              value={walkInStatus}
              onChange={(e) => setWalkInStatus(e.target.value as AttendanceStatus)}
              className="mt-1 h-9 w-full border border-ink-light/20 bg-night-800 px-2 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-9">
            <input
              value={walkInRemark}
              onChange={(e) => setWalkInRemark(e.target.value)}
              placeholder="Optional remark or task"
              className="h-9 w-full border border-ink-light/20 bg-night-800 px-3 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={savingKey === "walkin"}
              className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 bg-gold-500 font-mono text-[11px] font-semibold text-night-950 uppercase hover:bg-gold-400"
            >
              <Plus size={13} weight="bold" />
              Save Member
            </button>
          </div>
        </form>
      )}

      {/* Daily Roster Sheet */}
      <section className="border border-ink-light/12 bg-night-900">
        {loadError && (
          <div className="border-b border-err-light/30 bg-err-light/10 px-5 py-3 text-xs text-err-light">
            {loadError}
          </div>
        )}

        {loading || isSwitchingDate ? (
          <div className="p-8 text-center text-xs text-ink-light-muted">
            Loading attendance for {formatDisplayDate(selectedDate)}...
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink-light-muted">
            No matching members found for this filter.
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ink-light/10 font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
                  <tr>
                    <th className="px-4 py-3">Member</th>
                    <th className="px-3 py-3">Group</th>
                    <th className="px-3 py-3">Status (1-Click Save)</th>
                    <th className="px-3 py-3">Remark / Task (optional)</th>
                    <th className="px-3 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-light/10">
                  {filteredRows.map((row) => {
                    const remarkVal =
                      remarkDrafts[row.key] !== undefined
                        ? remarkDrafts[row.key]
                        : row.remarks;
                    return (
                      <tr key={row.key} className="hover:bg-night-800/35">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-ink-light">
                              {row.memberName}
                            </span>
                            {row.isWalkIn && (
                              <span className="border border-ink-light/20 px-1.5 py-0.5 font-mono text-[9px] text-ink-light-muted uppercase">
                                Walk-in
                              </span>
                            )}
                            {row.sessionLabel && (
                              <span className="border border-gold-500/40 bg-gold-500/10 px-1.5 py-0.5 font-mono text-[9px] text-gold-400">
                                {row.sessionLabel}
                              </span>
                            )}
                            {savedKey === row.key && (
                              <Check size={13} weight="bold" className="text-ok-light" />
                            )}
                          </div>
                          {row.registerNumber && (
                            <p className="font-mono text-[10px] text-ink-light-muted">
                              {row.registerNumber}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-3 font-mono text-[11px] text-ink-light-muted">
                          {row.committeeCode ? (
                            <span className="text-gold-400">{row.committeeCode}</span>
                          ) : (
                            row.department
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-nowrap items-center gap-1">
                            {STATUS_OPTIONS.map((st) => {
                              const active = row.status === st;
                              const activeStyle =
                                st === "present"
                                  ? "border-ok-light bg-ok-light font-bold text-night-950"
                                  : st === "absent"
                                    ? "border-err-light bg-err-light font-bold text-night-950"
                                    : st === "late"
                                      ? "border-gold-500 bg-gold-500 font-bold text-night-950"
                                      : "border-ink-light bg-ink-light font-bold text-night-950";
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  disabled={savingKey === row.key}
                                  onClick={() => saveMemberStatus(row, st)}
                                  className={`cursor-pointer border px-2 py-1 font-mono text-[10px] uppercase transition-colors ${
                                    active
                                      ? activeStyle
                                      : "border-ink-light/15 text-ink-light/65 hover:border-ink-light/40 hover:text-ink-light"
                                  }`}
                                >
                                  {st}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <input
                            value={remarkVal}
                            disabled={!row.status}
                            onChange={(e) =>
                              setRemarkDrafts((prev) => ({
                                ...prev,
                                [row.key]: e.target.value,
                              }))
                            }
                            onBlur={() => void saveRemarkOnly(row)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                void saveRemarkOnly(row);
                              }
                            }}
                            placeholder={
                              row.status ? "Optional remark..." : "Mark status first"
                            }
                            className="h-8 w-full min-w-[140px] border border-ink-light/15 bg-night-800 px-2.5 text-xs text-ink-light placeholder:text-ink-light-muted/50 focus:border-gold-500 focus:outline-none disabled:opacity-40"
                          />
                        </td>
                        <td className="px-3 py-3 text-right">
                          {row.recordId ? (
                            <ConfirmDeleteButton
                              compact
                              label={`Remove ${row.memberName}`}
                              onConfirm={() => deleteRecord(row.recordId!)}
                            />
                          ) : (
                            <span className="font-mono text-[10px] text-ink-light-muted/50">
                              -
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="divide-y divide-ink-light/10 md:hidden">
              {filteredRows.map((row) => {
                const remarkVal =
                  remarkDrafts[row.key] !== undefined
                    ? remarkDrafts[row.key]
                    : row.remarks;
                return (
                  <div key={row.key} className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium text-ink-light">{row.memberName}</p>
                        <p className="font-mono text-[10px] text-ink-light-muted">
                          {row.committeeCode || row.department}
                          {row.registerNumber ? ` · ${row.registerNumber}` : ""}
                          {row.sessionLabel ? ` · ${row.sessionLabel}` : ""}
                        </p>
                      </div>
                      {row.recordId && (
                        <ConfirmDeleteButton
                          compact
                          label={`Remove ${row.memberName}`}
                          onConfirm={() => deleteRecord(row.recordId!)}
                        />
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {STATUS_OPTIONS.map((st) => {
                        const active = row.status === st;
                        const activeStyle =
                          st === "present"
                            ? "border-ok-light bg-ok-light font-bold text-night-950"
                            : st === "absent"
                              ? "border-err-light bg-err-light font-bold text-night-950"
                              : st === "late"
                                ? "border-gold-500 bg-gold-500 font-bold text-night-950"
                                : "border-ink-light bg-ink-light font-bold text-night-950";
                        return (
                          <button
                            key={st}
                            type="button"
                            disabled={savingKey === row.key}
                            onClick={() => saveMemberStatus(row, st)}
                            className={`cursor-pointer border py-1.5 font-mono text-[10px] uppercase ${
                              active
                                ? activeStyle
                                : "border-ink-light/15 text-ink-light/70"
                            }`}
                          >
                            {st}
                          </button>
                        );
                      })}
                    </div>
                    {row.status && (
                      <input
                        value={remarkVal}
                        onChange={(e) =>
                          setRemarkDrafts((prev) => ({
                            ...prev,
                            [row.key]: e.target.value,
                          }))
                        }
                        onBlur={() => void saveRemarkOnly(row)}
                        placeholder="Optional remark / task"
                        className="h-8 w-full border border-ink-light/15 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Overall Member Attendance Rollup */}
      <section className="border border-ink-light/12 bg-night-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-light/12 px-5 py-3.5">
          <h3 className="font-mono text-xs font-semibold tracking-[0.14em] text-gold-400 uppercase">
            Cumulative Attendance Rollup ({filteredRollup.length})
          </h3>
          <input
            value={rollupSearch}
            onChange={(e) => setRollupSearch(e.target.value)}
            placeholder="Filter rollup..."
            className="h-8 w-48 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink-light/10 font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
              <tr>
                <th className="px-5 py-3">Member</th>
                <th className="px-4 py-3">Reg. No</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Attended</th>
                <th className="px-4 py-3">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-light/10">
              {filteredRollup.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-6 text-center text-xs text-ink-light-muted"
                  >
                    No cumulative attendance records yet.
                  </td>
                </tr>
              ) : (
                filteredRollup.map((r, i) => {
                  const pct =
                    r.totalSessions > 0
                      ? Math.round((r.presentSessions / r.totalSessions) * 100)
                      : 0;
                  const pctTone =
                    pct >= 75
                      ? "text-ok-light"
                      : pct >= 50
                        ? "text-gold-400"
                        : "text-err-light";
                  return (
                    <tr key={`${r.registerNumber}-${r.memberName}-${i}`}>
                      <td className="px-5 py-3 font-medium text-ink-light">
                        {r.memberName}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-ink-light-muted">
                        {r.registerNumber || "-"}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-light-muted">
                        {r.department}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {r.presentSessions} / {r.totalSessions}
                      </td>
                      <td className={`px-4 py-3 font-mono text-xs font-semibold ${pctTone}`}>
                        {pct}%
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
