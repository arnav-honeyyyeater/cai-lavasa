"use client";

import { useState } from "react";
import { Trash } from "@phosphor-icons/react";

export type AdminTabId =
  | "overview"
  | "attendance"
  | "registrations"
  | "projects"
  | "events"
  | "news"
  | "newsletter"
  | "playbooks"
  | "team"
  | "photos"
  | "security";

export type FlashFn = (type: "ok" | "err", message: string) => void;

export interface RegistrationSettingsData {
  id: string;
  isOpen: boolean;
  cycleLabel: string;
  interviewDate: string | null;
  interviewTime: string | null;
  interviewVenue: string;
  instructions: string | null;
  closedMessage: string;
  publishedAt: string | null;
  updatedAt: string | null;
}

export interface MailerStatusInfo {
  configured: boolean;
  senderEmail: string;
  fromHeader?: string;
  host?: string;
  port?: number;
  testRedirectTo?: string | null;
}

export interface AdminSummaryData {
  todayIst: string;
  mailer: MailerStatusInfo;
  ops: {
    todayMarkedCount: number;
    todayPresentCount: number;
    totalRosterCount: number;
    pendingRegistrations: number;
    totalRegistrations: number;
    queuedOrFailedEmails: number;
    registrationSettings: RegistrationSettingsData | null;
    publishedProjectsCount?: number;
    totalProjectsCount?: number;
    publishedEventsCount?: number;
    totalEventsCount?: number;
    confirmedRsvpsCount?: number;
  } | null;
  editorial: {
    publishedNewsCount: number;
    publishedIssuesCount: number;
    subscriberCount: number;
  } | null;
  playbooks?: {
    publishedCount: number;
    totalCount: number;
  } | null;
  directory: {
    teamCount: number;
    photoCount: number;
  } | null;
}

/** Shared fetch wrapper that redirects cleanly to /admin/login on expired sessions (401). */
export async function adminFetch(
  input: string,
  init?: RequestInit
): Promise<Response> {
  const res = await fetch(input, init);
  if (res.status === 401 && typeof window !== "undefined") {
    const payload = (await res
      .clone()
      .json()
      .catch(() => null)) as { code?: string } | null;
    if (payload?.code !== "INVALID_CURRENT_PASSWORD") {
      // Full navigation clears stale client state after session expiry
      window.location.replace("/admin/login");
    }
  }
  return res;
}

export function ConfirmDeleteButton({
  label,
  onConfirm,
  compact = false,
}: {
  label: string;
  onConfirm: () => void | Promise<void>;
  compact?: boolean;
}) {
  const [armed, setArmed] = useState(false);

  if (armed) {
    return (
      <div className="inline-flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => {
            setArmed(false);
            void onConfirm();
          }}
          className={`inline-flex cursor-pointer items-center border border-err-light/60 bg-err-light/15 font-mono text-[10px] font-semibold text-err-light uppercase transition-colors hover:bg-err-light/25 ${
            compact ? "h-7 px-2" : "h-9 px-2.5"
          }`}
        >
          Confirm?
        </button>
        <button
          type="button"
          onClick={() => setArmed(false)}
          className={`inline-flex cursor-pointer items-center border border-ink-light/20 font-mono text-[10px] text-ink-light-muted uppercase transition-colors hover:border-ink-light/40 ${
            compact ? "h-7 px-2" : "h-9 px-2.5"
          }`}
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setArmed(true)}
      aria-label={label}
      title={label}
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center border border-err-light/30 text-err-light transition-colors hover:bg-err-light/10 ${
        compact ? "h-7 w-7" : "h-9 w-9"
      }`}
    >
      <Trash size={compact ? 13 : 15} />
    </button>
  );
}
