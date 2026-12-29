"use client";

import {
  ArrowRight,
  ArrowsClockwise,
  BookOpenText,
  CalendarBlank,
  CalendarCheck,
  ClipboardText,
  EnvelopeSimple,
  Flask,
  Images,
  Newspaper,
  UserPlus,
  UsersThree,
} from "@phosphor-icons/react";
import type { SessionUser } from "@/lib/auth";
import { formatDisplayDate, formatShortDate } from "@/lib/date-utils";
import type { AdminSummaryData, AdminTabId } from "./admin-client";

export function AdminOverview({
  user,
  summary,
  onNavigate,
  onRefresh,
}: {
  user: SessionUser;
  summary: AdminSummaryData | null;
  onNavigate: (tab: AdminTabId) => void;
  onRefresh: () => void;
}) {
  if (!summary) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-32 animate-pulse border border-ink-light/10 bg-night-900"
          />
        ))}
      </div>
    );
  }

  const settings = summary.ops?.registrationSettings;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-ink-light/12 bg-night-900 p-5">
        <div>
          <p className="font-mono text-[10px] tracking-[0.16em] text-gold-400 uppercase">
            {formatDisplayDate(summary.todayIst)} · IST
          </p>
          <p className="mt-1 text-base font-semibold text-ink-light">
            Welcome back, {user.displayName}
          </p>
          <p className="mt-0.5 text-xs text-ink-light-muted">
            Select any operational card below to jump directly into today&apos;s workflows.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-ink-light/20 px-3 font-mono text-[11px] tracking-[0.12em] text-ink-light/85 uppercase transition-colors hover:border-gold-500 hover:text-gold-400"
        >
          <ArrowsClockwise size={13} weight="bold" />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summary.ops && (
          <>
            <button
              type="button"
              onClick={() => onNavigate("attendance")}
              className="group flex cursor-pointer flex-col justify-between border border-ink-light/12 bg-night-900 p-5 text-left transition-colors hover:border-gold-500/70"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                  Today&apos;s Attendance
                </span>
                <ClipboardText size={16} weight="bold" className="text-ink-light-muted" />
              </div>
              <div className="mt-4">
                <p className="font-display text-3xl font-bold text-ink-light">
                  {summary.ops.todayPresentCount}
                  <span className="text-base font-medium text-ink-light-muted">
                    {" "}
                    / {summary.ops.totalRosterCount}
                  </span>
                </p>
                <p className="mt-1 text-xs text-ink-light-muted">
                  {summary.ops.todayMarkedCount > 0
                    ? `${summary.ops.todayMarkedCount} marked today`
                    : "Not marked yet for today"}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 font-mono text-[10px] text-gold-400 uppercase group-hover:underline">
                Mark Today
                <ArrowRight size={12} weight="bold" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("registrations")}
              className="group flex cursor-pointer flex-col justify-between border border-ink-light/12 bg-night-900 p-5 text-left transition-colors hover:border-gold-500/70"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                  Registration Intake
                </span>
                <CalendarCheck size={16} weight="bold" className="text-ink-light-muted" />
              </div>
              <div className="mt-4">
                <p
                  className={`font-display text-2xl font-bold uppercase ${
                    settings?.isOpen ? "text-ok-light" : "text-err-light"
                  }`}
                >
                  {settings?.isOpen ? "Open" : "Closed"}
                </p>
                <p className="mt-1 text-xs text-ink-light-muted">
                  {settings?.interviewDate
                    ? `Interview: ${formatShortDate(settings.interviewDate)}`
                    : "No physical interview date set"}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 font-mono text-[10px] text-gold-400 uppercase group-hover:underline">
                Manage Intake
                <ArrowRight size={12} weight="bold" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("registrations")}
              className="group flex cursor-pointer flex-col justify-between border border-ink-light/12 bg-night-900 p-5 text-left transition-colors hover:border-gold-500/70"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                  Pending Applications
                </span>
                <UserPlus size={16} weight="bold" className="text-ink-light-muted" />
              </div>
              <div className="mt-4">
                <p className="font-display text-3xl font-bold text-ink-light">
                  {summary.ops.pendingRegistrations}
                </p>
                <p className="mt-1 text-xs text-ink-light-muted">
                  {summary.ops.totalRegistrations} total application(s) on file
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 font-mono text-[10px] text-gold-400 uppercase group-hover:underline">
                Review Applicants
                <ArrowRight size={12} weight="bold" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("registrations")}
              className="group flex cursor-pointer flex-col justify-between border border-ink-light/12 bg-night-900 p-5 text-left transition-colors hover:border-gold-500/70"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                  Email Delivery
                </span>
                <EnvelopeSimple size={16} weight="bold" className="text-ink-light-muted" />
              </div>
              <div className="mt-4">
                <p
                  className={`font-display text-2xl font-bold uppercase ${
                    summary.mailer.configured ? "text-ok-light" : "text-gold-400"
                  }`}
                >
                  {summary.mailer.configured ? "SMTP Live" : "Queued Mode"}
                </p>
                <p className="mt-1 text-xs text-ink-light-muted">
                  {summary.ops.queuedOrFailedEmails} queued or failed email(s)
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 font-mono text-[10px] text-gold-400 uppercase group-hover:underline">
                Preview &amp; Test
                <ArrowRight size={12} weight="bold" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("projects")}
              className="group flex cursor-pointer flex-col justify-between border border-ink-light/12 bg-night-900 p-5 text-left transition-colors hover:border-gold-500/70"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                  Student Builds
                </span>
                <Flask size={16} weight="bold" className="text-ink-light-muted" />
              </div>
              <div className="mt-4">
                <p className="font-display text-3xl font-bold text-ink-light">
                  {summary.ops.publishedProjectsCount ?? 0}
                  <span className="text-base font-medium text-ink-light-muted">
                    {" "}
                    / {summary.ops.totalProjectsCount ?? 0}
                  </span>
                </p>
                <p className="mt-1 text-xs text-ink-light-muted">
                  Published prototypes on /projects
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 font-mono text-[10px] text-gold-400 uppercase group-hover:underline">
                Manage Projects
                <ArrowRight size={12} weight="bold" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("events")}
              className="group flex cursor-pointer flex-col justify-between border border-ink-light/12 bg-night-900 p-5 text-left transition-colors hover:border-gold-500/70"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                  Events &amp; RSVPs
                </span>
                <CalendarBlank size={16} weight="bold" className="text-ink-light-muted" />
              </div>
              <div className="mt-4">
                <p className="font-display text-3xl font-bold text-ink-light">
                  {summary.ops.publishedEventsCount ?? 0}
                  <span className="text-base font-medium text-ink-light-muted">
                    {" "}
                    live
                  </span>
                </p>
                <p className="mt-1 text-xs text-ink-light-muted">
                  {summary.ops.confirmedRsvpsCount ?? 0} confirmed student RSVP(s)
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 font-mono text-[10px] text-gold-400 uppercase group-hover:underline">
                Manage Events
                <ArrowRight size={12} weight="bold" />
              </span>
            </button>
          </>
        )}

        {summary.playbooks && (
          <button
            type="button"
            onClick={() => onNavigate("playbooks")}
            className="group flex cursor-pointer flex-col justify-between border border-ink-light/12 bg-night-900 p-5 text-left transition-colors hover:border-gold-500/70"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                AI Playbooks
              </span>
              <BookOpenText size={16} weight="bold" className="text-ink-light-muted" />
            </div>
            <div className="mt-4">
              <p className="font-display text-3xl font-bold text-ink-light">
                {summary.playbooks.publishedCount}
                <span className="text-base font-medium text-ink-light-muted">
                  {" "}
                  / {summary.playbooks.totalCount}
                </span>
              </p>
              <p className="mt-1 text-xs text-ink-light-muted">
                Departmental workflows on /tools
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 font-mono text-[10px] text-gold-400 uppercase group-hover:underline">
              Manage Playbooks
              <ArrowRight size={12} weight="bold" />
            </span>
          </button>
        )}

        {summary.editorial && (
          <>
            <button
              type="button"
              onClick={() => onNavigate("news")}
              className="group flex cursor-pointer flex-col justify-between border border-ink-light/12 bg-night-900 p-5 text-left transition-colors hover:border-gold-500/70"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                  Published News
                </span>
                <Newspaper size={16} weight="bold" className="text-ink-light-muted" />
              </div>
              <div className="mt-4">
                <p className="font-display text-3xl font-bold text-ink-light">
                  {summary.editorial.publishedNewsCount}
                </p>
                <p className="mt-1 text-xs text-ink-light-muted">
                  Live on homepage &amp; /news archive
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 font-mono text-[10px] text-gold-400 uppercase group-hover:underline">
                Manage News
                <ArrowRight size={12} weight="bold" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("newsletter")}
              className="group flex cursor-pointer flex-col justify-between border border-ink-light/12 bg-night-900 p-5 text-left transition-colors hover:border-gold-500/70"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                  Newsletter Subscribers
                </span>
                <EnvelopeSimple size={16} weight="bold" className="text-ink-light-muted" />
              </div>
              <div className="mt-4">
                <p className="font-display text-3xl font-bold text-ink-light">
                  {summary.editorial.subscriberCount}
                </p>
                <p className="mt-1 text-xs text-ink-light-muted">
                  {summary.editorial.publishedIssuesCount} published issue(s)
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 font-mono text-[10px] text-gold-400 uppercase group-hover:underline">
                Open Newsletter
                <ArrowRight size={12} weight="bold" />
              </span>
            </button>
          </>
        )}

        {summary.directory && (
          <>
            <button
              type="button"
              onClick={() => onNavigate("team")}
              className="group flex cursor-pointer flex-col justify-between border border-ink-light/12 bg-night-900 p-5 text-left transition-colors hover:border-gold-500/70"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                  Team &amp; Faculty
                </span>
                <UsersThree size={16} weight="bold" className="text-ink-light-muted" />
              </div>
              <div className="mt-4">
                <p className="font-display text-3xl font-bold text-ink-light">
                  {summary.directory.teamCount}
                </p>
                <p className="mt-1 text-xs text-ink-light-muted">
                  Members across 7 committees &amp; faculty
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 font-mono text-[10px] text-gold-400 uppercase group-hover:underline">
                Manage Roster
                <ArrowRight size={12} weight="bold" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("photos")}
              className="group flex cursor-pointer flex-col justify-between border border-ink-light/12 bg-night-900 p-5 text-left transition-colors hover:border-gold-500/70"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                  Event Photos
                </span>
                <Images size={16} weight="bold" className="text-ink-light-muted" />
              </div>
              <div className="mt-4">
                <p className="font-display text-3xl font-bold text-ink-light">
                  {summary.directory.photoCount}
                </p>
                <p className="mt-1 text-xs text-ink-light-muted">
                  Documentary photographs in gallery
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 font-mono text-[10px] text-gold-400 uppercase group-hover:underline">
                Manage Gallery
                <ArrowRight size={12} weight="bold" />
              </span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
