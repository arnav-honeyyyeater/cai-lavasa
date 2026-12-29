"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarBlank,
  CalendarPlus,
  CheckCircle,
  Clock,
  MapPin,
  PresentationChart,
  Ticket,
  Users,
  X,
} from "@phosphor-icons/react";
import type { PublicEventDetail, PublicEventPhotoSummary } from "@/lib/public-data";
import { formatDisplayDate } from "@/lib/date-utils";
import { acquireScrollLock } from "@/lib/smooth-scroll";

interface EventsDirectoryProps {
  upcoming: PublicEventDetail[];
  past: PublicEventDetail[];
  initialEventKey?: string;
}

interface EventRsvpOverride {
  rsvpCount: number;
  seatsRemaining: number | null;
  isFull: boolean;
}

function safeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function formatIstTimeRange(start: string | null, end: string | null): string | null {
  if (!start && !end) return null;
  if (start && end) return `${start} to ${end} IST`;
  if (start) return `${start} IST`;
  return null;
}

function RecapContent({
  recapMarkdown,
  summary,
}: {
  recapMarkdown: string | null;
  summary: string;
}) {
  const source = recapMarkdown?.trim();
  if (!source) {
    return <p className="text-sm leading-relaxed text-ink-dark-muted">{summary}</p>;
  }

  const blocks = source
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-3">
      {blocks.map((block, idx) => {
        if (block.startsWith("### ")) {
          return (
            <h4 key={idx} className="pt-1 text-sm font-bold text-ink-dark">
              {block.slice(4).trim()}
            </h4>
          );
        }
        if (block.startsWith("## ") || block.startsWith("# ")) {
          return (
            <h3 key={idx} className="pt-1 text-base font-bold text-ink-dark">
              {block.replace(/^#{1,3}\s+/, "").trim()}
            </h3>
          );
        }
        const lines = block.split("\n").map((l) => l.trim());
        if (lines.every((l) => l.startsWith("- ") || l.startsWith("* "))) {
          return (
            <ul key={idx} className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink-dark-muted">
              {lines.map((line, li) => (
                <li key={li}>{line.slice(2).trim()}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className="text-sm leading-relaxed text-ink-dark-muted">
            {block}
          </p>
        );
      })}
    </div>
  );
}

function InlineRsvpForm({
  event,
  rsvpState,
  onConfirmed,
  onClose,
}: {
  event: PublicEventDetail;
  rsvpState: EventRsvpOverride;
  onConfirmed: (next: EventRsvpOverride, attendeeEmail: string) => void;
  onClose: () => void;
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [registerNumber, setRegisterNumber] = useState("");
  const [department, setDepartment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedEmail, setConfirmedEmail] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/events/${encodeURIComponent(event.id)}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          registerNumber,
          department,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        rsvpCount?: number;
        seatsRemaining?: number | null;
        error?: string;
      };

      if (!res.ok) {
        setErrorMsg(data.error || "Unable to complete RSVP right now.");
        setSubmitting(false);
        return;
      }

      const nextCount = typeof data.rsvpCount === "number" ? data.rsvpCount : rsvpState.rsvpCount + 1;
      const nextRemaining =
        typeof data.seatsRemaining === "number" || data.seatsRemaining === null
          ? data.seatsRemaining
          : event.maxCapacity !== null
            ? Math.max(0, event.maxCapacity - nextCount)
            : null;
      const nextFull = event.maxCapacity !== null && nextCount >= event.maxCapacity;

      onConfirmed(
        {
          rsvpCount: nextCount,
          seatsRemaining: nextRemaining,
          isFull: nextFull,
        },
        email.trim().toLowerCase()
      );
      setConfirmedEmail(email.trim().toLowerCase());
      setFullName("");
      setEmail("");
      setRegisterNumber("");
      setDepartment("");
    } catch {
      setErrorMsg("Network error while submitting RSVP. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmedEmail) {
    return (
      <div
        role="status"
        className="mt-4 rounded-[2px] border border-ok-dark/30 bg-ok-dark/8 p-4 text-sm text-ink-dark"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-ok-dark" />
            <div>
              <p className="font-semibold text-ok-dark">Seat reserved</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-dark-muted">
                Confirmation recorded for <strong className="text-ink-dark">{confirmedEmail}</strong>.
                Current confirmed attendees: <strong className="text-ink-dark">{rsvpState.rsvpCount}</strong>
                {event.maxCapacity !== null ? ` / ${event.maxCapacity}` : ""}.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close RSVP confirmation"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] text-ink-dark-muted hover:bg-day-100 hover:text-ink-dark"
          >
            <X size={14} weight="bold" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-5 rounded-[2px] border border-ink-dark/14 bg-day-50 p-4 sm:p-5"
      noValidate
    >
      <div className="flex items-center justify-between gap-3 border-b border-ink-dark/10 pb-3">
        <div>
          <p className="font-sans text-xs font-semibold text-night-950">
            1-Click Session RSVP
          </p>
          <p className="font-mono text-[11px] text-ink-dark-muted">
            {event.maxCapacity !== null
              ? `${rsvpState.seatsRemaining ?? Math.max(0, event.maxCapacity - rsvpState.rsvpCount)} seats remaining`
              : "Open seating"}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close RSVP form"
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] border border-ink-dark/16 bg-day-white text-ink-dark hover:bg-night-950 hover:text-ink-light"
        >
          <X size={14} weight="bold" />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`rsvp-name-${event.id}`}
            className="block font-mono text-[11px] font-medium text-ink-dark"
          >
            Full name *
          </label>
          <input
            id={`rsvp-name-${event.id}`}
            type="text"
            required
            minLength={2}
            maxLength={120}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            className="mt-1 h-10 w-full rounded-[2px] border border-ink-dark/20 bg-day-white px-3 text-sm text-ink-dark placeholder:text-ink-dark-muted/70 focus:border-cobalt-500 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor={`rsvp-email-${event.id}`}
            className="block font-mono text-[11px] font-medium text-ink-dark"
          >
            University or personal email *
          </label>
          <input
            id={`rsvp-email-${event.id}`}
            type="email"
            required
            maxLength={180}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@christuniversity.in"
            className="mt-1 h-10 w-full rounded-[2px] border border-ink-dark/20 bg-day-white px-3 text-sm text-ink-dark placeholder:text-ink-dark-muted/70 focus:border-cobalt-500 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor={`rsvp-reg-${event.id}`}
            className="block font-mono text-[11px] font-medium text-ink-dark"
          >
            Register number (optional)
          </label>
          <input
            id={`rsvp-reg-${event.id}`}
            type="text"
            maxLength={40}
            value={registerNumber}
            onChange={(e) => setRegisterNumber(e.target.value)}
            placeholder="e.g. 2412345"
            className="mt-1 h-10 w-full rounded-[2px] border border-ink-dark/20 bg-day-white px-3 text-sm text-ink-dark placeholder:text-ink-dark-muted/70 focus:border-cobalt-500 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor={`rsvp-dept-${event.id}`}
            className="block font-mono text-[11px] font-medium text-ink-dark"
          >
            Department (optional)
          </label>
          <input
            id={`rsvp-dept-${event.id}`}
            type="text"
            maxLength={120}
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="e.g. Data Science / Law"
            className="mt-1 h-10 w-full rounded-[2px] border border-ink-dark/20 bg-day-white px-3 text-sm text-ink-dark placeholder:text-ink-dark-muted/70 focus:border-cobalt-500 focus:outline-none"
          />
        </div>
      </div>

      {errorMsg && (
        <p role="alert" className="mt-3 text-xs font-medium text-err-dark">
          {errorMsg}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono text-[11px] text-ink-dark-muted">
          No account needed. Instant seat confirmation.
        </span>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[2px] bg-night-950 px-5 font-mono text-xs font-semibold text-ink-light transition-colors hover:bg-cobalt-500 disabled:cursor-not-allowed disabled:opacity-55"
        >
          <Ticket size={15} weight="bold" />
          {submitting ? "Confirming..." : "Confirm RSVP"}
        </button>
      </div>
    </form>
  );
}

export function EventsDirectory({
  upcoming,
  past,
  initialEventKey,
}: EventsDirectoryProps) {
  const [openRsvpId, setOpenRsvpId] = useState<string | null>(() => {
    if (!initialEventKey) return null;
    const match = upcoming.find(
      (e) => e.id === initialEventKey || e.slug === initialEventKey
    );
    return match && match.rsvpEnabled && !match.isFull ? match.id : null;
  });

  const [rsvpOverrides, setRsvpOverrides] = useState<Record<string, EventRsvpOverride>>({});
  const [confirmedSessions, setConfirmedSessions] = useState<Record<string, string>>({});

  const [lightboxState, setLightboxState] = useState<{
    photos: PublicEventPhotoSummary[];
    eventTitle: string;
    index: number;
  } | null>(null);
  const closeLightboxBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastPhotoTriggerRef = useRef<HTMLButtonElement | null>(null);

  const closeLightbox = useCallback(() => {
    setLightboxState(null);
    requestAnimationFrame(() => {
      lastPhotoTriggerRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!lightboxState) return;
    const releaseLock = acquireScrollLock("event-photo-lightbox");
    closeLightboxBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeLightbox();
      } else if (e.key === "ArrowLeft") {
        setLightboxState((prev) =>
          prev
            ? { ...prev, index: (prev.index - 1 + prev.photos.length) % prev.photos.length }
            : null
        );
      } else if (e.key === "ArrowRight") {
        setLightboxState((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.photos.length } : null
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      releaseLock();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxState, closeLightbox]);

  const getRsvpState = (event: PublicEventDetail): EventRsvpOverride => {
    return (
      rsvpOverrides[event.id] ?? {
        rsvpCount: event.rsvpCount,
        seatsRemaining: event.seatsRemaining,
        isFull: event.isFull,
      }
    );
  };

  return (
    <div className="space-y-16">
      {/* UPCOMING SESSIONS */}
      <section aria-labelledby="upcoming-sessions-heading">
        <div className="flex flex-col justify-between gap-4 border-b border-ink-dark/12 pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="font-sans text-xs font-semibold tracking-[0.12em] text-gold-700 uppercase">
              Live Calendar &amp; Seat Reservation
            </p>
            <h2
              id="upcoming-sessions-heading"
              className="mt-1.5 text-2xl font-bold tracking-tight text-ink-dark sm:text-3xl"
            >
              Upcoming Workshops &amp; Seminars
            </h2>
          </div>
          <p className="font-mono text-xs text-ink-dark-muted">
            {upcoming.length} upcoming {upcoming.length === 1 ? "session" : "sessions"}
          </p>
        </div>

        {upcoming.length === 0 ? (
          <div className="mt-8 rounded-[2px] border border-ink-dark/12 bg-day-white p-10 text-center">
            <p className="text-base font-semibold text-ink-dark">
              New campus workshops are being scheduled
            </p>
            <p className="mt-2 text-sm text-ink-dark-muted">
              Browse past session recaps below or subscribe to dispatches on the home page for
              upcoming announcements.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {upcoming.map((event) => {
              const rsvpState = getRsvpState(event);
              const istTime = formatIstTimeRange(event.startTime, event.endTime);
              const isFormOpen = openRsvpId === event.id;
              const confirmedFor = confirmedSessions[event.id];
              const icsHref = event.eventDate
                ? `/api/events/${encodeURIComponent(event.slug || event.id)}/ics`
                : null;

              return (
                <article
                  key={event.id}
                  id={event.slug || event.id}
                  className="flex scroll-mt-28 flex-col justify-between rounded-[2px] border border-ink-dark/14 bg-day-white p-6 transition-colors hover:border-night-950/35 sm:p-7"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-[2px] border border-gold-500/35 bg-gold-500/12 px-2.5 py-0.5 font-sans text-[11px] font-semibold text-gold-700 uppercase">
                          {event.eventType}
                        </span>
                        {event.committeeCode && (
                          <Link
                            href={`/team?committee=${encodeURIComponent(event.committeeCode)}`}
                            className="inline-flex items-center gap-1 rounded-[2px] border border-cobalt-500/30 bg-cobalt-500/8 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-cobalt-700 transition-colors hover:bg-cobalt-500 hover:text-ink-light"
                          >
                            CAI | {event.committeeCode}
                            <ArrowUpRight size={11} weight="bold" />
                          </Link>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-dark-muted">
                        <Users size={14} weight="bold" className="text-cobalt-700" />
                        {event.maxCapacity !== null
                          ? `${rsvpState.rsvpCount} / ${event.maxCapacity} reserved`
                          : `${rsvpState.rsvpCount} reserved`}
                      </span>
                    </div>

                    <h3 className="mt-4 text-xl font-bold leading-snug tracking-tight text-ink-dark sm:text-2xl">
                      {event.title}
                    </h3>

                    <p className="mt-2.5 text-sm leading-relaxed text-ink-dark-muted">
                      {event.summary}
                    </p>

                    <div className="mt-5 grid grid-cols-1 gap-2 rounded-[2px] border border-ink-dark/10 bg-day-50 p-3.5 font-mono text-xs text-ink-dark sm:grid-cols-2">
                      <div className="flex items-center gap-2">
                        <CalendarBlank size={14} weight="bold" className="shrink-0 text-gold-700" />
                        <span>
                          {event.eventDate
                            ? formatDisplayDate(event.eventDate)
                            : "Date to be announced"}
                        </span>
                      </div>

                      {istTime && (
                        <div className="flex items-center gap-2">
                          <Clock size={14} weight="bold" className="shrink-0 text-cobalt-700" />
                          <span>{istTime}</span>
                        </div>
                      )}

                      {event.venue && (
                        <div className="flex items-center gap-2 sm:col-span-2">
                          <MapPin size={14} weight="bold" className="shrink-0 text-gold-700" />
                          <span>{event.venue}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ink-dark/10 pt-4">
                      <div className="flex flex-wrap items-center gap-3">
                        {event.rsvpEnabled ? (
                          rsvpState.isFull ? (
                            <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-err-dark/30 bg-err-dark/8 px-3.5 py-2 font-mono text-xs font-semibold text-err-dark">
                              Capacity full ({rsvpState.rsvpCount}/{event.maxCapacity})
                            </span>
                          ) : (
                            <button
                              type="button"
                              aria-expanded={isFormOpen}
                              onClick={() =>
                                setOpenRsvpId((curr) => (curr === event.id ? null : event.id))
                              }
                              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[2px] bg-night-950 px-4 font-mono text-xs font-semibold text-ink-light transition-colors hover:bg-cobalt-500"
                            >
                              <Ticket size={15} weight="bold" />
                              {isFormOpen
                                ? "Hide RSVP form"
                                : confirmedFor
                                  ? "RSVP recorded"
                                  : "1-Click RSVP"}
                            </button>
                          )
                        ) : (
                          <span className="font-mono text-xs text-ink-dark-muted">
                            Open walk-in session
                          </span>
                        )}

                        {icsHref && (
                          <a
                            href={icsHref}
                            download
                            className="inline-flex h-10 items-center gap-1.5 rounded-[2px] border border-ink-dark/20 bg-day-white px-3.5 font-mono text-xs font-semibold text-ink-dark transition-colors hover:border-night-950 hover:bg-day-50"
                          >
                            <CalendarPlus size={15} weight="bold" className="text-cobalt-700" />
                            Add to calendar (.ics)
                          </a>
                        )}
                      </div>

                      {event.maxCapacity !== null && !rsvpState.isFull && (
                        <span className="font-mono text-[11px] text-ok-dark">
                          {rsvpState.seatsRemaining ??
                            Math.max(0, event.maxCapacity - rsvpState.rsvpCount)}{" "}
                          seats left
                        </span>
                      )}
                    </div>

                    {isFormOpen && (
                      <InlineRsvpForm
                        event={event}
                        rsvpState={rsvpState}
                        onConfirmed={(next, attendeeEmail) => {
                          setRsvpOverrides((prev) => ({ ...prev, [event.id]: next }));
                          setConfirmedSessions((prev) => ({
                            ...prev,
                            [event.id]: attendeeEmail,
                          }));
                        }}
                        onClose={() => setOpenRsvpId(null)}
                      />
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* PAST SESSIONS ARCHIVE */}
      <section aria-labelledby="past-sessions-heading">
        <div className="flex flex-col justify-between gap-4 border-b border-ink-dark/12 pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="font-sans text-xs font-semibold tracking-[0.12em] text-cobalt-700 uppercase">
              Session Recaps &amp; Archives
            </p>
            <h2
              id="past-sessions-heading"
              className="mt-1.5 text-2xl font-bold tracking-tight text-ink-dark sm:text-3xl"
            >
              Past Sessions &amp; Outreach
            </h2>
          </div>
          <p className="font-mono text-xs text-ink-dark-muted">
            {past.length} archived {past.length === 1 ? "session" : "sessions"}
          </p>
        </div>

        {past.length === 0 ? (
          <div className="mt-8 rounded-[2px] border border-ink-dark/12 bg-day-white p-10 text-center">
            <p className="text-sm text-ink-dark-muted">
              Completed workshop recaps and photo documentation will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {past.map((event) => {
              const slidesHref = safeExternalUrl(event.slidesUrl);
              const istTime = formatIstTimeRange(event.startTime, event.endTime);

              return (
                <article
                  key={event.id}
                  id={event.slug || event.id}
                  className="scroll-mt-28 rounded-[2px] border border-ink-dark/12 bg-day-white p-6 sm:p-8"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-ink-dark/10 pb-5 md:flex-row md:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-[2px] border border-ink-dark/14 bg-day-50 px-2.5 py-0.5 font-sans text-[11px] font-semibold text-ink-dark uppercase">
                          {event.eventType}
                        </span>
                        {event.committeeCode && (
                          <Link
                            href={`/team?committee=${encodeURIComponent(event.committeeCode)}`}
                            className="inline-flex items-center gap-1 rounded-[2px] border border-cobalt-500/30 bg-cobalt-500/8 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-cobalt-700 hover:bg-cobalt-500 hover:text-ink-light"
                          >
                            CAI | {event.committeeCode}
                            <ArrowUpRight size={11} weight="bold" />
                          </Link>
                        )}
                      </div>

                      <h3 className="mt-3 text-xl font-bold tracking-tight text-ink-dark sm:text-2xl">
                        {event.title}
                      </h3>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-ink-dark-muted">
                        {event.eventDate && <span>{formatDisplayDate(event.eventDate)}</span>}
                        {istTime && <span>{istTime}</span>}
                        {event.venue && <span>{event.venue}</span>}
                      </div>
                    </div>

                    {slidesHref && (
                      <a
                        href={slidesHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-[2px] border border-cobalt-500/35 bg-day-50 px-4 py-2 font-mono text-xs font-semibold text-cobalt-700 transition-colors hover:bg-cobalt-500 hover:text-ink-light"
                      >
                        <PresentationChart size={15} weight="bold" />
                        Slide deck
                        <ArrowUpRight size={13} weight="bold" />
                      </a>
                    )}
                  </div>

                  <div className="mt-5">
                    <RecapContent recapMarkdown={event.recapMarkdown} summary={event.summary} />
                  </div>

                  {event.photos.length > 0 && (
                    <div className="mt-6 border-t border-ink-dark/10 pt-5">
                      <p className="mb-3 font-mono text-xs font-semibold text-ink-dark">
                        Session photography ({event.photos.length})
                      </p>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
                        {event.photos.slice(0, 6).map((photo, idx) => {
                          const isApiMedia = photo.src.startsWith("/api/media/");
                          return (
                            <button
                              key={photo.id}
                              type="button"
                              onClick={(e) => {
                                lastPhotoTriggerRef.current = e.currentTarget;
                                setLightboxState({
                                  photos: event.photos,
                                  eventTitle: event.title,
                                  index: idx,
                                });
                              }}
                              aria-label={`Inspect photo: ${photo.caption}`}
                              className="group relative aspect-[4/3] cursor-pointer overflow-hidden rounded-[2px] border border-ink-dark/12 bg-day-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-500"
                            >
                              <Image
                                src={photo.src}
                                alt={photo.caption}
                                fill
                                sizes="(max-width: 640px) 50vw, 180px"
                                unoptimized={isApiMedia}
                                className="ev-thumb object-cover"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Lightbox for past session photos */}
      {lightboxState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${lightboxState.eventTitle} photograph viewer`}
          onClick={closeLightbox}
          className="fixed inset-0 z-50 flex items-center justify-center bg-night-950/90 p-4 backdrop-blur-sm sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-4xl flex-col items-center"
          >
            <div className="mb-3 flex w-full items-center justify-between font-mono text-xs text-ink-light-muted">
              <span>
                {lightboxState.eventTitle} · {lightboxState.index + 1} /{" "}
                {lightboxState.photos.length}
              </span>
              <button
                ref={closeLightboxBtnRef}
                type="button"
                onClick={closeLightbox}
                aria-label="Close photograph viewer"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] border border-ink-light/25 text-ink-light hover:border-gold-400 hover:text-gold-400"
              >
                <X size={18} />
              </button>
            </div>

            <div className="relative flex w-full items-center justify-center overflow-hidden rounded-[2px] bg-night-900">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightboxState.photos[lightboxState.index].src}
                alt={lightboxState.photos[lightboxState.index].caption}
                className="max-h-[70dvh] w-auto object-contain"
              />
              {lightboxState.photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxState((prev) =>
                        prev
                          ? {
                              ...prev,
                              index: (prev.index - 1 + prev.photos.length) % prev.photos.length,
                            }
                          : null
                      )
                    }
                    aria-label="Previous photograph"
                    className="absolute left-3 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] bg-night-950/80 text-ink-light hover:bg-gold-500 hover:text-night-950"
                  >
                    <ArrowLeft size={16} weight="bold" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxState((prev) =>
                        prev
                          ? { ...prev, index: (prev.index + 1) % prev.photos.length }
                          : null
                      )
                    }
                    aria-label="Next photograph"
                    className="absolute right-3 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] bg-night-950/80 text-ink-light hover:bg-gold-500 hover:text-night-950"
                  >
                    <ArrowRight size={16} weight="bold" />
                  </button>
                </>
              )}
            </div>

            <p className="mt-3 text-center text-sm text-ink-light">
              {lightboxState.photos[lightboxState.index].caption}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
