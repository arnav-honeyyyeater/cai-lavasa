"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowLeft, ArrowRight, X, Images } from "@phosphor-icons/react";
import { KineticText } from "@/components/motion/KineticText";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";
import { EASE_OUT } from "@/lib/intro-phase";
import { acquireScrollLock } from "@/lib/smooth-scroll";

gsap.registerPlugin(ScrollTrigger);

export interface PublicPhoto {
  id: string;
  eventId: string | null;
  eventTitle: string | null;
  src: string;
  caption: string;
  tag: string;
  aspect: string;
}

export interface PublicEventInfo {
  id: string;
  title: string;
  eventDate: string | null;
  venue: string | null;
  summary: string;
}

interface EventGallerySectionProps {
  photos: PublicPhoto[];
  events: PublicEventInfo[];
}

function formatEventDate(raw: string | null): string {
  if (!raw) return "Date to be announced";
  try {
    return new Date(raw).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return raw;
  }
}

/**
 * Leonardo.ai + Lusion-inspired Event Photography Showcase on Daylight theme:
 * - Full-width pill bar with animated sliding gold indicator over night-navy track
 * - Staggered clip-up gallery reveals + .ev-thumb zoom + subtle scroll vertical depth
 * - Animated Lightbox with Esc, Left/Right, and focus return
 */
