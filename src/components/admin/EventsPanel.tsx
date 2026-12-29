"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarBlank,
  Check,
  DownloadSimple,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Users,
  X,
} from "@phosphor-icons/react";
import { formatShortDate } from "@/lib/date-utils";
import { adminFetch, ConfirmDeleteButton, type FlashFn } from "./admin-client";

interface CommitteeOption {
  id: string;
  code: string;
  name: string;
}

interface EventRow {
  id: string;
  slug: string | null;
  title: string;
  eventType: "workshop" | "seminar" | "outreach" | "ideathon";
  eventDate: string | null;
  startTime: string | null;
  endTime: string | null;
  venue: string | null;
  summary: string;
  committeeId: string | null;
  committeeCode: string | null;
  committeeName: string | null;
  rsvpEnabled: boolean;
  maxCapacity: number | null;
  rsvpCount: number;
  recapMarkdown: string | null;
  slidesUrl: string | null;
  published: boolean;
}

interface RsvpRow {
  id: string;
  eventId: string;
  fullName: string;
  email: string;
  registerNumber: string;
  department: string;
  status: "confirmed" | "cancelled";
  createdAt: string;
}

interface EventDraft {
  title: string;
  slug: string;
  eventType: "workshop" | "seminar" | "outreach" | "ideathon";
  eventDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  summary: string;
  committeeId: string;
  rsvpEnabled: boolean;
  maxCapacity: string;
  slidesUrl: string;
  recapMarkdown: string;
  published: boolean;
}

