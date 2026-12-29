"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  CalendarBlank,
  CalendarPlus,
  Clock,
  MapPin,
  Ticket,
} from "@phosphor-icons/react";
import type { PublicEventDetail } from "@/lib/public-data";
import { formatShortDate } from "@/lib/date-utils";
import { KineticText } from "@/components/motion/KineticText";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";

function formatIstSlot(start: string | null, end: string | null): string | null {
  if (!start && !end) return null;
  if (start && end) return `${start} - ${end} IST`;
  if (start) return `${start} IST`;
  return null;
}

export function UpcomingSessionsBand({
  events,
}: {
  events: PublicEventDetail[];
}) {
  const featured = events.slice(0, 3);

  return (
    <Section
      id="upcoming-sessions"
      theme="day"
      surface="raised"
      className="border-t border-ink-dark/10"
    >
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="font-sans text-xs font-semibold tracking-[0.12em] text-cobalt-700 uppercase">
            Live Schedule
          </p>
          <KineticText
            as="h2"
            tone="day"
            text="Upcoming workshops and open labs"
            className="mt-2 text-4xl font-bold leading-[1.06] tracking-tight text-ink-dark sm:text-5xl"
          />
          <p className="mt-3 max-w-[58ch] text-base leading-relaxed text-ink-dark-muted">
            Hands-on sessions at CHRIST Pune Lavasa with instant calendar export and 1-click
            student seat reservations.
          </p>
        </div>

        <div className="shrink-0">
          <Button href="/events" variant="primary" tone="day">
            All workshops &amp; RSVP
            <ArrowUpRight size={14} weight="bold" />
          </Button>
        </div>
      </div>

      {featured.length === 0 ? (
        <div className="mt-10 rounded-[2px] border border-ink-dark/12 bg-day-white p-10 text-center">
          <p className="text-sm text-ink-dark-muted">
            Upcoming workshop dates are announced ahead of each campus module. View archived
            session recaps in the events directory.
          </p>
          <div className="mt-5">
            <Button href="/events" variant="secondary" tone="day">
              Open events directory
              <ArrowUpRight size={14} weight="bold" />
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((event, idx) => {
            const slot = formatIstSlot(event.startTime, event.endTime);
            const icsHref = event.eventDate
              ? `/api/events/${encodeURIComponent(event.slug || event.id)}/ics`
              : null;
            const eventHref = `/events?event=${encodeURIComponent(event.slug || event.id)}#${event.slug || event.id}`;
            const isOrphanAtMd = featured.length === 3 && idx === 2;

            return (
              <div
                key={event.id}
                className={isOrphanAtMd ? "md:col-span-2 lg:col-span-1" : ""}
              >
                <ScrollReveal variant="rise" delay={idx * 0.06} className="h-full">
                  <article className="flex h-full flex-col justify-between rounded-[2px] border border-ink-dark/12 bg-day-white p-6 transition-colors hover:border-night-950/40">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-[2px] border border-gold-500/35 bg-gold-500/12 px-2.5 py-0.5 font-sans text-[11px] font-semibold text-gold-700 uppercase">
                          {event.eventType}
                        </span>
                        {event.committeeCode && (
                          <Link
                            href={`/team?committee=${encodeURIComponent(event.committeeCode)}`}
                            className="font-mono text-[11px] font-semibold text-cobalt-700 hover:underline"
                          >
                            CAI | {event.committeeCode}
                          </Link>
                        )}
                      </div>

                      <h3 className="mt-4 text-xl font-bold leading-snug tracking-tight text-ink-dark">
                        <Link
                          href={eventHref}
                          className="transition-colors hover:text-cobalt-700"
                        >
                          {event.title}
                        </Link>
                      </h3>

                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-dark-muted">
                        {event.summary}
                      </p>

                      <div className="mt-4 space-y-1.5 font-mono text-xs text-ink-dark-muted">
                        <div className="flex items-center gap-2 text-ink-dark">
                          <CalendarBlank size={14} weight="bold" className="shrink-0 text-gold-700" />
                          <span>
                            {event.eventDate
                              ? formatShortDate(event.eventDate)
                              : "Date to be announced"}
                          </span>
                          {slot && (
                            <>
                              <span aria-hidden="true">·</span>
                              <Clock size={13} weight="bold" className="shrink-0 text-cobalt-700" />
                              <span>{slot}</span>
                            </>
                          )}
                        </div>
                        {event.venue && (
                          <div className="flex items-center gap-2">
                            <MapPin size={14} weight="bold" className="shrink-0 text-gold-700" />
                            <span className="truncate">{event.venue}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ink-dark/10 pt-4">
                      <Link
                        href={eventHref}
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-cobalt-700 hover:underline"
                      >
                        <Ticket size={14} weight="bold" />
                        {event.rsvpEnabled
                          ? event.isFull
                            ? "Session full"
                            : "Reserve seat"
                          : "Session details"}
                        <ArrowUpRight size={12} weight="bold" />
                      </Link>

                      {icsHref && (
                        <a
                          href={icsHref}
                          download
                          className="inline-flex items-center gap-1 rounded-[2px] border border-ink-dark/16 bg-day-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-ink-dark transition-colors hover:border-night-950"
                        >
                          <CalendarPlus size={13} weight="bold" className="text-cobalt-700" />
                          .ics
                        </a>
                      )}
                    </div>
                  </article>
                </ScrollReveal>
              </div>
            );
          })}
        </div>
      )}
    </Section>
  );
}