export function EventGallerySection({ photos, events }: EventGallerySectionProps) {
  const reduced = useReducedMotion();

  const eventFilters = useMemo(() => {
    const withPhotos = events.filter((ev) => photos.some((p) => p.eventId === ev.id));
    if (withPhotos.length > 1) {
      return [
        { key: "all", label: "All events" },
        ...withPhotos.map((ev) => ({ key: ev.id, label: ev.title })),
      ];
    }
    const scenes = Array.from(new Set(photos.map((p) => p.tag)));
    return [
      { key: "all", label: "All frames" },
      ...scenes.map((tag) => ({ key: `tag:${tag}`, label: tag })),
    ];
  }, [events, photos]);

  const [activeKey, setActiveKey] = useState("all");
  const [showAll, setShowAll] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const tablistRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const didMountRef = useRef(false);
  const [pillStyle, setPillStyle] = useState({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false,
  });

  const filtered = useMemo(() => {
    if (activeKey === "all") return photos;
    if (activeKey.startsWith("tag:")) {
      const tag = activeKey.slice(4);
      return photos.filter((p) => p.tag === tag);
    }
    return photos.filter((p) => p.eventId === activeKey);
  }, [photos, activeKey]);

  const displayed = showAll ? filtered : filtered.slice(0, 6);
  const featuredEvent =
    events.find((e) => e.id === activeKey) ??
    events.find((e) => photos.some((p) => p.eventId === e.id)) ??
    events[0];

  useEffect(() => {
    const idx = eventFilters.findIndex((f) => f.key === activeKey);
    const btn = tabRefs.current[idx];
    const tablist = tablistRef.current;
    if (!btn) return;

    const updatePill = () => {
      setPillStyle({
        left: btn.offsetLeft,
        top: btn.offsetTop,
        width: btn.offsetWidth,
        height: btn.offsetHeight,
        ready: true,
      });
    };

    updatePill();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updatePill);
      return () => window.removeEventListener("resize", updatePill);
    }

    const observer = new ResizeObserver(updatePill);
    if (tablist) observer.observe(tablist);
    observer.observe(btn);
    return () => observer.disconnect();
  }, [activeKey, eventFilters]);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const id = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(id);
  }, [activeKey, showAll]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const releaseLock = acquireScrollLock("gallery-lightbox");
    closeBtnRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIdx(null);
        lastTriggerRef.current?.focus();
      }
      if (e.key === "ArrowRight") {
        setLightboxIdx((i) => (i === null ? null : (i + 1) % filtered.length));
      }
      if (e.key === "ArrowLeft") {
        setLightboxIdx((i) => (i === null ? null : (i - 1 + filtered.length) % filtered.length));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      releaseLock();
      window.removeEventListener("keydown", onKey);
    };
  }, [lightboxIdx, filtered.length]);

  const closeLightbox = () => {
    setLightboxIdx(null);
    lastTriggerRef.current?.focus();
  };

  const activePhoto = lightboxIdx !== null ? filtered[lightboxIdx] : null;

  return (
    <Section id="events" theme="day" surface="base" className="border-t border-ink-dark/10">
      <div className="max-w-2xl">
        <KineticText
          as="h2"
          tone="day"
          text="Field notes and event photography"
          className="text-4xl font-bold leading-[1.06] tracking-tight text-ink-dark sm:text-5xl"
        />
        <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-ink-dark-muted">
          Documentary frames from the Coimbatore VidyalAI school awareness drive and campus
          sessions. Select any photograph to inspect full resolution.
        </p>
      </div>

      {featuredEvent && (
        <div className="mt-8 flex flex-col justify-between gap-4 border-y border-ink-dark/12 py-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-ink-dark">{featuredEvent.title}</p>
            <p className="mt-0.5 font-mono text-xs text-ink-dark-muted">
              {formatEventDate(featuredEvent.eventDate)} · {featuredEvent.venue || "CHRIST Lavasa"}
            </p>
          </div>
          <p className="font-mono text-xs font-medium text-gold-700">
            {filtered.length} {filtered.length === 1 ? "photograph" : "photographs"}
          </p>
        </div>
      )}

      {/* Architectural segmented filter bar */}
      <div className="mt-8 mb-10 w-full overflow-x-hidden rounded-[2px] border border-ink-dark/14 bg-day-100 p-1">
        <div
          ref={tablistRef}
          role="tablist"
          aria-label="Filter event photographs"
          className="relative flex flex-wrap items-center gap-1 sm:flex-nowrap sm:justify-between"
        >
          {pillStyle.ready && (
            <div
              aria-hidden="true"
              style={{
                transform: `translate3d(${pillStyle.left}px, ${pillStyle.top}px, 0)`,
                width: `${pillStyle.width}px`,
                height: `${pillStyle.height}px`,
              }}
              className="pointer-events-none absolute top-0 left-0 rounded-[2px] bg-night-950 transition-all duration-300 ease-out"
            />
          )}
          {eventFilters.map((filter, idx) => {
            const selected = activeKey === filter.key;
            return (
              <button
                key={filter.key}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setActiveKey(filter.key);
                  setShowAll(false);
                }}
                className={`relative z-10 flex-auto cursor-pointer rounded-[2px] px-3 py-2 text-[11px] font-semibold tracking-[0.04em] whitespace-nowrap transition-colors duration-300 sm:flex-1 sm:px-4 sm:py-2.5 sm:text-xs ${
                  selected ? "text-ink-light" : "text-ink-dark-muted hover:text-ink-dark"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
      </div>

      {displayed.length === 0 ? (
        <div className="rounded-[2px] border border-ink-dark/12 bg-day-white p-12 text-center">
          <Images size={28} className="mx-auto text-gold-700" />
          <p className="mt-3 text-sm text-ink-dark-muted">
            No event photographs have been published in this view yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
          {displayed.map((photo, index) => {
            const isApiMedia = photo.src.startsWith("/api/media/");
            const isLeadFrame = activeKey === "all" && displayed.length >= 4 && index === 0;
            return (
              <div
                key={`${activeKey}-${photo.id}`}
                className={isLeadFrame ? "sm:col-span-2 xl:col-span-2" : ""}
              >
                <ScrollReveal variant="clip-up" delay={(index % 3) * 0.06}>
                  <figure className="group flex flex-col">
                    <button
                      type="button"
                      onClick={(e) => {
                        lastTriggerRef.current = e.currentTarget;
                        setLightboxIdx(index);
                      }}
                      className={`relative w-full cursor-pointer overflow-hidden rounded-[2px] border border-ink-dark/10 bg-day-100 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt-500 ${
                        isLeadFrame ? "aspect-[16/10]" : "aspect-[4/3]"
                      }`}
                    >
                      <Image
                        src={photo.src}
                        alt={photo.caption}
                        fill
                        sizes={
                          isLeadFrame
                            ? "(max-width: 640px) 100vw, (max-width: 1280px) 100vw, 66vw"
                            : "(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                        }
                        unoptimized={isApiMedia}
                        className="ev-thumb object-cover"
                      />
                    </button>
                    <figcaption className="mt-3 flex items-baseline justify-between gap-4 text-sm leading-snug text-ink-dark">
                      <span className="flex min-w-0 items-baseline gap-2.5">
                        <span className="shrink-0 font-mono text-[11px] font-semibold text-gold-700">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="text-ink-dark">{photo.caption}</span>
                      </span>
                      <span className="shrink-0 rounded-[2px] border border-ink-dark/12 bg-day-white px-2 py-0.5 font-mono text-[10px] font-medium text-ink-dark-muted">
                        {photo.tag}
                      </span>
                    </figcaption>
                  </figure>
                </ScrollReveal>
              </div>
            );
          })}
        </div>
      )}

      {filtered.length > 6 && (
        <div className="mt-8 flex justify-center">
          <Button variant="secondary" tone="day" onClick={() => setShowAll((s) => !s)}>
            {showAll ? "Show featured 6 frames" : `View all ${filtered.length} photographs`}
          </Button>
        </div>
      )}

      <AnimatePresence>
        {activePhoto && lightboxIdx !== null && (
          <motion.div
            key="gallery-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE_OUT }}
            role="dialog"
            aria-modal="true"
            aria-label="Event photograph viewer"
            onClick={closeLightbox}
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-night-950/92 p-4 backdrop-blur-md sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[90dvh] w-full max-w-5xl flex-col items-center"
            >
              <div className="mb-3 flex w-full items-center justify-between font-mono text-xs text-ink-light-muted">
                <span>
                  {activePhoto.eventTitle || "VidyalAI Outreach"} · {lightboxIdx + 1} /{" "}
                  {filtered.length}
                </span>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={closeLightbox}
                  aria-label="Close photograph viewer"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] border border-ink-light/25 text-ink-light hover:border-gold-400 hover:text-gold-400"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="relative flex w-full items-center justify-center overflow-hidden rounded-[2px] bg-night-900">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={activePhoto.id}
                    src={activePhoto.src}
                    alt={activePhoto.caption}
                    initial={reduced ? false : { opacity: 0, scale: 0.985 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduced ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.22, ease: EASE_OUT }}
                    className="max-h-[72dvh] w-auto object-contain"
                  />
                </AnimatePresence>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx((lightboxIdx - 1 + filtered.length) % filtered.length)
                  }
                  aria-label="Previous photograph"
                  className="absolute left-3 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[2px] bg-night-950/80 text-ink-light transition-colors hover:bg-gold-500 hover:text-night-950"
                >
                  <ArrowLeft size={18} weight="bold" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx((lightboxIdx + 1) % filtered.length)}
                  aria-label="Next photograph"
                  className="absolute right-3 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[2px] bg-night-950/80 text-ink-light transition-colors hover:bg-gold-500 hover:text-night-950"
                >
                  <ArrowRight size={18} weight="bold" />
                </button>
              </div>

              <p className="mt-4 text-center text-sm text-ink-light">{activePhoto.caption}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Section>
  );
}
