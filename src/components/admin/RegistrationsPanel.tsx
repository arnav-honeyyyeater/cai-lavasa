"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowsClockwise,
  CalendarCheck,
  Check,
  DownloadSimple,
  EnvelopeSimple,
  Eye,
  MagnifyingGlass,
  PaperPlaneTilt,
  X,
} from "@phosphor-icons/react";
import { formatShortDate } from "@/lib/date-utils";
import {
  adminFetch,
  ConfirmDeleteButton,
  type FlashFn,
  type MailerStatusInfo,
  type RegistrationSettingsData,
} from "./admin-client";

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
  interviewDate: string | null;
  interviewTime: string | null;
  interviewVenue: string | null;
  confirmationEmailStatus: string;
  confirmationEmailError: string | null;
  confirmationEmailSentAt: string | null;
  createdAt: string;
}

const DEFAULT_VENUE =
  "Block 4, First Floor, Innovation Centre, CHRIST Pune Lavasa";
const DEFAULT_CLOSED_MSG =
  "Student membership registrations are currently closed. Subscribe to our newsletter for the next intake announcement.";

export function RegistrationsPanel({
  isRoot,
  flash,
  onDataChange,
}: {
  isRoot: boolean;
  flash: FlashFn;
  onDataChange: () => void;
}) {
  const [rows, setRows] = useState<RegistrationRow[]>([]);
  const [mailer, setMailer] = useState<MailerStatusInfo | null>(null);
  const [loading, setLoading] = useState(true);

  // Intake Settings Form State
  const [isOpen, setIsOpen] = useState(true);
  const [cycleLabel, setCycleLabel] = useState("Membership Intake");
  const [interviewDate, setInterviewDate] = useState("");
  const [interviewTime, setInterviewTime] = useState("");
  const [interviewVenue, setInterviewVenue] = useState(DEFAULT_VENUE);
  const [instructions, setInstructions] = useState("");
  const [closedMessage, setClosedMessage] = useState(DEFAULT_CLOSED_MSG);
  const [savingSettings, setSavingSettings] = useState(false);

  // Email Preview Modal
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<"html" | "text">("html");
  const [previewData, setPreviewData] = useState<{
    subject: string;
    html: string;
    text: string;
  } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  // SMTP Diagnostics & Test Email
  const [testEmail, setTestEmail] = useState("");
  const [testingMail, setTestingMail] = useState(false);
  const [retryingBulk, setRetryingBulk] = useState(false);
  const [smtpCheckMsg, setSmtpCheckMsg] = useState<string | null>(null);

  // Filters
  const [filter, setFilter] = useState<
    "all" | "pending" | "approved" | "waitlisted" | "rejected"
  >("all");
  const [committeeFilter, setCommitteeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const hydrateSettings = useCallback((s: RegistrationSettingsData | null) => {
    if (!s) return;
    setIsOpen(s.isOpen);
    setCycleLabel(s.cycleLabel || "Membership Intake");
    setInterviewDate(s.interviewDate || "");
    setInterviewTime(s.interviewTime || "");
    setInterviewVenue(s.interviewVenue || DEFAULT_VENUE);
    setInstructions(s.instructions || "");
    setClosedMessage(s.closedMessage || DEFAULT_CLOSED_MSG);
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await adminFetch("/api/admin/registrations");
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        flash("err", errData.error || "Could not load registrations.");
        return;
      }
      const data = await res.json();
      setRows(data.registrations ?? []);
      setMailer(data.mailer ?? null);
      if (data.mailer?.testRedirectTo) {
        setTestEmail((prev) => prev || data.mailer.testRedirectTo);
      }
      hydrateSettings(data.settings ?? null);
    } catch {
      flash("err", "Network error while loading registrations.");
    } finally {
      setLoading(false);
    }
  }, [hydrateSettings, flash]);

  useEffect(() => {
    if (!previewOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [previewOpen]);

  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/registrations")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setRows(data.registrations ?? []);
        setMailer(data.mailer ?? null);
        if (data.mailer?.testRedirectTo) {
          setTestEmail((prev) => prev || data.mailer.testRedirectTo);
        }
        hydrateSettings(data.settings ?? null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [hydrateSettings]);

  async function saveIntake(nextOpenState: boolean) {
    if (nextOpenState && !interviewDate.trim()) {
      flash(
        "err",
        "Select a physical interview date before publishing registrations open."
      );
      return;
    }
    setSavingSettings(true);
    try {
      const res = await adminFetch("/api/admin/registration-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isOpen: nextOpenState,
          cycleLabel,
          interviewDate: interviewDate.trim() || null,
          interviewTime: interviewTime.trim() || null,
          interviewVenue: interviewVenue.trim() || DEFAULT_VENUE,
          instructions: instructions.trim() || null,
          closedMessage: closedMessage.trim() || DEFAULT_CLOSED_MSG,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return flash("err", data.error || "Could not update intake settings.");
      }
      hydrateSettings(data.settings);
      onDataChange();
      flash(
        "ok",
        nextOpenState
          ? `Registrations published OPEN. Physical interview date: ${formatShortDate(data.settings.interviewDate)}.`
          : "Registrations closed. Public /register now displays the closed notice."
      );
    } finally {
      setSavingSettings(false);
    }
  }

  async function openEmailPreview() {
    setPreviewOpen(true);
    setLoadingPreview(true);
    try {
      const res = await adminFetch("/api/admin/registrations/email-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cycleLabel,
          interviewDate: interviewDate.trim() || null,
          interviewTime: interviewTime.trim() || null,
          interviewVenue: interviewVenue.trim() || DEFAULT_VENUE,
          instructions: instructions.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        flash("err", data.error || "Could not generate email preview.");
        return;
      }
      setPreviewData(data);
    } finally {
      setLoadingPreview(false);
    }
  }

  async function verifySmtp() {
    setTestingMail(true);
    setSmtpCheckMsg(null);
    try {
      const res = await adminFetch("/api/admin/mailer/test");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || "Could not verify SMTP connection.";
        setSmtpCheckMsg(msg);
        flash("err", msg);
        return;
      }
      setSmtpCheckMsg(data.verifyMessage || "SMTP check complete.");
    } catch {
      setSmtpCheckMsg("Network error while verifying SMTP.");
      flash("err", "Network error while verifying SMTP.");
    } finally {
      setTestingMail(false);
    }
  }

  async function sendTestMail(e: React.FormEvent) {
    e.preventDefault();
    if (!testEmail.trim()) return;
    setTestingMail(true);
    try {
      const res = await adminFetch("/api/admin/mailer/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: testEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Test email failed.");
      setSmtpCheckMsg(data.message);
      flash(data.status === "sent" ? "ok" : "err", data.message);
    } finally {
      setTestingMail(false);
    }
  }

  async function retryQueuedEmails() {
    setRetryingBulk(true);
    try {
      const res = await adminFetch("/api/admin/registrations/resend-queued", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Bulk retry failed.");
      await load();
      onDataChange();
      flash(data.status === "sent" || data.status === "queued" ? "ok" : "err", data.message);
    } finally {
      setRetryingBulk(false);
    }
  }

  async function resendSingleEmail(id: string) {
    setBusyId(id);
    try {
      const res = await adminFetch(`/api/admin/registrations/${id}/resend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ useLatestSchedule: true }),
      });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Could not resend email.");
      await load();
      onDataChange();
      flash(
        data.mailResult?.status === "failed" ? "err" : "ok",
        data.mailResult?.message || "Email resend processed."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function updateRegistration(
    id: string,
    status: RegistrationRow["status"],
    addToTeam = false
  ) {
    setBusyId(id);
    try {
      const res = await adminFetch(`/api/admin/registrations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, addToTeam }),
      });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Failed to update registration.");
      await load();
      onDataChange();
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
    const res = await adminFetch(`/api/admin/registrations/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await load();
      onDataChange();
      flash("ok", "Registration removed.");
    } else {
      flash("err", "Could not remove registration.");
    }
  }

  const statusCounts = useMemo(() => {
    const c = { all: rows.length, pending: 0, approved: 0, waitlisted: 0, rejected: 0 };
    for (const r of rows) {
      c[r.status] += 1;
    }
    return c;
  }, [rows]);

  const queuedOrFailedCount = useMemo(
    () =>
      rows.filter(
        (r) =>
          r.confirmationEmailStatus === "queued" ||
          r.confirmationEmailStatus === "failed"
      ).length,
    [rows]
  );

  const committeeCodes = useMemo(() => {
    const s = new Set<string>();
    for (const r of rows) {
      if (r.committeeCode) s.add(r.committeeCode);
    }
    return Array.from(s).sort();
  }, [rows]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter !== "all" && r.status !== filter) return false;
      if (committeeFilter === "open" && r.committeeCode) return false;
      if (
        committeeFilter !== "all" &&
        committeeFilter !== "open" &&
        r.committeeCode !== committeeFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.registerNumber.toLowerCase().includes(q) ||
        r.referenceCode.toLowerCase().includes(q)
      );
    });
  }, [rows, filter, committeeFilter, search]);

  return (
    <div className="space-y-6">
      {/* Intake Publishing & Physical Interview Date Control */}
      <section className="border border-ink-light/12 bg-night-900 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-light/12 pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <CalendarCheck size={18} weight="bold" className="text-gold-400" />
            <h2 className="font-mono text-xs font-semibold tracking-[0.14em] text-gold-400 uppercase">
              Intake Publishing &amp; Physical Interview Schedule
            </h2>
            <span
              className={`border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                isOpen
                  ? "border-ok-light/50 bg-ok-light/10 text-ok-light"
                  : "border-err-light/50 bg-err-light/10 text-err-light"
              }`}
            >
              {isOpen ? "Registrations Open" : "Registrations Closed"}
            </span>
          </div>
          <button
            type="button"
            onClick={openEmailPreview}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-gold-500/60 bg-gold-500/10 px-3 font-mono text-[11px] font-semibold tracking-[0.08em] text-gold-400 uppercase transition-colors hover:bg-gold-500 hover:text-night-950"
          >
            <Eye size={14} weight="bold" />
            Preview Email Template
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Intake Cycle Label
            </label>
            <input
              value={cycleLabel}
              onChange={(e) => setCycleLabel(e.target.value)}
              placeholder="Spring 2027 Intake"
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-gold-400 uppercase">
              Physical Interview Date *
            </label>
            <input
              type="date"
              value={interviewDate}
              onChange={(e) => setInterviewDate(e.target.value)}
              className="mt-1.5 h-10 w-full border border-gold-500/50 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Reporting Time (optional)
            </label>
            <input
              value={interviewTime}
              onChange={(e) => setInterviewTime(e.target.value)}
              placeholder="e.g. 4:00 PM - 5:30 PM IST"
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Interview Venue
            </label>
            <input
              value={interviewVenue}
              onChange={(e) => setInterviewVenue(e.target.value)}
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Extra Email Reporting Instructions (optional)
            </label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g. Bring a laptop or printed portfolio if applying to NPU or T2I."
              className="mt-1.5 w-full border border-ink-light/20 bg-night-800 p-3 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Message Shown When Closed
            </label>
            <textarea
              rows={2}
              value={closedMessage}
              onChange={(e) => setClosedMessage(e.target.value)}
              className="mt-1.5 w-full border border-ink-light/20 bg-night-800 p-3 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ink-light/12 pt-4">
          <p className="text-xs text-ink-light-muted">
            Every new applicant receives this physical interview date on screen and in their confirmation email.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={savingSettings}
              onClick={() => saveIntake(true)}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 bg-gold-500 px-4 font-mono text-xs font-semibold tracking-[0.1em] text-night-950 uppercase transition-colors hover:bg-gold-400 disabled:opacity-50"
            >
              <Check size={14} weight="bold" />
              {savingSettings
                ? "Saving..."
                : isOpen
                  ? "Update Open Schedule"
                  : "Publish Registrations Open"}
            </button>
            {isOpen && (
              <button
                type="button"
                disabled={savingSettings}
                onClick={() => saveIntake(false)}
                className="inline-flex h-10 cursor-pointer items-center border border-err-light/50 px-4 font-mono text-xs font-semibold tracking-[0.1em] text-err-light uppercase transition-colors hover:bg-err-light/10 disabled:opacity-50"
              >
                Close Registrations
              </button>
            )}
          </div>
        </div>
      </section>

      {/* SMTP Diagnostics & Test Delivery Bar */}
      <section className="flex flex-col gap-4 border border-ink-light/12 bg-night-900 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <EnvelopeSimple size={15} weight="bold" className="text-gold-400" />
            <p className="font-mono text-[11px] font-semibold tracking-[0.12em] text-ink-light uppercase">
              Sender: {mailer?.senderEmail || "ai.lavasa@christuniversity.in"}
            </p>
            <span
              className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${
                mailer?.configured
                  ? "border-ok-light/40 text-ok-light"
                  : "border-gold-400/40 text-gold-400"
              }`}
            >
              {mailer?.configured ? "SMTP Connected" : "Queued (SMTP_PASS unset)"}
            </span>
            {mailer?.testRedirectTo && (
              <span className="border border-gold-400/50 bg-gold-500/10 px-2 py-0.5 font-mono text-[10px] text-gold-400 uppercase">
                Redirect: {mailer.testRedirectTo}
              </span>
            )}
          </div>
          {smtpCheckMsg && (
            <p className="text-xs text-ink-light-muted">{smtpCheckMsg}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={sendTestMail} className="flex items-center gap-2">
            <input
              type="email"
              required
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="test@christuniversity.in"
              className="h-9 w-48 border border-ink-light/20 bg-night-800 px-3 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={testingMail}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-ink-light/25 px-3 font-mono text-[10px] font-semibold text-ink-light uppercase hover:border-gold-500 hover:text-gold-400 disabled:opacity-50"
            >
              <PaperPlaneTilt size={12} weight="bold" />
              Test Send
            </button>
          </form>
          <button
            type="button"
            disabled={testingMail}
            onClick={verifySmtp}
            className="inline-flex h-9 cursor-pointer items-center border border-ink-light/20 px-3 font-mono text-[10px] text-ink-light-muted uppercase hover:border-ink-light/40"
          >
            Verify SMTP
          </button>
          {queuedOrFailedCount > 0 && (
            <button
              type="button"
              disabled={retryingBulk}
              onClick={retryQueuedEmails}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-gold-500/50 bg-gold-500/10 px-3 font-mono text-[10px] font-semibold text-gold-400 uppercase hover:bg-gold-500 hover:text-night-950 disabled:opacity-50"
            >
              <ArrowsClockwise size={12} weight="bold" />
              Retry Queued ({queuedOrFailedCount})
            </button>
          )}
        </div>
      </section>

      {/* Applications Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(["all", "pending", "approved", "waitlisted", "rejected"] as const).map(
            (s) => (
              <button
                key={s}
                type="button"
                onClick={() => setFilter(s)}
                className={`cursor-pointer border px-3 py-1.5 font-mono text-[11px] uppercase transition-colors ${
                  filter === s
                    ? "border-gold-500 bg-gold-500 font-bold text-night-950"
                    : "border-ink-light/12 bg-night-900 text-ink-light/80 hover:border-ink-light/30"
                }`}
              >
                {s} ({statusCounts[s]})
              </button>
            )
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px]">
            <MagnifyingGlass
              size={14}
              weight="bold"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-light-muted"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ref, reg. no..."
              className="h-9 w-full border border-ink-light/20 bg-night-800 pr-3 pl-9 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter by committee"
            value={committeeFilter}
            onChange={(e) => setCommitteeFilter(e.target.value)}
            className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
          >
            <option value="all">All Committees</option>
            <option value="open">Open to any</option>
            {committeeCodes.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
          <a
            href="/api/admin/registrations?format=csv"
            download="cai-lavasa-registrations.csv"
            className="inline-flex h-9 items-center gap-1.5 border border-ink-light/25 px-3 font-mono text-[10px] font-semibold uppercase transition-colors hover:border-gold-500 hover:text-gold-400"
          >
            <DownloadSimple size={14} weight="bold" />
            CSV
          </a>
        </div>
      </div>

      {/* Applications List */}
      {loading ? (
        <div className="border border-ink-light/12 bg-night-900 p-8 text-center text-xs text-ink-light-muted">
          Loading applications...
        </div>
      ) : visible.length === 0 ? (
        <div className="border border-ink-light/12 bg-night-900 p-8 text-center text-sm text-ink-light-muted">
          No member registrations match this view.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((r) => (
            <div
              key={r.id}
              className="flex flex-col justify-between gap-4 border border-ink-light/12 bg-night-900 p-5 lg:flex-row lg:items-center"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-gold-400">
                    {r.referenceCode}
                  </span>
                  <span className="text-sm font-semibold text-ink-light">
                    {r.fullName}
                  </span>
                  <span className="font-mono text-[11px] text-ink-light-muted">
                    {r.registerNumber} · {r.program} · {r.yearOfStudy}
                  </span>
                </div>
                <p className="text-xs text-ink-light-muted">
                  {r.email} · Committee:{" "}
                  <span className="text-ink-light">
                    {r.committeeCode
                      ? `${r.committeeCode} - ${r.committeeName}`
                      : "Open to any"}
                  </span>
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5 font-mono text-[10px] uppercase">
                  <span className="border border-ink-light/15 bg-night-800 px-2 py-0.5 text-ink-light-muted">
                    Interview:{" "}
                    {r.interviewDate ? formatShortDate(r.interviewDate) : "TBD"}
                  </span>
                  <span
                    className={`border px-2 py-0.5 ${
                      r.confirmationEmailStatus === "sent"
                        ? "border-ok-light/40 text-ok-light"
                        : r.confirmationEmailStatus === "failed"
                          ? "border-err-light/40 text-err-light"
                          : "border-gold-400/40 text-gold-400"
                    }`}
                  >
                    Email: {r.confirmationEmailStatus}
                  </span>
                </div>
                {r.confirmationEmailError && (
                  <p className="text-[11px] text-err-light">
                    SMTP error: {r.confirmationEmailError}
                  </p>
                )}
                {r.answers?.interests && (
                  <p className="text-xs text-ink-light/75">{r.answers.interests}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => resendSingleEmail(r.id)}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-ink-light/25 px-3 font-mono text-[10px] font-semibold text-ink-light uppercase transition-colors hover:border-gold-500 hover:text-gold-400 disabled:opacity-50"
                >
                  <PaperPlaneTilt size={12} weight="bold" />
                  Resend Email
                </button>
                <select
                  aria-label={`Status for ${r.fullName}`}
                  disabled={busyId === r.id}
                  value={r.status}
                  onChange={(e) =>
                    updateRegistration(
                      r.id,
                      e.target.value as RegistrationRow["status"],
                      false
                    )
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
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-gold-500/60 bg-gold-500/15 px-3 font-mono text-[10px] font-semibold text-gold-400 uppercase transition-colors hover:bg-gold-500 hover:text-night-950 disabled:opacity-50"
                  >
                    <Check size={13} weight="bold" />
                    Approve &amp; Add
                  </button>
                )}
                {isRoot && (
                  <ConfirmDeleteButton
                    label={`Delete registration ${r.fullName}`}
                    onConfirm={() => remove(r.id)}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Email Template Preview Modal */}
      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirmation email template preview"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-night-950/85 p-4"
        >
          <div className="flex max-h-[90dvh] w-full max-w-3xl flex-col border border-gold-500/40 bg-night-900 shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-ink-light/12 px-5 py-3.5">
              <div className="min-w-0">
                <p className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                  Confirmation Email Preview (Draft Settings)
                </p>
                <p className="truncate text-xs text-ink-light">
                  Subject: {previewData?.subject || "Loading..."}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewMode("html")}
                  className={`cursor-pointer border px-2.5 py-1 font-mono text-[10px] uppercase ${
                    previewMode === "html"
                      ? "border-gold-500 bg-gold-500 text-night-950"
                      : "border-ink-light/20 text-ink-light-muted"
                  }`}
                >
                  HTML
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("text")}
                  className={`cursor-pointer border px-2.5 py-1 font-mono text-[10px] uppercase ${
                    previewMode === "text"
                      ? "border-gold-500 bg-gold-500 text-night-950"
                      : "border-ink-light/20 text-ink-light-muted"
                  }`}
                >
                  Plain Text
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  aria-label="Close email preview"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-ink-light/20 text-ink-light hover:border-gold-500"
                >
                  <X size={15} weight="bold" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-day-100 p-2">
              {loadingPreview || !previewData ? (
                <div className="p-10 text-center text-sm text-ink-dark-muted">
                  Rendering institutional email template...
                </div>
              ) : previewMode === "html" ? (
                <iframe
                  title="Confirmation email preview"
                  sandbox=""
                  srcDoc={previewData.html}
                  className="h-[68dvh] w-full border-0 bg-day-100"
                />
              ) : (
                <pre className="whitespace-pre-wrap bg-day-white p-6 font-mono text-xs leading-relaxed text-ink-dark">
                  {previewData.text}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
