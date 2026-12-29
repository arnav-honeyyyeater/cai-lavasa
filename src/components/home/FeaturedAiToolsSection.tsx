"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from "@phosphor-icons/react";
import {
  AI_TOOLS,
  FEATURED_RECOMMENDED_TOOLS,
  type AiToolCategory,
  type AiToolItem,
} from "@/content/ai-tools";
import { AiToolLogo } from "@/components/tools/AiToolLogo";
import { KineticText } from "@/components/motion/KineticText";
import { Button } from "@/components/ui/Button";
import { EASE_OUT } from "@/lib/intro-phase";

const AUTO_SWAP_MS = 6000;
const CARDS_PER_PAGE = 3;

const HOME_FILTER_CATEGORIES: readonly AiToolCategory[] = [
  "Coding & Software Development",
  "Conversational AI & Assistants",
  "Image Generation & Editing",
  "Video Generation & Editing",
  "Voice, Audio & Music",
];

const SHORT_CATEGORY_LABELS: Partial<Record<AiToolCategory, string>> = {
  "Coding & Software Development": "Coding",
  "Conversational AI & Assistants": "Conversational AI",
  "Image Generation & Editing": "Image Generation",
  "Video Generation & Editing": "Video Generation",
  "Voice, Audio & Music": "Voice & Audio",
  "Research & Academic Learning": "Research",
  "Productivity & Content Writing": "Productivity",
  "Presentations & Graphic Design": "Design",
  "AI Agents & Automation": "Agents & Automation",
  "Data Analysis & Visualization": "Data & Analytics",
  "Website & App Development": "Web & App Dev",
  "Open-Source & Open-Weight Models": "Open-Weight Models",
  "Open-Source Developer Resources": "Open-Source Dev",
  "Local AI & Model Hosting": "Local AI",
  "AI APIs & Cloud Platforms": "APIs & Cloud",
  "Education & Learning": "Education",
  "AI News & Benchmarks": "Benchmarks",
};

const emptySubscribe = () => () => {};
const subscribeVisibility = (onChange: () => void) => {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
};
const getTabHidden = () => (typeof document === "undefined" ? false : document.hidden);
const getTabHiddenServer = () => false;

function getCategoryBadgeTone(accent: AiToolItem["accent"]): string {
  if (accent === "cobalt") {
    return "bg-cobalt-500/12 text-cobalt-700 border-cobalt-500/25";
  }
  if (accent === "gold") {
    return "bg-gold-500/15 text-gold-700 border-gold-500/30";
  }
  return "bg-night-950/8 text-ink-dark border-ink-dark/18";
}

function getAccentBarTone(accent: AiToolItem["accent"]): string {
  if (accent === "cobalt") return "bg-cobalt-500";
  if (accent === "gold") return "bg-gold-500";
  return "bg-night-950";
}

