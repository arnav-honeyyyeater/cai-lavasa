"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ClipboardText,
  Newspaper,
  EnvelopeSimple,
  UsersThree,
  Images,
  ShieldCheck,
  SignOut,
  Plus,
  Trash,
  DownloadSimple,
  ArrowSquareOut,
  Key,
  ArrowsClockwise,
  InstagramLogo,
  Check,
  UserPlus,
  PaperPlaneTilt,
} from "@phosphor-icons/react";
import type { SessionUser } from "@/lib/auth";

type TabId =
  | "attendance"
  | "registrations"
  | "news"
  | "newsletter"
  | "team"
  | "photos"
  | "security";

interface AttendanceSessionRow {
  id: string;
  title: string;
  sessionDate: string;
  category: string;
  notes: string | null;
  totalCount: number;
  presentCount: number;
}

interface MemberRollupRow {
  memberName: string;
  registerNumber: string;
  department: string;
  totalSessions: number;
  presentSessions: number;
}

interface AttendanceRecordRow {
  id: string;
  memberName: string;
  registerNumber: string;
  department: string;
  status: "present" | "absent" | "late" | "excused";
  remarks: string | null;
}

interface NewsRow {
  id: string;
  title: string;
  summary: string;
  category: string;
  sourceLabel: string;
  sourceType?: string;
  externalUrl: string | null;
  published: boolean;
}

interface InstagramSyncStatus {
  handle: string;
  provider: string;
  configured: boolean;
  lastSyncedAt: string | null;
  lastStatus: string;
  lastMessage: string;
  syncedCount: number;
}

interface CommitteeRow {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  memberCount: number;
}

interface IssueRow {
  id: string;
  issueLabel: string;
  title: string;
  excerpt: string;
  bodyMarkdown: string;
  published: boolean;
}

interface TeamRow {
  id: string;
  fullName: string;
  roleTitle: string;
  department: string;
  committeeId: string | null;
  bio: string | null;
  isFacultySpotlight: boolean;
  published: boolean;
}

interface PhotoRow {
  id: string;
  objectId: string | null;
  staticPath: string | null;
  caption: string;
  tag: string;
}

interface RegistrationRow {
  id: string;
  referenceCode: string;
  fullName: string;
  email: string;
  registerNumber: string;
  program: string;
  yearOfStudy: string;
  preferredCommitteeId: string | null;
  committeeCode: string | null;
  committeeName: string | null;
  answers: Record<string, string>;
  status: "pending" | "approved" | "waitlisted" | "rejected";
  confirmationEmailStatus: string;
  createdAt: string;
}

interface MailerStatusInfo {
  configured: boolean;
  senderEmail: string;
}

interface AuditRow {
  id: number;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  ipAddress: string | null;
  createdAt: string;
}