export function EventsPanel({
  flash,
  onDataChange,
}: {
  flash: FlashFn;
  onDataChange: () => void;
}) {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [committees, setCommittees] = useState<CommitteeOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  // Create form state
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [eventType, setEventType] = useState<
    "workshop" | "seminar" | "outreach" | "ideathon"
  >("workshop");
  const [eventDate, setEventDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [venue, setVenue] = useState("");
  const [summary, setSummary] = useState("");
  const [committeeId, setCommitteeId] = useState("");
  const [rsvpEnabled, setRsvpEnabled] = useState(true);
  const [maxCapacity, setMaxCapacity] = useState("45");
  const [slidesUrl, setSlidesUrl] = useState("");
  const [recapMarkdown, setRecapMarkdown] = useState("");
  const [published, setPublished] = useState(true);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EventDraft | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  // Attendee RSVPs Drawer/Modal state
  const [rsvpModalEvent, setRsvpModalEvent] = useState<EventRow | null>(null);
  const [rsvpList, setRsvpList] = useState<RsvpRow[]>([]);
  const [rsvpLoading, setRsvpLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      const [evRes, commRes] = await Promise.all([
        adminFetch("/api/admin/events"),
        adminFetch("/api/admin/committees"),
      ]);
      if (evRes.ok) setEvents((await evRes.json()).events ?? []);
      if (commRes.ok) setCommittees((await commRes.json()).committees ?? []);
    } catch {
      flash("err", "Network error while loading events.");
    } finally {
      setLoading(false);
    }
  }, [flash]);

  useEffect(() => {
    let active = true;
    Promise.all([
      adminFetch("/api/admin/events"),
      adminFetch("/api/admin/committees"),
    ])
      .then(async ([evRes, commRes]) => {
        if (!active) return;
        if (evRes.ok) setEvents((await evRes.json()).events ?? []);
        if (commRes.ok) setCommittees((await commRes.json()).committees ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!rsvpModalEvent) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setRsvpModalEvent(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rsvpModalEvent]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      if (typeFilter !== "all" && ev.eventType !== typeFilter) return false;
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        (ev.venue ?? "").toLowerCase().includes(q) ||
        ev.summary.toLowerCase().includes(q) ||
        (ev.committeeCode ?? "").toLowerCase().includes(q)
      );
    });
  }, [events, search, typeFilter]);

  async function createEvent(e: React.FormEvent) {
    e.preventDefault();
    if (rsvpEnabled && !eventDate.trim()) {
      flash("err", "Select an event date before enabling RSVP registration.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await adminFetch("/api/admin/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug: slug.trim() || null,
          eventType,
          eventDate: eventDate.trim() || null,
          startTime: startTime.trim() || null,
          endTime: endTime.trim() || null,
          venue: venue.trim() || null,
          summary,
          committeeId: committeeId || null,
          rsvpEnabled,
          maxCapacity: maxCapacity.trim() ? Number(maxCapacity) : null,
          slidesUrl: slidesUrl.trim() || null,
          recapMarkdown: recapMarkdown.trim() || null,
          published,
        }),
      });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Could not create event.");

      setTitle("");
      setSlug("");
      setEventDate("");
      setStartTime("");
      setEndTime("");
      setVenue("");
      setSummary("");
      setCommitteeId("");
      setRsvpEnabled(true);
      setMaxCapacity("45");
      setSlidesUrl("");
      setRecapMarkdown("");
      setPublished(true);
      await load();
      onDataChange();
      flash("ok", "Session saved to /events directory.");
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(ev: EventRow) {
    setEditingId(ev.id);
    setEditDraft({
      title: ev.title,
      slug: ev.slug ?? "",
      eventType: ev.eventType,
      eventDate: ev.eventDate ?? "",
      startTime: ev.startTime ?? "",
      endTime: ev.endTime ?? "",
      venue: ev.venue ?? "",
      summary: ev.summary,
      committeeId: ev.committeeId ?? "",
      rsvpEnabled: ev.rsvpEnabled,
      maxCapacity: ev.maxCapacity !== null ? String(ev.maxCapacity) : "",
      slidesUrl: ev.slidesUrl ?? "",
      recapMarkdown: ev.recapMarkdown ?? "",
      published: ev.published,
    });
  }

  async function saveEdit(id: string) {
    if (!editDraft) return;
    if (editDraft.rsvpEnabled && !editDraft.eventDate.trim()) {
      flash("err", "Select an event date before enabling RSVP registration.");
      return;
    }
    setSavingId(id);
    try {
      const res = await adminFetch(`/api/admin/events/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editDraft.title,
          slug: editDraft.slug.trim() || undefined,
          eventType: editDraft.eventType,
          eventDate: editDraft.eventDate.trim() || null,
          startTime: editDraft.startTime.trim() || null,
          endTime: editDraft.endTime.trim() || null,
          venue: editDraft.venue.trim() || null,
          summary: editDraft.summary,
          committeeId: editDraft.committeeId || null,
          rsvpEnabled: editDraft.rsvpEnabled,
          maxCapacity: editDraft.maxCapacity.trim()
            ? Number(editDraft.maxCapacity)
            : null,
          slidesUrl: editDraft.slidesUrl.trim() || null,
          recapMarkdown: editDraft.recapMarkdown.trim() || null,
          published: editDraft.published,
        }),
      });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Could not update event.");
      setEditingId(null);
      setEditDraft(null);
      await load();
      onDataChange();
      flash("ok", "Session updated.");
    } finally {
      setSavingId(null);
    }
  }

  async function togglePublish(ev: EventRow) {
    setSavingId(ev.id);
    try {
      const res = await adminFetch(`/api/admin/events/${ev.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: !ev.published }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return flash("err", data.error || "Could not update publish status.");
      }
      await load();
      onDataChange();
    } finally {
      setSavingId(null);
    }
  }

  async function removeEvent(id: string) {
    const res = await adminFetch(`/api/admin/events/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return flash("err", data.error || "Could not delete event.");
    }
    if (rsvpModalEvent?.id === id) setRsvpModalEvent(null);
    await load();
    onDataChange();
    flash("ok", "Session deleted.");
  }

  async function openRsvpDrawer(ev: EventRow) {
    setRsvpModalEvent(ev);
    setRsvpLoading(true);
    setRsvpList([]);
    try {
      const res = await adminFetch(`/api/admin/events/${ev.id}/rsvps`);
      const data = await res.json();
      if (!res.ok) {
        flash("err", data.error || "Could not load attendee RSVPs.");
        return;
      }
      setRsvpList(data.rsvps ?? []);
    } catch {
      flash("err", "Network error while loading RSVPs.");
    } finally {
      setRsvpLoading(false);
    }
  }

  async function updateRsvpStatus(
    eventId: string,
    rsvpId: string,
    nextStatus: "confirmed" | "cancelled"
  ) {
    const res = await adminFetch(`/api/admin/events/${eventId}/rsvps`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rsvpId, status: nextStatus }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return flash("err", data.error || "Could not update RSVP status.");
    }
    const refreshed = await adminFetch(`/api/admin/events/${eventId}/rsvps`);
    if (refreshed.ok) {
      const data = await refreshed.json();
      setRsvpList(data.rsvps ?? []);
    }
    await load();
    onDataChange();
  }

  async function removeRsvp(eventId: string, rsvpId: string) {
    const res = await adminFetch(
      `/api/admin/events/${eventId}/rsvps?rsvpId=${encodeURIComponent(rsvpId)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return flash("err", data.error || "Could not remove RSVP.");
    }
    setRsvpList((prev) => prev.filter((r) => r.id !== rsvpId));
    await load();
    onDataChange();
    flash("ok", "RSVP removed.");
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <form
        onSubmit={createEvent}
        className="space-y-4 border border-ink-light/12 bg-night-900 p-6 lg:col-span-5"
      >
        <h2 className="font-mono text-xs font-semibold tracking-[0.14em] text-gold-400 uppercase">
          Schedule Workshop or Session
        </h2>

        <div>
          <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
            Session Title *
          </label>
          <input
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Agentic AI Systems Lab: Multi-Step Workflows"
            className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Slug (optional)
            </label>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="auto-from-title"
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Session Type
            </label>
            <select
              value={eventType}
              onChange={(e) =>
                setEventType(
                  e.target.value as
                    | "workshop"
                    | "seminar"
                    | "outreach"
                    | "ideathon"
                )
              }
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            >
              <option value="workshop">Workshop</option>
              <option value="seminar">Seminar</option>
              <option value="outreach">Outreach</option>
              <option value="ideathon">Ideathon</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Date {rsvpEnabled ? "*" : "(optional)"}
            </label>
            <input
              type="date"
              required={rsvpEnabled}
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Start (IST)
            </label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              End (IST)
            </label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Venue
            </label>
            <input
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Block 4, Innovation Centre"
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Host Committee
            </label>
            <select
              value={committeeId}
              onChange={(e) => setCommitteeId(e.target.value)}
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            >
              <option value="">All Chapters</option>
              {committees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
            Session Summary *
          </label>
          <textarea
            required
            minLength={10}
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="mt-1.5 w-full border border-ink-light/20 bg-night-800 p-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 border border-ink-light/10 bg-night-800/40 p-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-light">
            <input
              type="checkbox"
              checked={rsvpEnabled}
              onChange={(e) => setRsvpEnabled(e.target.checked)}
            />
            Enable 1-Click Student RSVP
          </label>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Max Capacity (optional)
            </label>
            <input
              type="number"
              min={1}
              max={5000}
              value={maxCapacity}
              onChange={(e) => setMaxCapacity(e.target.value)}
              placeholder="Unlimited"
              className="mt-1 h-9 w-full border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
            Slide Deck URL (optional)
          </label>
          <input
            type="url"
            value={slidesUrl}
            onChange={(e) => setSlidesUrl(e.target.value)}
            placeholder="https://..."
            className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
            Post-Session Recap Markdown (optional)
          </label>
          <textarea
            rows={3}
            value={recapMarkdown}
            onChange={(e) => setRecapMarkdown(e.target.value)}
            placeholder="Key takeaways and links shown after the session concludes..."
            className="mt-1.5 w-full border border-ink-light/20 bg-night-800 p-3 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-light/85">
          <input
            type="checkbox"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
          />
          Publish on /events and homepage upcoming band
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 bg-gold-500 font-mono text-xs font-semibold tracking-[0.12em] text-night-950 uppercase transition-colors hover:bg-gold-400 disabled:opacity-50"
        >
          <Plus size={14} weight="bold" />
          {submitting ? "Saving Session..." : "Save Session"}
        </button>
      </form>

      <div className="space-y-4 lg:col-span-7">
        <div className="flex flex-wrap items-center gap-2 border border-ink-light/12 bg-night-900 p-3">
          <div className="relative min-w-[180px] flex-1">
            <MagnifyingGlass
              size={14}
              weight="bold"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-light-muted"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sessions or venues..."
              className="h-9 w-full border border-ink-light/20 bg-night-800 pr-3 pl-9 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter sessions by type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
          >
            <option value="all">All Types</option>
            <option value="workshop">Workshop</option>
            <option value="seminar">Seminar</option>
            <option value="outreach">Outreach</option>
            <option value="ideathon">Ideathon</option>
          </select>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse border border-ink-light/10 bg-night-900"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="border border-ink-light/12 bg-night-900 p-8 text-center text-sm text-ink-light-muted">
            No sessions match this filter yet.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((ev) =>
              editingId === ev.id && editDraft ? (
                <div
                  key={ev.id}
                  className="space-y-3 border border-gold-500/50 bg-night-900 p-5"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      aria-label="Edit session title"
                      value={editDraft.title}
                      onChange={(e) =>
                        setEditDraft((d) => (d ? { ...d, title: e.target.value } : d))
                      }
                      className="h-9 border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light"
                    />
                    <input
                      aria-label="Edit session slug"
                      value={editDraft.slug}
                      onChange={(e) =>
                        setEditDraft((d) => (d ? { ...d, slug: e.target.value } : d))
                      }
                      placeholder="session-slug"
                      className="h-9 border border-ink-light/20 bg-night-800 px-3 font-mono text-xs text-ink-light"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                    <select
                      aria-label="Edit session type"
                      value={editDraft.eventType}
                      onChange={(e) =>
                        setEditDraft((d) =>
                          d
                            ? {
                                ...d,
                                eventType: e.target.value as
                                  | "workshop"
                                  | "seminar"
                                  | "outreach"
                                  | "ideathon",
                              }
                            : d
                        )
                      }
                      className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                    >
                      <option value="workshop">Workshop</option>
                      <option value="seminar">Seminar</option>
                      <option value="outreach">Outreach</option>
                      <option value="ideathon">Ideathon</option>
                    </select>
                    <input
                      type="date"
                      aria-label="Edit event date"
                      value={editDraft.eventDate}
                      onChange={(e) =>
                        setEditDraft((d) =>
                          d ? { ...d, eventDate: e.target.value } : d
                        )
                      }
                      className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                    />
                    <input
                      type="time"
                      aria-label="Edit start time"
                      value={editDraft.startTime}
                      onChange={(e) =>
                        setEditDraft((d) =>
                          d ? { ...d, startTime: e.target.value } : d
                        )
                      }
                      className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                    />
                    <input
                      type="time"
                      aria-label="Edit end time"
                      value={editDraft.endTime}
                      onChange={(e) =>
                        setEditDraft((d) => (d ? { ...d, endTime: e.target.value } : d))
                      }
                      className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      aria-label="Edit venue"
                      value={editDraft.venue}
                      onChange={(e) =>
                        setEditDraft((d) => (d ? { ...d, venue: e.target.value } : d))
                      }
                      placeholder="Venue"
                      className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                    />
                    <select
                      aria-label="Edit host committee"
                      value={editDraft.committeeId}
                      onChange={(e) =>
                        setEditDraft((d) =>
                          d ? { ...d, committeeId: e.target.value } : d
                        )
                      }
                      className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                    >
                      <option value="">All Chapters</option>
                      {committees.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} - {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    aria-label="Edit session summary"
                    value={editDraft.summary}
                    onChange={(e) =>
                      setEditDraft((d) => (d ? { ...d, summary: e.target.value } : d))
                    }
                    className="w-full border border-ink-light/20 bg-night-800 p-2.5 text-xs text-ink-light"
                  />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <label className="flex cursor-pointer items-center gap-2 border border-ink-light/12 px-2.5 text-xs text-ink-light">
                      <input
                        type="checkbox"
                        checked={editDraft.rsvpEnabled}
                        onChange={(e) =>
                          setEditDraft((d) =>
                            d ? { ...d, rsvpEnabled: e.target.checked } : d
                          )
                        }
                      />
                      RSVP Open
                    </label>
                    <input
                      type="number"
                      min={1}
                      aria-label="Edit max capacity"
                      value={editDraft.maxCapacity}
                      onChange={(e) =>
                        setEditDraft((d) =>
                          d ? { ...d, maxCapacity: e.target.value } : d
                        )
                      }
                      placeholder="Max capacity"
                      className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                    />
                    <input
                      aria-label="Edit slides URL"
                      value={editDraft.slidesUrl}
                      onChange={(e) =>
                        setEditDraft((d) =>
                          d ? { ...d, slidesUrl: e.target.value } : d
                        )
                      }
                      placeholder="Slides URL"
                      className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                    />
                  </div>
                  <textarea
                    rows={3}
                    aria-label="Edit recap markdown"
                    value={editDraft.recapMarkdown}
                    onChange={(e) =>
                      setEditDraft((d) =>
                        d ? { ...d, recapMarkdown: e.target.value } : d
                      )
                    }
                    placeholder="Post-session recap markdown..."
                    className="w-full border border-ink-light/20 bg-night-800 p-2.5 text-xs text-ink-light"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex cursor-pointer items-center gap-1.5 text-xs text-ink-light-muted">
                      <input
                        type="checkbox"
                        checked={editDraft.published}
                        onChange={(e) =>
                          setEditDraft((d) =>
                            d ? { ...d, published: e.target.checked } : d
                          )
                        }
                      />
                      Published
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={savingId === ev.id}
                        onClick={() => saveEdit(ev.id)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 bg-gold-500 px-3 font-mono text-[10px] font-bold text-night-950 uppercase disabled:opacity-50"
                      >
                        <Check size={12} weight="bold" />
                        Save Session
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft(null);
                        }}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 border border-ink-light/20 px-3 font-mono text-[10px] text-ink-light-muted uppercase"
                      >
                        <X size={12} weight="bold" />
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  key={ev.id}
                  className="flex flex-col justify-between gap-4 border border-ink-light/12 bg-night-900 p-5"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                          {ev.eventType}
                          {ev.committeeCode ? ` · ${ev.committeeCode}` : ""}
                        </span>
                        <span className="border border-ink-light/15 px-2 py-0.5 font-mono text-[10px] text-ink-light-muted uppercase">
                          {ev.eventDate ? formatShortDate(ev.eventDate) : "Date TBA"}
                          {ev.startTime ? ` · ${ev.startTime}` : ""}
                        </span>
                        {ev.rsvpEnabled && (
                          <span className="border border-cobalt-500/40 bg-cobalt-500/15 px-2 py-0.5 font-mono text-[10px] text-ink-light uppercase">
                            RSVP: {ev.rsvpCount}
                            {ev.maxCapacity ? ` / ${ev.maxCapacity}` : ""}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-ink-light">
                        {ev.title}
                      </h3>
                      {ev.venue && (
                        <p className="font-mono text-[11px] text-ink-light/75">
                          Venue: {ev.venue}
                        </p>
                      )}
                      <p className="text-xs text-ink-light-muted">{ev.summary}</p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openRsvpDrawer(ev)}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-gold-500/60 bg-gold-500/10 px-3 font-mono text-[10px] font-semibold text-gold-400 uppercase transition-colors hover:bg-gold-500 hover:text-night-950"
                      >
                        <Users size={13} weight="bold" />
                        RSVPs ({ev.rsvpCount})
                      </button>
                      {ev.published && ev.eventDate && (
                        <a
                          href={`/api/events/${ev.slug || ev.id}/ics`}
                          className="inline-flex h-9 items-center gap-1 border border-ink-light/20 px-2.5 font-mono text-[10px] text-ink-light-muted uppercase hover:border-gold-500 hover:text-gold-400"
                        >
                          <CalendarBlank size={13} />
                          .ics
                        </a>
                      )}
                      <button
                        type="button"
                        disabled={savingId === ev.id}
                        onClick={() => togglePublish(ev)}
                        className={`h-9 cursor-pointer border px-3 font-mono text-[10px] uppercase ${
                          ev.published
                            ? "border-ok-light/50 text-ok-light"
                            : "border-ink-light/20 text-ink-light/60"
                        }`}
                      >
                        {ev.published ? "Published" : "Draft"}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(ev)}
                        aria-label={`Edit ${ev.title}`}
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-ink-light/20 text-ink-light/80 hover:border-gold-500 hover:text-gold-400"
                      >
                        <PencilSimple size={15} />
                      </button>
                      <ConfirmDeleteButton
                        label={`Delete session ${ev.title}`}
                        onConfirm={() => removeEvent(ev.id)}
                      />
                    </div>
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </div>

      {/* Attendee RSVPs Drawer / Modal */}
      {rsvpModalEvent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Attendee RSVPs for ${rsvpModalEvent.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setRsvpModalEvent(null);
          }}
          className="fixed inset-0 z-50 flex justify-end bg-night-950/80 backdrop-blur-xs"
        >
          <div className="flex h-full w-full max-w-2xl flex-col border-l border-gold-500/40 bg-night-900 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-ink-light/12 px-6 py-4">
              <div className="min-w-0">
                <p className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                  Attendee RSVPs ·{" "}
                  {rsvpModalEvent.eventDate
                    ? formatShortDate(rsvpModalEvent.eventDate)
                    : "Date TBA"}
                </p>
                <h3 className="mt-1 truncate font-display text-lg font-bold text-ink-light">
                  {rsvpModalEvent.title}
                </h3>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={`/api/admin/events/${rsvpModalEvent.id}/rsvps?format=csv`}
                  download
                  className="inline-flex h-9 items-center gap-1.5 border border-gold-500/60 bg-gold-500/15 px-3 font-mono text-[10px] font-semibold text-gold-400 uppercase hover:bg-gold-500 hover:text-night-950"
                >
                  <DownloadSimple size={14} weight="bold" />
                  Export CSV
                </a>
                <button
                  type="button"
                  aria-label="Close RSVPs drawer"
                  onClick={() => setRsvpModalEvent(null)}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-ink-light/20 text-ink-light/80 hover:border-gold-500"
                >
                  <X size={16} weight="bold" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {rsvpLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-14 animate-pulse border border-ink-light/10 bg-night-800"
                    />
                  ))}
                </div>
              ) : rsvpList.length === 0 ? (
                <div className="border border-ink-light/12 bg-night-800/50 p-8 text-center text-sm text-ink-light-muted">
                  No student RSVPs recorded for this session yet.
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="font-mono text-[11px] text-ink-light-muted uppercase">
                    {rsvpList.filter((r) => r.status === "confirmed").length} confirmed
                    {rsvpModalEvent.maxCapacity
                      ? ` / ${rsvpModalEvent.maxCapacity} seats`
                      : ""}
                  </p>
                  <div className="divide-y divide-ink-light/10 border border-ink-light/12 bg-night-800/40">
                    {rsvpList.map((r) => (
                      <div
                        key={r.id}
                        className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-ink-light">
                              {r.fullName}
                            </p>
                            <span
                              className={`border px-1.5 py-0.5 font-mono text-[9px] uppercase ${
                                r.status === "confirmed"
                                  ? "border-ok-light/50 text-ok-light"
                                  : "border-err-light/40 text-err-light"
                              }`}
                            >
                              {r.status}
                            </span>
                          </div>
                          <p className="font-mono text-[11px] text-ink-light-muted">
                            {r.email}
                          </p>
                          <p className="text-xs text-ink-light/70">
                            {[r.registerNumber, r.department]
                              .filter(Boolean)
                              .join(" · ") || "Student attendee"}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateRsvpStatus(
                                rsvpModalEvent.id,
                                r.id,
                                r.status === "confirmed" ? "cancelled" : "confirmed"
                              )
                            }
                            className="h-7 cursor-pointer border border-ink-light/20 px-2 font-mono text-[10px] text-ink-light-muted uppercase hover:border-gold-500 hover:text-gold-400"
                          >
                            {r.status === "confirmed" ? "Cancel" : "Restore"}
                          </button>
                          <ConfirmDeleteButton
                            compact
                            label={`Delete RSVP for ${r.fullName}`}
                            onConfirm={() => removeRsvp(rsvpModalEvent.id, r.id)}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