function CategoryIcon({ category }: { category: "All" | AiToolCategory }) {
  if (category === "All") {
    return (
      <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="2" y="2" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4" />
        <rect x="9" y="2" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4" />
        <rect x="2" y="9" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4" />
        <rect x="9" y="9" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  if (category === "Coding & Software Development") {
    return (
      <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5M9 3.5 7 12.5"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (category === "Conversational AI & Assistants") {
    return (
      <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M3 4.2A1.7 1.7 0 0 1 4.7 2.5h6.6A1.7 1.7 0 0 1 13 4.2v5.1A1.7 1.7 0 0 1 11.3 11H6.6L3.5 13.5V11H4.7A1.7 1.7 0 0 1 3 9.3V4.2Z"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (category === "Image Generation & Editing") {
    return (
      <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="2.2" y="2.8" width="11.6" height="10.4" rx="1.4" stroke="currentColor" strokeWidth="1.35" />
        <circle cx="5.6" cy="6.1" r="1.1" fill="currentColor" />
        <path
          d="m3.5 11.5 3.1-3.1 2.2 2.1 2-2.2 3 3.2"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (category === "Video Generation & Editing") {
    return (
      <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="2" y="3.2" width="12" height="9.6" rx="1.4" stroke="currentColor" strokeWidth="1.35" />
        <path d="m6.5 5.8 4 2.2-4 2.2V5.8Z" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3 8v0M5.5 5.5v5M8 3.5v9M10.5 5.5v5M13 8v0"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function FeaturedAiToolsSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const reducedMotion = mounted && Boolean(prefersReducedMotion);

  const [selectedCategory, setSelectedCategory] = useState<"All" | AiToolCategory>("All");
  const [pageIndex, setPageIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverOrFocusPaused, setHoverOrFocusPaused] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const isTabHidden = useSyncExternalStore(
    subscribeVisibility,
    getTabHidden,
    getTabHiddenServer
  );

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => setIsInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = new Map<AiToolCategory, number>();
    for (const tool of AI_TOOLS) {
      counts.set(tool.category, (counts.get(tool.category) ?? 0) + 1);
    }
    return counts;
  }, []);

  const activePool = useMemo(() => {
    if (selectedCategory === "All") {
      const extras = AI_TOOLS.filter(
        (tool) =>
          tool.id === "cursor" ||
          tool.id === "midjourney" ||
          FEATURED_RECOMMENDED_TOOLS.some((f) => f.id === tool.id)
      );
      const unique = Array.from(new Map(extras.map((t) => [t.id, t])).values());
      return unique.slice(0, 9);
    }
    return AI_TOOLS.filter((tool) => tool.category === selectedCategory);
  }, [selectedCategory]);

  const totalPages = Math.max(1, Math.ceil(activePool.length / CARDS_PER_PAGE));
  const safePageIndex = pageIndex % totalPages;

  const visibleTools = useMemo(() => {
    const start = safePageIndex * CARDS_PER_PAGE;
    const slice = activePool.slice(start, start + CARDS_PER_PAGE);
    if (slice.length === CARDS_PER_PAGE || activePool.length <= CARDS_PER_PAGE) {
      return slice;
    }
    const needed = CARDS_PER_PAGE - slice.length;
    return [...slice, ...activePool.slice(0, needed)];
  }, [activePool, safePageIndex]);

  const goToNext = useCallback(() => {
    setPageIndex((prev) => (prev + 1) % totalPages);
  }, [totalPages]);

  const goToPrev = useCallback(() => {
    setPageIndex((prev) => (prev - 1 + totalPages) % totalPages);
  }, [totalPages]);

  const autoPlayActive =
    !reducedMotion &&
    !userPaused &&
    !hoverOrFocusPaused &&
    isInView &&
    !isTabHidden &&
    totalPages > 1;

  useEffect(() => {
    if (!autoPlayActive) return;
    const timer = window.setInterval(() => {
      setPageIndex((prev) => (prev + 1) % totalPages);
    }, AUTO_SWAP_MS);
    return () => window.clearInterval(timer);
  }, [autoPlayActive, totalPages]);

  const handleCategoryChange = (cat: "All" | AiToolCategory) => {
    setSelectedCategory(cat);
    setPageIndex(0);
  };

  return (
    <section
      id="ai-tools"
      ref={sectionRef}
      data-theme="day"
      aria-labelledby="featured-ai-tools-heading"
      className="relative overflow-hidden border-t border-ink-dark/10 bg-day-white py-20 text-ink-dark sm:py-24"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
        {/* Header row */}
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <KineticText
              as="h2"
              tone="day"
              text="Featured AI Tools"
              className="text-4xl font-bold leading-[1.06] tracking-tight text-ink-dark sm:text-5xl"
            />
            <p className="mt-3 max-w-[58ch] text-base leading-relaxed text-ink-dark-muted">
              Curated models, developer platforms, and creative utilities mapped inside the CAI AI
              Atlas across research, coding, image, video, and audio workflows.
            </p>
          </div>

          <div className="shrink-0">
            <Button href="/tools" variant="primary" tone="day">
              Explore AI Atlas
              <ArrowUpRight size={14} weight="bold" />
            </Button>
          </div>
        </div>

        {/* Architectural category filter tabs */}
        <div
          role="tablist"
          aria-label="Filter featured AI tools by category"
          className="mt-8 flex flex-wrap items-center gap-2 border-b border-ink-dark/10 pb-6"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === "All"}
            onClick={() => handleCategoryChange("All")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-[2px] border px-3.5 py-2 text-xs font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-500 ${
              selectedCategory === "All"
                ? "border-night-950 bg-night-950 text-ink-light"
                : "border-ink-dark/14 bg-day-50 text-ink-dark hover:border-night-950/40 hover:bg-day-100"
            }`}
          >
            <CategoryIcon category="All" />
            <span>Featured</span>
            <span
              className={`font-mono text-[11px] ${
                selectedCategory === "All" ? "text-gold-400" : "text-ink-dark-muted"
              }`}
            >
              {AI_TOOLS.length}
            </span>
          </button>

          {HOME_FILTER_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            const count = categoryCounts.get(category) ?? 0;
            const shortLabel = SHORT_CATEGORY_LABELS[category] ?? category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleCategoryChange(category)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-[2px] border px-3.5 py-2 text-xs font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-500 ${
                  active
                    ? "border-night-950 bg-night-950 text-ink-light"
                    : "border-ink-dark/14 bg-day-50 text-ink-dark hover:border-night-950/40 hover:bg-day-100"
                }`}
              >
                <CategoryIcon category={category} />
                <span>{shortLabel}</span>
                <span
                  className={`font-mono text-[11px] ${
                    active ? "text-gold-400" : "text-ink-dark-muted"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

          <Link
            href="/tools"
            className="inline-flex items-center gap-1.5 rounded-[2px] border border-gold-500/45 bg-day-white px-3.5 py-2 text-xs font-semibold text-gold-700 transition-colors duration-200 hover:border-gold-700 hover:bg-gold-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-500"
          >
            <span>All {AI_TOOLS.length} tools</span>
            <ArrowUpRight size={13} weight="bold" />
          </Link>
        </div>

        {/* Carousel region with calm pause-on-hover/focus behavior */}
        <div
          className="mt-8"
          onPointerEnter={() => setHoverOrFocusPaused(true)}
          onPointerLeave={() => setHoverOrFocusPaused(false)}
          onFocusCapture={() => setHoverOrFocusPaused(true)}
          onBlurCapture={() => setHoverOrFocusPaused(false)}
        >
          <div className="overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${selectedCategory}-${safePageIndex}`}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reducedMotion ? { opacity: 1 } : { opacity: 0, x: -24 }}
                transition={{
                  duration: reducedMotion ? 0 : 0.34,
                  ease: EASE_OUT,
                }}
                className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
              >
                {visibleTools.map((tool, cardIdx) => {
                  const categoryLabel =
                    SHORT_CATEGORY_LABELS[tool.category] ?? tool.category;
                  const isOrphanAtMd = visibleTools.length === 3 && cardIdx === 2;
                  return (
                    <article
                      key={tool.id}
                      className={`group relative flex flex-col justify-between overflow-hidden rounded-[2px] border border-ink-dark/14 bg-day-white p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-night-950/45 hover:shadow-[0_12px_28px_rgba(10,21,48,0.08)] ${
                        isOrphanAtMd ? "md:col-span-2 lg:col-span-1" : ""
                      }`}
                    >
                      {/* Crisp 2px top accent rule */}
                      <div
                        aria-hidden="true"
                        className={`absolute inset-x-0 top-0 h-[2px] ${getAccentBarTone(tool.accent)}`}
                      />

                      <div>
                        {/* Category badge */}
                        <span
                          className={`inline-flex items-center rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-semibold ${getCategoryBadgeTone(
                            tool.accent
                          )}`}
                        >
                          {categoryLabel}
                        </span>

                        {/* Logo plinth + Name + Maker */}
                        <div className="mt-5 flex items-start gap-4">
                          <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-[2px] border border-ink-dark/12 bg-day-50 p-2">
                            <AiToolLogo
                              id={tool.id}
                              name={tool.name}
                              url={tool.url}
                              className="h-8 w-8"
                            />
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate text-xl font-bold tracking-tight text-ink-dark">
                              {tool.name}
                            </h3>
                            <p className="mt-0.5 truncate text-sm text-ink-dark-muted">
                              {tool.maker}
                            </p>
                          </div>
                        </div>

                        {/* Description */}
                        <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-ink-dark-muted">
                          {tool.description}
                        </p>

                        {/* Highlight tags */}
                        <div className="mt-5 flex flex-wrap gap-2">
                          {tool.highlights.slice(0, 3).map((highlight) => (
                            <span
                              key={highlight}
                              className="inline-flex items-center rounded-[2px] border border-ink-dark/12 bg-day-50 px-2.5 py-1 text-xs font-medium text-ink-dark"
                            >
                              {highlight}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Footer */}
                      <div className="mt-6 flex items-center justify-between border-t border-ink-dark/10 pt-4">
                        <Link
                          href={`/tools?tool=${encodeURIComponent(tool.id)}`}
                          className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-cobalt-700 transition-colors hover:text-night-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-500"
                        >
                          <span>Inspect tool</span>
                          <ArrowUpRight
                            size={13}
                            weight="bold"
                            className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          />
                        </Link>
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-ink-dark-muted">
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-gold-500"
                          />
                          <span>{tool.pricing}</span>
                        </span>
                      </div>
                    </article>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Inline accessible carousel control bar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-ink-dark/10 pt-4">
            <div className="flex items-center gap-4">
              <span className="font-mono text-xs font-medium text-ink-dark-muted">
                {String(safePageIndex + 1).padStart(2, "0")} /{" "}
                {String(totalPages).padStart(2, "0")}
              </span>
              <div
                className="flex items-center gap-1.5"
                role="tablist"
                aria-label="Featured AI tools pages"
              >
                {Array.from({ length: totalPages }).map((_, idx) => {
                  const isActive = idx === safePageIndex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Page ${idx + 1} of ${totalPages}`}
                      onClick={() => setPageIndex(idx)}
                      className={`h-[4px] cursor-pointer transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-500 ${
                        isActive
                          ? "w-10 bg-night-950"
                          : "w-5 bg-ink-dark/20 hover:bg-ink-dark/45"
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {totalPages > 1 && !reducedMotion && (
                <button
                  type="button"
                  onClick={() => setUserPaused((p) => !p)}
                  aria-pressed={userPaused}
                  aria-label={userPaused ? "Resume auto-rotation" : "Pause auto-rotation"}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[2px] border border-ink-dark/18 bg-day-50 px-3 font-mono text-xs font-medium text-ink-dark transition-colors hover:border-night-950 hover:bg-day-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-500"
                >
                  {userPaused ? (
                    <>
                      <Play size={13} weight="fill" />
                      <span>Play</span>
                    </>
                  ) : (
                    <>
                      <Pause size={13} weight="fill" />
                      <span>Pause</span>
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={goToPrev}
                disabled={totalPages <= 1}
                aria-label="Previous AI tools"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] border border-ink-dark/18 bg-day-white text-ink-dark transition-colors hover:border-night-950 hover:bg-day-50 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-500"
              >
                <ArrowLeft size={15} weight="bold" />
              </button>
              <button
                type="button"
                onClick={goToNext}
                disabled={totalPages <= 1}
                aria-label="Next AI tools"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] border border-ink-dark/18 bg-day-white text-ink-dark transition-colors hover:border-night-950 hover:bg-day-50 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-500"
              >
                <ArrowRight size={15} weight="bold" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