export function AdminDashboard({ user }: { user: SessionUser }) {
  const router = useRouter();
  const allowedTabs: { id: TabId; label: string; icon: React.ReactNode }[] = [];

  if (user.role === "root" || user.role === "documentation") {
    allowedTabs.push({
      id: "attendance",
      label: "Attendance",
      icon: <ClipboardText size={16} weight="bold" />,
    });
    allowedTabs.push({
      id: "registrations",
      label: "Registrations",
      icon: <UserPlus size={16} weight="bold" />,
    });
  }
  if (user.role === "root" || user.role === "newsletter") {
    allowedTabs.push({
      id: "news",
      label: "News Feed",
      icon: <Newspaper size={16} weight="bold" />,
    });
    allowedTabs.push({
      id: "newsletter",
      label: "Newsletter",
      icon: <EnvelopeSimple size={16} weight="bold" />,
    });
  }
  if (user.role === "root") {
    allowedTabs.push({
      id: "team",
      label: "Team & Faculty",
      icon: <UsersThree size={16} weight="bold" />,
    });
    allowedTabs.push({
      id: "photos",
      label: "Event Photos",
      icon: <Images size={16} weight="bold" />,
    });
  }
  allowedTabs.push({
    id: "security",
    label: user.role === "root" ? "Audit & Security" : "Account Security",
    icon: <ShieldCheck size={16} weight="bold" />,
  });

  const [activeTab, setActiveTab] = useState<TabId>(allowedTabs[0]?.id ?? "security");
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const flash = useCallback((type: "ok" | "err", text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 4500);
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-[100dvh] bg-night-950 text-ink-light">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b border-ink-light/12 bg-night-950/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-16 max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:flex-nowrap sm:px-8 sm:py-0">
          <div className="flex min-w-0 items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/cai-emblem.svg" alt="CAI" className="h-8 w-8 shrink-0 object-contain" />
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-bold tracking-wide uppercase">
                CAI Admin Console
              </p>
              <p className="truncate font-mono text-[10px] tracking-[0.16em] text-gold-400 uppercase">
                {user.displayName} · ROLE: {user.role}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap border border-ink-light/20 px-3 font-mono text-[11px] tracking-[0.14em] text-ink-light/85 uppercase transition-colors hover:border-gold-500 hover:text-gold-400"
            >
              Public Site
              <ArrowSquareOut size={14} />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap border border-err-light/40 px-3 font-mono text-[11px] tracking-[0.14em] text-err-light uppercase transition-colors hover:bg-err-light/10"
            >
              <SignOut size={14} weight="bold" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-8">
        {user.mustChangePassword && (
          <div className="mb-6 border border-gold-400/50 bg-gold-500/10 px-4 py-3 text-sm text-gold-400">
            Security action required: rotate your initial password inside the Security tab.
          </div>
        )}

        {notice && (
          <div
            role="status"
            className={`mb-6 border px-4 py-3 text-sm ${
              notice.type === "ok"
                ? "border-ok-light/40 bg-ok-light/10 text-ok-light"
                : "border-err-light/40 bg-err-light/10 text-err-light"
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Role-Scoped Tabs */}
        <nav
          aria-label="Admin sections"
          className="mb-8 flex flex-wrap gap-2 border-b border-ink-light/12 pb-4"
        >
          {allowedTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex h-9 cursor-pointer items-center gap-2 whitespace-nowrap border px-3 font-mono text-[11px] font-semibold tracking-[0.11em] uppercase transition-colors ${
                activeTab === tab.id
                  ? "border-gold-500 bg-gold-500 text-night-950"
                  : "border-ink-light/12 bg-night-900 text-ink-light/80 hover:border-ink-light/30"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>

        {activeTab === "attendance" && <AttendancePanel flash={flash} />}
        {activeTab === "registrations" && (
          <RegistrationsPanel isRoot={user.role === "root"} flash={flash} />
        )}
        {activeTab === "news" && <NewsPanel flash={flash} />}
        {activeTab === "newsletter" && <NewsletterPanel flash={flash} />}
        {activeTab === "team" && <TeamPanel flash={flash} />}
        {activeTab === "photos" && <PhotosPanel flash={flash} />}
        {activeTab === "security" && <SecurityPanel isRoot={user.role === "root"} flash={flash} />}
      </div>
    </div>
  );
}

/* ============================================================================
 * 1. ATTENDANCE PANEL (Documentation + Root)
 * ============================================================================ */
function AttendancePanel({ flash }: { flash: (t: "ok" | "err", m: string) => void }) {
  const [sessions, setSessions] = useState<AttendanceSessionRow[]>([]);
  const [rollup, setRollup] = useState<MemberRollupRow[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [records, setRecords] = useState<AttendanceRecordRow[]>([]);
  const [title, setTitle] = useState("");
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState("Meeting");

  const [memberName, setMemberName] = useState("");
  const [registerNumber, setRegisterNumber] = useState("");
  const [department, setDepartment] = useState("B.Tech CSE (AI & ML)");
  const [status, setStatus] = useState<"present" | "absent" | "late" | "excused">("present");
  const [remarks, setRemarks] = useState("");

  const loadSessions = useCallback(async () => {
    const res = await fetch("/api/admin/attendance/sessions");
    if (!res.ok) return;
    const data = await res.json();
    setSessions(data.sessions ?? []);
    setRollup(data.memberRollup ?? []);
    setActiveId((prev) => prev ?? data.sessions?.[0]?.id ?? null);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/attendance/sessions")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setSessions(data.sessions ?? []);
        setRollup(data.memberRollup ?? []);
        setActiveId((prev) => prev ?? data.sessions?.[0]?.id ?? null);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!activeId) return;
    let active = true;
    fetch(`/api/admin/attendance/sessions/${activeId}/records`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setRecords(data.records ?? []);
      });
    return () => {
      active = false;
    };
  }, [activeId]);

  async function createSession(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/attendance/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, sessionDate, category }),
    });
    const data = await res.json();
    if (!res.ok) return flash("err", data.error || "Could not create session.");
    setTitle("");
    flash("ok", "Attendance session created.");
    setActiveId(data.session.id);
    loadSessions();
  }

  async function addRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!activeId) return;
    const res = await fetch(`/api/admin/attendance/sessions/${activeId}/records`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        records: [{ memberName, registerNumber, department, status, remarks }],
      }),
    });
    const data = await res.json();
    if (!res.ok) return flash("err", data.error || "Could not save attendance record.");
    setMemberName("");
    setRegisterNumber("");
    setRemarks("");
    setRecords(data.records ?? []);
    loadSessions();
    flash("ok", "Attendance record saved.");
  }

  async function quickStatus(rec: AttendanceRecordRow, nextStatus: AttendanceRecordRow["status"]) {
    if (!activeId) return;
    const res = await fetch(`/api/admin/attendance/sessions/${activeId}/records`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        records: [
          {
            memberName: rec.memberName,
            registerNumber: rec.registerNumber,
            department: rec.department,
            status: nextStatus,
            remarks: rec.remarks,
          },
        ],
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setRecords(data.records ?? []);
      loadSessions();
    }
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Create + List Sessions */}
        <div className="space-y-6 lg:col-span-4">
          <form onSubmit={createSession} className="space-y-4 border border-ink-light/12 bg-night-900 p-5">
            <h2 className="font-mono text-xs font-semibold tracking-[0.16em] text-gold-400 uppercase">
              New Attendance Session
            </h2>
            <div>
              <label className="block font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
                Session Title
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Weekly Research Lab"
                className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-2.5 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-2.5 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
                >
                  <option>Meeting</option>
                  <option>Workshop</option>
                  <option>Outreach</option>
                  <option>Lab</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 bg-gold-500 font-mono text-xs font-semibold tracking-[0.14em] text-night-950 uppercase transition-colors hover:bg-gold-400"
            >
              <Plus size={14} weight="bold" />
              Create Session
            </button>
          </form>

          <div className="space-y-2">
            {sessions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveId(s.id)}
                className={`w-full cursor-pointer border p-4 text-left transition-colors ${
                  activeId === s.id
                    ? "border-gold-500 bg-night-800"
                    : "border-ink-light/12 bg-night-900 hover:border-ink-light/30"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                  <span>{s.category}</span>
                  <span>{s.sessionDate}</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-ink-light">{s.title}</p>
                <p className="mt-1 font-mono text-[11px] text-ink-light-muted">
                  Present: {s.presentCount} / {s.totalCount}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Active Session Roster & Marking */}
        <div className="space-y-6 lg:col-span-8">
          {activeId ? (
            <>
              <form
                onSubmit={addRecord}
                className="grid grid-cols-1 gap-3 border border-ink-light/12 bg-night-900 p-5 sm:grid-cols-12"
              >
                <div className="sm:col-span-4">
                  <label className="block font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
                    Member Name
                  </label>
                  <input
                    required
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="Full name"
                    className="mt-1 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
                    Reg. No
                  </label>
                  <input
                    value={registerNumber}
                    onChange={(e) => setRegisterNumber(e.target.value)}
                    placeholder="241120XX"
                    className="mt-1 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
                    Department
                  </label>
                  <input
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="mt-1 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as AttendanceRecordRow["status"])}
                    className="mt-1 h-10 w-full border border-ink-light/20 bg-night-800 px-2 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
                  >
                    <option value="present">Present</option>
                    <option value="absent">Absent</option>
                    <option value="late">Late</option>
                    <option value="excused">Excused</option>
                  </select>
                </div>
                <div className="sm:col-span-9">
                  <input
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Optional remarks"
                    className="h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    className="inline-flex h-10 w-full cursor-pointer items-center justify-center bg-gold-500 font-mono text-xs font-semibold tracking-[0.14em] text-night-950 uppercase transition-colors hover:bg-gold-400"
                  >
                    Save Entry
                  </button>
                </div>
              </form>

              <div className="border border-ink-light/12 bg-night-900">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-light/12 px-5 py-3.5">
                  <h3 className="font-mono text-xs font-semibold tracking-[0.16em] text-gold-400 uppercase">
                    Session Attendance Sheet ({records.length})
                  </h3>
                  <a
                    href={`/api/admin/attendance/sessions/${activeId}/records?format=csv`}
                    className="inline-flex items-center gap-1.5 border border-ink-light/20 px-3 py-1.5 font-mono text-[11px] tracking-[0.12em] whitespace-nowrap uppercase transition-colors hover:border-gold-500 hover:text-gold-400"
                  >
                    <DownloadSimple size={14} weight="bold" />
                    Export CSV
                  </a>
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-ink-light/10 font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
                      <tr>
                        <th className="px-5 py-3">Member</th>
                        <th className="px-4 py-3">Reg. No</th>
                        <th className="px-4 py-3">Dept</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ink-light/10">
                      {records.map((rec) => (
                        <tr key={rec.id}>
                          <td className="px-5 py-3 font-medium text-ink-light">{rec.memberName}</td>
                          <td className="px-4 py-3 font-mono text-xs text-ink-light-muted">
                            {rec.registerNumber || "-"}
                          </td>
                          <td className="px-4 py-3 text-xs text-ink-light-muted">{rec.department}</td>
                          <td className="px-4 py-3">
                            <div className="flex flex-nowrap items-center gap-1.5 whitespace-nowrap">
                              {(["present", "late", "absent", "excused"] as const).map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => quickStatus(rec, st)}
                                  className={`cursor-pointer border px-2 py-0.5 font-mono text-[10px] uppercase ${
                                    rec.status === st
                                      ? "border-gold-500 bg-gold-500 font-bold text-night-950"
                                      : "border-ink-light/15 text-ink-light/60 hover:border-ink-light/40"
                                  }`}
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="divide-y divide-ink-light/10 md:hidden">
                  {records.map((rec) => (
                    <div key={rec.id} className="space-y-3 p-4">
                      <div className="min-w-0">
                        <p className="font-medium text-ink-light">{rec.memberName}</p>
                        <p className="mt-0.5 font-mono text-xs text-ink-light-muted">
                          {rec.registerNumber || "-"} · {rec.department}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(["present", "late", "absent", "excused"] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => quickStatus(rec, st)}
                            className={`cursor-pointer border px-2 py-1.5 font-mono text-[10px] uppercase ${
                              rec.status === st
                                ? "border-gold-500 bg-gold-500 font-bold text-night-950"
                                : "border-ink-light/15 text-ink-light/70 hover:border-ink-light/40"
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="border border-ink-light/12 bg-night-900 p-8 text-sm text-ink-light-muted">
              Select or create an attendance session to mark attendance.
            </div>
          )}
        </div>
      </div>

      {/* All-Member Rollup across every session */}
      <div className="border border-ink-light/12 bg-night-900">
        <div className="border-b border-ink-light/12 px-5 py-3.5">
          <h3 className="font-mono text-xs font-semibold tracking-[0.16em] text-gold-400 uppercase">
            Overall Attendance Rollup (All Sessions)
          </h3>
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
              {rollup.map((r, i) => {
                const pct =
                  r.totalSessions > 0
                    ? Math.round((r.presentSessions / r.totalSessions) * 100)
                    : 0;
                return (
                  <tr key={`${r.registerNumber}-${r.memberName}-${i}`}>
                    <td className="px-5 py-3 font-medium text-ink-light">{r.memberName}</td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-light-muted">
                      {r.registerNumber || "-"}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-light-muted">{r.department}</td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {r.presentSessions} / {r.totalSessions}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gold-400">{pct}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. NEWS PANEL (Newsletter + Root) - Feeds Falling-to-Grid News Section
 * ============================================================================ */
function NewsPanel({ flash }: { flash: (t: "ok" | "err", m: string) => void }) {
  const [items, setItems] = useState<NewsRow[]>([]);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [category, setCategory] = useState("Campus");
  const [sourceLabel, setSourceLabel] = useState("CAI Lavasa");
  const [externalUrl, setExternalUrl] = useState("");
  const [igStatus, setIgStatus] = useState<InstagramSyncStatus | null>(null);
  const [syncingIg, setSyncingIg] = useState(false);

  const load = useCallback(async () => {
    const [newsRes, igRes] = await Promise.all([
      fetch("/api/admin/news"),
      fetch("/api/admin/instagram/sync"),
    ]);
    if (newsRes.ok) setItems((await newsRes.json()).items ?? []);
    if (igRes.ok) setIgStatus(await igRes.json());
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/admin/news"), fetch("/api/admin/instagram/sync")]).then(
      async ([newsRes, igRes]) => {
        if (!active) return;
        if (newsRes.ok) setItems((await newsRes.json()).items ?? []);
        if (igRes.ok) setIgStatus(await igRes.json());
      }
    );
    return () => {
      active = false;
    };
  }, []);

  async function syncInstagram() {
    setSyncingIg(true);
    try {
      const res = await fetch("/api/admin/instagram/sync", { method: "POST" });
      const data = await res.json();
      await load();
      if (!res.ok) {
        flash("err", data.error || "Instagram sync failed.");
      } else if (data.status === "ok") {
        flash("ok", data.message);
      } else {
        flash("ok", data.message || "Instagram check complete.");
      }
    } catch {
      flash("err", "Network error while syncing Instagram.");
    } finally {
      setSyncingIg(false);
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/news", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        summary,
        category,
        sourceLabel,
        externalUrl: externalUrl || null,
        published: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) return flash("err", data.error || "Failed to publish news.");
    setTitle("");
    setSummary("");
    setExternalUrl("");
    load();
    flash("ok", "News dispatch published to homepage falling grid.");
  }

  async function togglePublish(row: NewsRow) {
    const res = await fetch(`/api/admin/news/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !row.published }),
    });
    if (res.ok) load();
  }

  async function remove(id: string) {
    const res = await fetch(`/api/admin/news/${id}`, { method: "DELETE" });
    if (res.ok) {
      load();
      flash("ok", "News item removed.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border border-gold-500/35 bg-night-900 p-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <InstagramLogo size={16} weight="bold" className="text-gold-400" />
            <h2 className="font-mono text-xs font-semibold tracking-[0.16em] text-gold-400 uppercase">
              Instagram Auto-Sync ({igStatus?.handle || "@cai.christlavasa"})
            </h2>
            <span className="border border-ink-light/15 px-2 py-0.5 font-mono text-[10px] text-ink-light-muted uppercase">
              {igStatus?.configured ? `Provider: ${igStatus.provider}` : "Archive + Manual"}
            </span>
          </div>
          <p className="text-xs text-ink-light-muted">
            {igStatus?.lastMessage ||
              "Syncs new posts from @cai.christlavasa directly into the News Falling Grid and /news archive."}
          </p>
          {igStatus?.lastSyncedAt && (
            <p className="font-mono text-[10px] text-ink-light/55">
              Last checked: {new Date(igStatus.lastSyncedAt).toLocaleString("en-IN")}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={syncInstagram}
          disabled={syncingIg}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 border border-gold-500 bg-gold-500/15 px-4 font-mono text-xs font-semibold tracking-[0.12em] text-gold-400 uppercase transition-colors hover:bg-gold-500 hover:text-night-950 disabled:opacity-50"
        >
          <ArrowsClockwise size={14} weight="bold" />
          {syncingIg ? "Syncing..." : "Sync Instagram Now"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form onSubmit={create} className="space-y-4 border border-ink-light/12 bg-night-900 p-6 lg:col-span-5">
          <h2 className="font-mono text-xs font-semibold tracking-[0.16em] text-gold-400 uppercase">
            Publish Falling-Grid News Card
          </h2>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
              Headline
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
              Summary
            </label>
            <textarea
              required
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="mt-1.5 w-full border border-ink-light/20 bg-night-800 p-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
                Category
              </label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
                Source Desk
              </label>
              <input
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
              External Link (optional)
            </label>
            <input
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 bg-gold-500 font-mono text-xs font-semibold tracking-[0.14em] text-night-950 uppercase transition-colors hover:bg-gold-400"
          >
            <Plus size={14} weight="bold" />
            Publish News Card
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-4 border border-ink-light/12 bg-night-900 p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] tracking-[0.16em] text-gold-400 uppercase">
                    {item.category} · {item.sourceLabel}
                  </span>
                  {item.sourceType === "instagram" && (
                    <span className="inline-flex items-center gap-1 border border-cobalt-500/40 bg-cobalt-500/15 px-2 py-0.5 font-mono text-[10px] text-ink-light uppercase">
                      <InstagramLogo size={11} weight="bold" />
                      Instagram
                    </span>
                  )}
                </div>
                <h3 className="mt-1 text-base font-semibold text-ink-light">{item.title}</h3>
                <p className="mt-1 text-xs text-ink-light-muted">{item.summary}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => togglePublish(item)}
                  className={`cursor-pointer border px-3 py-1.5 font-mono text-[10px] uppercase ${
                    item.published
                      ? "border-ok-light/50 text-ok-light"
                      : "border-ink-light/20 text-ink-light/60"
                  }`}
                >
                  {item.published ? "Published" : "Draft"}
                </button>
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  aria-label="Delete news item"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-err-light/30 text-err-light hover:bg-err-light/10"
                >
                  <Trash size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. NEWSLETTER PANEL (Newsletter + Root)
 * ============================================================================ */
function NewsletterPanel({ flash }: { flash: (t: "ok" | "err", m: string) => void }) {
  const [issues, setIssues] = useState<IssueRow[]>([]);
  const [subCount, setSubCount] = useState(0);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [issueLabel, setIssueLabel] = useState("Issue 03");
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [bodyMarkdown, setBodyMarkdown] = useState("");

  const load = useCallback(async () => {
    const [iRes, sRes] = await Promise.all([
      fetch("/api/admin/newsletters"),
      fetch("/api/admin/subscribers"),
    ]);
    if (iRes.ok) setIssues((await iRes.json()).issues ?? []);
    if (sRes.ok) setSubCount((await sRes.json()).count ?? 0);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin/newsletters").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/admin/subscribers").then((r) => (r.ok ? r.json() : null)),
    ]).then(([iData, sData]) => {
      if (!active) return;
      if (iData) setIssues(iData.issues ?? []);
      if (sData) setSubCount(sData.count ?? 0);
    });
    return () => {
      active = false;
    };
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/newsletters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        issueLabel,
        title,
        excerpt,
        bodyMarkdown,
        published: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) return flash("err", data.error || "Could not create newsletter issue.");
    setTitle("");
    setExcerpt("");
    setBodyMarkdown("");
    load();
    flash("ok", "Newsletter issue published.");
  }

  async function sendIssue(id: string) {
    setSendingId(id);
    try {
      const res = await fetch(`/api/admin/newsletters/${id}/send`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Could not send newsletter broadcast.");
      flash("ok", data.message || "Newsletter broadcast processed.");
    } catch {
      flash("err", "Network error while sending newsletter.");
    } finally {
      setSendingId(null);
    }
  }

  async function remove(id: string) {
    const res = await fetch(`/api/admin/newsletters/${id}`, { method: "DELETE" });
    if (res.ok) {
      load();
      flash("ok", "Newsletter issue deleted.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-ink-light/12 bg-night-900 p-5">
        <div>
          <p className="font-mono text-[10px] tracking-[0.16em] text-gold-400 uppercase">
            Active Subscribers · Sender: ai.lavasa@christuniversity.in
          </p>
          <p className="mt-1 font-display text-3xl font-bold">{subCount}</p>
        </div>
        <a
          href="/api/admin/subscribers?format=csv"
          className="inline-flex items-center gap-2 border border-ink-light/25 px-4 py-2 font-mono text-xs uppercase transition-colors hover:border-gold-500 hover:text-gold-400"
        >
          <DownloadSimple size={15} weight="bold" />
          Export Subscribers CSV
        </a>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form onSubmit={create} className="space-y-4 border border-ink-light/12 bg-night-900 p-6 lg:col-span-5">
          <h2 className="font-mono text-xs font-semibold tracking-[0.16em] text-gold-400 uppercase">
            Publish Newsletter Issue
          </h2>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
              Issue Label
            </label>
            <input
              required
              value={issueLabel}
              onChange={(e) => setIssueLabel(e.target.value)}
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
              Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
              Excerpt
            </label>
            <textarea
              required
              rows={2}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              className="mt-1.5 w-full border border-ink-light/20 bg-night-800 p-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
              Body Paragraphs
            </label>
            <textarea
              required
              rows={5}
              value={bodyMarkdown}
              onChange={(e) => setBodyMarkdown(e.target.value)}
              className="mt-1.5 w-full border border-ink-light/20 bg-night-800 p-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 bg-gold-500 font-mono text-xs font-semibold tracking-[0.14em] text-night-950 uppercase transition-colors hover:bg-gold-400"
          >
            <Plus size={14} weight="bold" />
            Publish Issue
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          {issues.map((issue) => (
            <div
              key={issue.id}
              className="flex items-start justify-between gap-4 border border-ink-light/12 bg-night-900 p-5"
            >
              <div>
                <span className="font-mono text-[10px] tracking-[0.16em] text-gold-400 uppercase">
                  {issue.issueLabel} · {issue.published ? "Published" : "Draft"}
                </span>
                <h3 className="mt-1 text-base font-semibold text-ink-light">{issue.title}</h3>
                <p className="mt-1 text-xs text-ink-light-muted">{issue.excerpt}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {issue.published && (
                  <button
                    type="button"
                    disabled={sendingId === issue.id}
                    onClick={() => sendIssue(issue.id)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-gold-500/60 bg-gold-500/15 px-3 font-mono text-[10px] font-semibold text-gold-400 uppercase transition-colors hover:bg-gold-500 hover:text-night-950 disabled:opacity-50"
                  >
                    <PaperPlaneTilt size={12} weight="bold" />
                    {sendingId === issue.id ? "Sending..." : "Email Subscribers"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(issue.id)}
                  aria-label="Delete newsletter issue"
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border border-err-light/30 text-err-light hover:bg-err-light/10"
                >
                  <Trash size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. TEAM & FACULTY PANEL (Root Only) - Supports Object Storage Portrait Uploads
 * ============================================================================ */
function TeamPanel({ flash }: { flash: (t: "ok" | "err", m: string) => void }) {
  const [members, setMembers] = useState<TeamRow[]>([]);
  const [committees, setCommittees] = useState<CommitteeRow[]>([]);
  const [drafts, setDrafts] = useState<
    Record<string, { committeeId: string; roleTitle: string; isFacultySpotlight: boolean }>
  >({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [roleTitle, setRoleTitle] = useState("Member");
  const [selectedCommittee, setSelectedCommittee] = useState("unassigned");
  const [bio, setBio] = useState("");
  const [isFacultySpotlight, setIsFacultySpotlight] = useState(false);
  const [colorFile, setColorFile] = useState<File | null>(null);
  const [sketchFile, setSketchFile] = useState<File | null>(null);

  const syncDrafts = useCallback((rows: TeamRow[]) => {
    const map: Record<string, { committeeId: string; roleTitle: string; isFacultySpotlight: boolean }> = {};
    for (const r of rows) {
      map[r.id] = {
        committeeId: r.department === "Faculty" && !r.committeeId ? "faculty" : r.committeeId ?? "unassigned",
        roleTitle: r.roleTitle,
        isFacultySpotlight: r.isFacultySpotlight,
      };
    }
    setDrafts(map);
  }, []);

  const load = useCallback(async () => {
    const [teamRes, commRes] = await Promise.all([
      fetch("/api/admin/team"),
      fetch("/api/admin/committees"),
    ]);
    if (teamRes.ok) {
      const rows = (await teamRes.json()).members ?? [];
      setMembers(rows);
      syncDrafts(rows);
    }
    if (commRes.ok) {
      setCommittees((await commRes.json()).committees ?? []);
    }
  }, [syncDrafts]);

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/admin/team"), fetch("/api/admin/committees")]).then(
      async ([teamRes, commRes]) => {
        if (!active) return;
        if (teamRes.ok) {
          const rows = (await teamRes.json()).members ?? [];
          setMembers(rows);
          syncDrafts(rows);
        }
        if (commRes.ok) {
          setCommittees((await commRes.json()).committees ?? []);
        }
      }
    );
    return () => {
      active = false;
    };
  }, [syncDrafts]);

  async function uploadFile(file: File, folder: string): Promise<string | null> {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("bucket", "public-media");
    fd.append("folder", folder);
    const res = await fetch("/api/admin/media/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      flash("err", data.error || "Upload failed.");
      return null;
    }
    return data.object.id;
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    let colorObjectId: string | null = null;
    let sketchObjectId: string | null = null;
    if (colorFile) {
      colorObjectId = await uploadFile(colorFile, "team");
      if (!colorObjectId) return;
    }
    if (sketchFile) {
      sketchObjectId = await uploadFile(sketchFile, "faculty-sketch");
      if (!sketchObjectId) return;
    }

    const isFaculty = selectedCommittee === "faculty";
    const committeeId =
      selectedCommittee === "unassigned" || isFaculty ? null : selectedCommittee;

    const res = await fetch("/api/admin/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        roleTitle,
        department: isFaculty ? "Faculty" : "Unassigned",
        committeeId,
        bio,
        isFacultySpotlight,
        colorObjectId,
        sketchObjectId,
      }),
    });
    if (!res.ok) return flash("err", "Failed to add team member.");
    setFullName("");
    setRoleTitle("Member");
    setSelectedCommittee("unassigned");
    setBio("");
    setColorFile(null);
    setSketchFile(null);
    load();
    flash("ok", "Team profile saved to PostgreSQL & Object Storage.");
  }

  async function saveAssignment(member: TeamRow) {
    const draft = drafts[member.id];
    if (!draft) return;
    setSavingId(member.id);
    const isFaculty = draft.committeeId === "faculty";
    const committeeId =
      draft.committeeId === "unassigned" || isFaculty ? null : draft.committeeId;
    const payload = {
      committeeId,
      department: isFaculty ? "Faculty" : committeeId ? undefined : "Unassigned",
      roleTitle: draft.roleTitle,
      isFacultySpotlight: draft.isFacultySpotlight,
    };
    const res = await fetch(`/api/admin/team/${member.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSavingId(null);
    if (!res.ok) return flash("err", "Failed to save committee assignment.");
    await load();
    flash("ok", `Updated ${member.fullName}.`);
  }

  async function remove(id: string) {
    const res = await fetch(`/api/admin/team/${id}`, { method: "DELETE" });
    setConfirmDeleteId(null);
    if (res.ok) {
      load();
      flash("ok", "Team member removed.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {committees.map((c) => (
          <div key={c.id} className="border border-ink-light/12 bg-night-900 p-3">
            <p className="font-mono text-[10px] text-gold-400 uppercase">CAI | {c.code}</p>
            <p className="mt-1 truncate text-xs font-semibold text-ink-light">{c.name}</p>
            <p className="mt-1 font-mono text-[11px] text-ink-light-muted">
              {c.memberCount} assigned
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form onSubmit={create} className="space-y-4 border border-ink-light/12 bg-night-900 p-6 lg:col-span-4">
          <h2 className="font-mono text-xs font-semibold tracking-[0.16em] text-gold-400 uppercase">
            Add Member or Faculty
          </h2>
          <input
            required
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          />
          <input
            required
            placeholder="Role Title (e.g. Member, Committee Lead)"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            className="h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          />
          <div>
            <label className="block font-mono text-[10px] tracking-[0.14em] text-ink-light-muted uppercase">
              Committee Assignment
            </label>
            <select
              value={selectedCommittee}
              onChange={(e) => setSelectedCommittee(e.target.value)}
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            >
              <option value="unassigned">Unassigned</option>
              <option value="faculty">Faculty</option>
              {committees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.name} ({c.subtitle})
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={3}
            placeholder="Short biography"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full border border-ink-light/20 bg-night-800 p-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          />
          <label className="flex items-center gap-2 text-xs text-ink-light/85">
            <input
              type="checkbox"
              checked={isFacultySpotlight}
              onChange={(e) => setIsFacultySpotlight(e.target.checked)}
            />
            Feature in Homepage Faculty Spotlight
          </label>
          <div className="space-y-2 text-xs text-ink-light-muted">
            <label className="block">
              Color Portrait (JPEG/PNG/WebP):
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setColorFile(e.target.files?.[0] ?? null)}
                className="mt-1 block w-full text-xs"
              />
            </label>
            <label className="block">
              B&W Sketch Portrait (optional, for Faculty hover):
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setSketchFile(e.target.files?.[0] ?? null)}
                className="mt-1 block w-full text-xs"
              />
            </label>
          </div>
          <button
            type="submit"
            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 bg-gold-500 font-mono text-xs font-semibold tracking-[0.14em] text-night-950 uppercase transition-colors hover:bg-gold-400"
          >
            <Plus size={14} weight="bold" />
            Save Member
          </button>
        </form>

        <div className="space-y-3 lg:col-span-8">
          {members.map((m) => {
            const draft = drafts[m.id] ?? {
              committeeId: m.department === "Faculty" && !m.committeeId ? "faculty" : m.committeeId ?? "unassigned",
              roleTitle: m.roleTitle,
              isFacultySpotlight: m.isFacultySpotlight,
            };
            return (
              <div
                key={m.id}
                className="flex flex-col gap-3 border border-ink-light/12 bg-night-900 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-ink-light">{m.fullName}</p>
                    <span className="font-mono text-[10px] text-gold-400 uppercase">
                      {m.department}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Committee for ${m.fullName}`}
                      value={draft.committeeId}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [m.id]: { ...draft, committeeId: e.target.value },
                        }))
                      }
                      className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
                    >
                      <option value="unassigned">Unassigned</option>
                      <option value="faculty">Faculty</option>
                      {committees.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} - {c.name} ({c.subtitle})
                        </option>
                      ))}
                    </select>
                    <input
                      aria-label={`Role for ${m.fullName}`}
                      value={draft.roleTitle}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [m.id]: { ...draft, roleTitle: e.target.value },
                        }))
                      }
                      className="h-9 w-full border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none sm:w-56 lg:w-64"
                    />
                    <label className="flex items-center gap-1.5 text-[11px] text-ink-light-muted">
                      <input
                        type="checkbox"
                        checked={draft.isFacultySpotlight}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [m.id]: { ...draft, isFacultySpotlight: e.target.checked },
                          }))
                        }
                      />
                      Spotlight
                    </label>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={savingId === m.id}
                    onClick={() => saveAssignment(m)}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-gold-500/60 bg-gold-500/15 px-3 font-mono text-[11px] font-semibold text-gold-400 uppercase transition-colors hover:bg-gold-500 hover:text-night-950 disabled:opacity-50"
                  >
                    <Check size={13} weight="bold" />
                    {savingId === m.id ? "Saving..." : "Save"}
                  </button>
                  {confirmDeleteId === m.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => remove(m.id)}
                        className="inline-flex h-9 cursor-pointer items-center border border-err-light/60 bg-err-light/15 px-2.5 font-mono text-[10px] font-semibold text-err-light uppercase hover:bg-err-light/25"
                      >
                        Confirm?
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="inline-flex h-9 cursor-pointer items-center border border-ink-light/20 px-2.5 font-mono text-[10px] text-ink-light-muted uppercase hover:border-ink-light/40"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(m.id)}
                      aria-label="Remove member"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-err-light/30 text-err-light hover:bg-err-light/10"
                    >
                      <Trash size={15} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. EVENT PHOTOS PANEL (Root Only)
 * ============================================================================ */
function PhotosPanel({ flash }: { flash: (t: "ok" | "err", m: string) => void }) {
  const [photos, setPhotos] = useState<PhotoRow[]>([]);
  const [caption, setCaption] = useState("");
  const [tag, setTag] = useState("Session");
  const [file, setFile] = useState<File | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/photos");
    if (res.ok) setPhotos((await res.json()).photos ?? []);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/photos")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setPhotos(data.photos ?? []);
      });
    return () => {
      active = false;
    };
  }, []);

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return flash("err", "Choose an image file first.");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("bucket", "public-media");
    fd.append("folder", "events");
    const upRes = await fetch("/api/admin/media/upload", { method: "POST", body: fd });
    const upData = await upRes.json();
    if (!upRes.ok) return flash("err", upData.error || "Upload failed.");

    const res = await fetch("/api/admin/photos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ objectId: upData.object.id, caption, tag, published: true }),
    });
    if (!res.ok) return flash("err", "Could not save photo metadata.");
    setCaption("");
    setFile(null);
    load();
    flash("ok", "Photograph uploaded to Object Storage and published.");
  }

  async function remove(id: string) {
    const res = await fetch(`/api/admin/photos/${id}`, { method: "DELETE" });
    setConfirmDeleteId(null);
    if (res.ok) {
      load();
      flash("ok", "Photograph removed.");
    }
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={upload}
        className="grid grid-cols-1 gap-4 border border-ink-light/12 bg-night-900 p-6 sm:grid-cols-12"
      >
        <div className="sm:col-span-4">
          <label className="block font-mono text-[10px] text-ink-light-muted uppercase">
            Photograph (JPEG/PNG/WebP)
          </label>
          <input
            type="file"
            required
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="mt-1.5 block w-full text-xs text-ink-light"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="block font-mono text-[10px] text-ink-light-muted uppercase">Caption</label>
          <input
            required
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Describe the session moment"
            className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-mono text-[10px] text-ink-light-muted uppercase">Tag</label>
          <select
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-2 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          >
            <option>Session</option>
            <option>Stage</option>
            <option>Audience</option>
            <option>Field</option>
            <option>Team</option>
            <option>Venue</option>
          </select>
        </div>
        <div className="flex items-end sm:col-span-2">
          <button
            type="submit"
            className="h-10 w-full cursor-pointer bg-gold-500 font-mono text-xs font-semibold tracking-[0.14em] text-night-950 uppercase transition-colors hover:bg-gold-400"
          >
            Upload
          </button>
        </div>
      </form>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((p) => {
          const src = p.objectId ? `/api/media/${p.objectId}` : p.staticPath || "";
          return (
            <div key={p.id} className="border border-ink-light/12 bg-night-900 p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={p.caption} className="aspect-[4/3] w-full object-cover" />
              <div className="mt-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-mono text-[10px] text-gold-400 uppercase">{p.tag}</span>
                  <p className="truncate text-xs text-ink-light/85">{p.caption}</p>
                </div>
                {confirmDeleteId === p.id ? (
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => remove(p.id)}
                      className="cursor-pointer border border-err-light/60 bg-err-light/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-err-light uppercase hover:bg-err-light/25"
                    >
                      Confirm?
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="cursor-pointer border border-ink-light/20 px-1.5 py-0.5 font-mono text-[10px] text-ink-light-muted uppercase hover:border-ink-light/40"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(p.id)}
                    aria-label="Delete photo"
                    className="shrink-0 cursor-pointer text-err-light hover:text-err-light/80"
                  >
                    <Trash size={14} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 7. REGISTRATIONS PANEL (Documentation + Root)
 * ============================================================================ */
function RegistrationsPanel({
  isRoot,
  flash,
}: {
  isRoot: boolean;
  flash: (t: "ok" | "err", m: string) => void;
}) {
  const [rows, setRows] = useState<RegistrationRow[]>([]);
  const [mailer, setMailer] = useState<MailerStatusInfo | null>(null);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "waitlisted" | "rejected">(
    "all"
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/registrations");
    if (res.ok) {
      const data = await res.json();
      setRows(data.registrations ?? []);
      setMailer(data.mailer ?? null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/registrations")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setRows(data.registrations ?? []);
        setMailer(data.mailer ?? null);
      });
    return () => {
      active = false;
    };
  }, []);

  async function updateRegistration(
    id: string,
    status: RegistrationRow["status"],
    addToTeam = false
  ) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/registrations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, addToTeam }),
      });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Failed to update registration.");
      await load();
      flash(
        "ok",
        data.addedMemberId
          ? "Application approved and added to Team Directory."
          : `Application status set to ${status}.`
      );
    } finally {
      setBusyId(null);
    }
  }

  async function remove(id: string) {
    const res = await fetch(`/api/admin/registrations/${id}`, { method: "DELETE" });
    if (res.ok) {
      load();
      flash("ok", "Registration removed.");
    }
  }

  const visible = filter === "all" ? rows : rows.filter((r) => r.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-ink-light/12 bg-night-900 p-5">
        <div>
          <p className="font-mono text-[10px] tracking-[0.16em] text-gold-400 uppercase">
            Member Applications ({rows.length})
          </p>
          <p className="mt-1 text-xs text-ink-light-muted">
            Confirmation sender: {mailer?.senderEmail || "ai.lavasa@christuniversity.in"} (
            {mailer?.configured ? "SMTP Connected" : "Queued until SMTP_PASS is set in .env"})
          </p>
        </div>
        <a
          href="/api/admin/registrations?format=csv"
          download="cai-lavasa-registrations.csv"
          className="inline-flex items-center gap-2 border border-ink-light/25 px-4 py-2 font-mono text-xs uppercase transition-colors hover:border-gold-500 hover:text-gold-400"
        >
          <DownloadSimple size={15} weight="bold" />
          Export Registrations CSV
        </a>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all", "pending", "approved", "waitlisted", "rejected"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            className={`cursor-pointer border px-3.5 py-1.5 font-mono text-[11px] uppercase ${
              filter === s
                ? "border-gold-500 bg-gold-500 text-night-950"
                : "border-ink-light/12 bg-night-900 text-ink-light/80 hover:border-ink-light/30"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="border border-ink-light/12 bg-night-900 p-8 text-center text-sm text-ink-light-muted">
          No member registrations in this view yet.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((r) => (
            <div
              key={r.id}
              className="flex flex-col justify-between gap-4 border border-ink-light/12 bg-night-900 p-5 lg:flex-row lg:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold text-gold-400">
                    {r.referenceCode}
                  </span>
                  <span className="text-sm font-semibold text-ink-light">{r.fullName}</span>
                  <span className="font-mono text-[11px] text-ink-light-muted">
                    {r.registerNumber} · {r.program} · {r.yearOfStudy}
                  </span>
                </div>
                <p className="text-xs text-ink-light-muted">
                  {r.email} · Preferred:{" "}
                  <span className="text-ink-light">
                    {r.committeeCode ? `${r.committeeCode} - ${r.committeeName}` : "Open to any"}
                  </span>{" "}
                  · Email: {r.confirmationEmailStatus}
                </p>
                {r.answers?.interests && (
                  <p className="text-xs text-ink-light/75">{r.answers.interests}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`Status for ${r.fullName}`}
                  disabled={busyId === r.id}
                  value={r.status}
                  onChange={(e) =>
                    updateRegistration(r.id, e.target.value as RegistrationRow["status"], false)
                  }
                  className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
                >
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="waitlisted">Waitlisted</option>
                  <option value="rejected">Rejected</option>
                </select>
                {isRoot && r.status !== "approved" && (
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => updateRegistration(r.id, "approved", true)}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-gold-500/60 bg-gold-500/15 px-3 font-mono text-[11px] font-semibold text-gold-400 uppercase transition-colors hover:bg-gold-500 hover:text-night-950 disabled:opacity-50"
                  >
                    <Check size={13} weight="bold" />
                    Approve & Add to Team
                  </button>
                )}
                {isRoot && (
                  <button
                    type="button"
                    onClick={() => remove(r.id)}
                    aria-label={`Delete registration ${r.fullName}`}
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-err-light/30 text-err-light hover:bg-err-light/10"
                  >
                    <Trash size={15} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 6. SECURITY & AUDIT PANEL
 * ============================================================================ */
function SecurityPanel({
  isRoot,
  flash,
}: {
  isRoot: boolean;
  flash: (t: "ok" | "err", m: string) => void;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [logs, setLogs] = useState<AuditRow[]>([]);

  useEffect(() => {
    if (!isRoot) return;
    fetch("/api/admin/audit-logs")
      .then((r) => (r.ok ? r.json() : { logs: [] }))
      .then((d) => setLogs(d.logs ?? []));
  }, [isRoot]);

  async function rotatePassword(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) return flash("err", data.error || "Password update failed.");
    setCurrentPassword("");
    setNewPassword("");
    flash("ok", "Password rotated and all other sessions revoked.");
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <form
        onSubmit={rotatePassword}
        className="space-y-4 border border-ink-light/12 bg-night-900 p-6 lg:col-span-5"
      >
        <h2 className="flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.16em] text-gold-400 uppercase">
          <Key size={15} weight="bold" />
          Rotate Account Password
        </h2>
        <input
          type="password"
          required
          placeholder="Current password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className="h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
        />
        <input
          type="password"
          required
          minLength={10}
          placeholder="New password (min 10 characters)"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
        />
        <button
          type="submit"
          className="h-10 w-full cursor-pointer bg-gold-500 font-mono text-xs font-semibold tracking-[0.14em] text-night-950 uppercase transition-colors hover:bg-gold-400"
        >
          Update Password
        </button>
      </form>

      {isRoot && (
        <div className="border border-ink-light/12 bg-night-900 lg:col-span-7">
          <div className="border-b border-ink-light/12 px-5 py-3.5">
            <h3 className="font-mono text-xs font-semibold tracking-[0.16em] text-gold-400 uppercase">
              Immutable Security Audit Log (Latest 100)
            </h3>
          </div>
          <div className="max-h-[420px] overflow-x-auto overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-ink-light/10 font-mono text-[10px] text-ink-light-muted uppercase">
                <tr>
                  <th className="px-4 py-2.5 whitespace-nowrap">Action</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Role</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Entity</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-light/10 font-mono">
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap text-ink-light">{l.action}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-gold-400">{l.actorRole || "anon"}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-ink-light-muted">{l.entityType}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-ink-light-muted">
                      {new Date(l.createdAt).toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
