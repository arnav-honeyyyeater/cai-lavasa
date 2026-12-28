"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AI_TOOLS,
  FEATURED_RECOMMENDED_TOOLS,
  type AiToolCategory,
  type AiToolItem,
} from "@/content/ai-tools";
import { AiToolLogo } from "@/components/tools/AiToolLogo";

const AUTO_SWAP_MS = 2000;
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

function getCategoryPillTone(accent: AiToolItem["accent"]): string {
  if (accent === "cobalt") {
    return "bg-cobalt-500/12 text-cobalt-700 border-cobalt-500/20";
  }
  if (accent === "gold") {
    return "bg-gold-500/15 text-gold-700 border-gold-500/25";
  }
  return "bg-night-950/8 text-night-950 border-night-950/15";
}

function getCardGlowTone(accent: AiToolItem["accent"]): string {
  if (accent === "cobalt") {
    return "from-cobalt-500/12 via-transparent to-transparent";
  }
  if (accent === "gold") {
    return "from-gold-500/15 via-transparent to-transparent";
  }
  return "from-night-950/8 via-transparent to-transparent";
}

function CategoryIcon({ category }: { category: "All" | AiToolCategory }) {
  if (category === "All") {
    return (
      <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="2" y="2" width="5" height="5" rx="1.2" stroke="currentColor" strokeWidth="1.4" />
        <rect x="9" y="2" width="5" height="5" rx="1.2" stroke="currentColor" strokeWidth="1.4" />
        <rect x="2" y="9" width="5" height="5" rx="1.2" stroke="currentColor" strokeWidth="1.4" />
        <rect x="9" y="9" width="5" height="5" rx="1.2" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  if (category === "Coding & Software Development") {
    return (
      <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5M9 3.5 7 12.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (category === "Conversational AI & Assistants") {
    return (
      <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M3 4.2A1.7 1.7 0 0 1 4.7 2.5h6.6A1.7 1.7 0 0 1 13 4.2v5.1A1.7 1.7 0 0 1 11.3 11H6.6L3.5 13.5V11H4.7A1.7 1.7 0 0 1 3 9.3V4.2Z" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />
      </svg>
    );
  }
  if (category === "Image Generation & Editing") {
    return (
      <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="2.2" y="2.8" width="11.6" height="10.4" rx="1.8" stroke="currentColor" strokeWidth="1.35" />
        <circle cx="5.6" cy="6.1" r="1.1" fill="currentColor" />
        <path d="m3.5 11.5 3.1-3.1 2.2 2.1 2-2.2 3 3.2" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (category === "Video Generation & Editing") {
    return (
      <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="2" y="3.2" width="12" height="9.6" rx="1.8" stroke="currentColor" strokeWidth="1.35" />
        <path d="m6.5 5.8 4 2.2-4 2.2V5.8Z" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8v0M5.5 5.5v5M8 3.5v9M10.5 5.5v5M13 8v0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function FeaturedAiToolsSection() {
  const prefersReducedMotion = useReducedMotion();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const reducedMotion = mounted ? Boolean(prefersReducedMotion) : false;

  const [selectedCategory, setSelectedCategory] = useState<"All" | AiToolCategory>("All");
  const [pageIndex, setPageIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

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

  useEffect(() => {
    if (reducedMotion || isPaused || totalPages <= 1) return;
    const timer = window.setInterval(() => {
      setPageIndex((prev) => (prev + 1) % totalPages);
    }, AUTO_SWAP_MS);
    return () => window.clearInterval(timer);
  }, [reducedMotion, isPaused, totalPages]);

  const handleCategoryChange = (cat: "All" | AiToolCategory) => {
    setSelectedCategory(cat);
    setPageIndex(0);
  };

  return (
    <section
      id="ai-tools"
      aria-labelledby="featured-ai-tools-heading"
      className="relative overflow-hidden bg-day-white py-20 text-ink-light md:py-28"
    >
      {/* Subtle orbital arc accents matching CAI visual identity */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-44 -right-32 h-[420px] w-[420px] rounded-full border border-gold-500/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -right-12 h-[320px] w-[320px] rounded-full border border-night-950/8"
      />

      <div className="relative mx-auto max-w-7xl px-6 lg:px-10">
        {/* Header row */}
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-2xl">
            <p className="font-sans text-xs font-semibold tracking-[0.22em] text-gold-700 uppercase">
              / Explore the ecosystem
            </p>
            <h2
              id="featured-ai-tools-heading"
              className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl"
            >
              <span className="text-night-950">Featured</span>{" "}
              <span className="text-gold-500">AI Tools</span>
            </h2>
            <p className="mt-3 text-base leading-relaxed text-ink-light-muted sm:text-lg">
              Discover powerful AI models, platforms and tools for every workflow:
              coding, research, creativity and more.
            </p>
          </div>

          <div className="shrink-0 md:pt-4">
            <Link
              href="/tools"
              className="inline-flex items-center gap-2 rounded-full border border-gold-500/50 bg-day-white px-5 py-2.5 text-sm font-medium text-night-950 shadow-sm transition-all duration-200 hover:border-gold-500 hover:bg-gold-500/10"
            >
              <span>View More AI Tools</span>
              <span aria-hidden="true" className="text-xs">
                ↗
              </span>
            </Link>
          </div>
        </div>

        {/* Category filter pills */}
        <div className="mt-8 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleCategoryChange("All")}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-all duration-200 sm:text-sm ${
              selectedCategory === "All"
                ? "border-night-950 bg-night-950 text-day-white shadow-sm"
                : "border-ink-light/12 bg-day-white text-ink-light hover:border-night-950/30 hover:bg-day-50"
            }`}
          >
            <CategoryIcon category="All" />
            <span>All ({AI_TOOLS.length})</span>
          </button>

          {HOME_FILTER_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            const count = categoryCounts.get(category) ?? 0;
            const shortLabel = SHORT_CATEGORY_LABELS[category] ?? category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => handleCategoryChange(category)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-all duration-200 sm:text-sm ${
                  active
                    ? "border-night-950 bg-night-950 text-day-white shadow-sm"
                    : "border-ink-light/12 bg-day-white text-ink-light hover:border-night-950/30 hover:bg-day-50"
                }`}
              >
                <CategoryIcon category={category} />
                <span>
                  {shortLabel} ({count})
                </span>
              </button>
            );
          })}

          <Link
            href="/tools"
            className="inline-flex items-center gap-1.5 rounded-full border border-ink-light/12 bg-day-white px-4 py-2 text-xs font-medium text-ink-light transition-all duration-200 hover:border-gold-500/50 hover:text-night-950 sm:text-sm"
          >
            <span>More Categories</span>
            <span aria-hidden="true" className="text-xs">
              ↗
            </span>
          </Link>
        </div>

        {/* 3-card sliding carousel */}
        <div
          className="relative mt-8"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocusCapture={() => setIsPaused(true)}
          onBlurCapture={() => setIsPaused(false)}
        >
          {/* Left arrow */}
          <button
            type="button"
            onClick={goToPrev}
            aria-label="Previous AI tools"
            className="absolute top-1/2 -left-3 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-ink-light/12 bg-day-white text-night-950 shadow-md transition-all duration-200 hover:scale-105 hover:border-night-950/30 md:inline-flex lg:-left-5"
          >
            <span aria-hidden="true">←</span>
          </button>

          {/* Right arrow */}
          <button
            type="button"
            onClick={goToNext}
            aria-label="Next AI tools"
            className="absolute top-1/2 -right-3 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-ink-light/12 bg-day-white text-night-950 shadow-md transition-all duration-200 hover:scale-105 hover:border-night-950/30 md:inline-flex lg:-right-5"
          >
            <span aria-hidden="true">→</span>
          </button>

          <div className="overflow-hidden py-2">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${selectedCategory}-${safePageIndex}`}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: 56 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reducedMotion ? { opacity: 1 } : { opacity: 0, x: -56 }}
                transition={{
                  duration: reducedMotion ? 0.01 : 0.42,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
              >
                {visibleTools.map((tool, cardIdx) => {
                  const categoryLabel =
                    SHORT_CATEGORY_LABELS[tool.category] ?? tool.category;
                  return (
                    <article
                      key={tool.id}
                      className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-ink-light/10 bg-day-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold-500/40 hover:shadow-md"
                    >
                      {/* Subtle top-right gradient wash */}
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 bg-gradient-to-bl ${getCardGlowTone(
                          tool.accent
                        )} opacity-80`}
                      />

                      <div className="relative">
                        {/* Category pill */}
                        <span
                          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${getCategoryPillTone(
                            tool.accent
                          )}`}
                        >
                          {categoryLabel}
                        </span>

                        {/* Logo + Name + Maker with staggered text transition */}
                        <div className="mt-5 flex items-start gap-4">
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-ink-light/10 bg-day-white p-2.5 shadow-sm">
                            <AiToolLogo
                              id={tool.id}
                              name={tool.name}
                              url={tool.url}
                              className="h-9 w-9"
                            />
                          </div>
                          <motion.div
                            initial={
                              reducedMotion ? false : { opacity: 0, y: 6 }
                            }
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: reducedMotion ? 0.01 : 0.32,
                              delay: reducedMotion ? 0 : 0.05 * cardIdx,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="min-w-0"
                          >
                            <h3 className="truncate font-display text-xl font-semibold text-night-950">
                              {tool.name}
                            </h3>
                            <p className="mt-0.5 truncate text-sm text-ink-light-muted">
                              {tool.maker}
                            </p>
                          </motion.div>
                        </div>

                        {/* Description with text transition */}
                        <motion.p
                          initial={
                            reducedMotion ? false : { opacity: 0, y: 6 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: reducedMotion ? 0.01 : 0.34,
                            delay: reducedMotion ? 0 : 0.06 + 0.04 * cardIdx,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="mt-4 line-clamp-2 text-sm leading-relaxed text-ink-light-muted"
                        >
                          {tool.description}
                        </motion.p>

                        {/* 3 rounded highlight pills */}
                        <motion.div
                          initial={
                            reducedMotion ? false : { opacity: 0, y: 6 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: reducedMotion ? 0.01 : 0.36,
                            delay: reducedMotion ? 0 : 0.1 + 0.04 * cardIdx,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="mt-5 flex flex-wrap gap-2"
                        >
                          {tool.highlights.slice(0, 3).map((highlight) => (
                            <span
                              key={highlight}
                              className="inline-flex items-center rounded-full border border-ink-light/10 bg-day-50 px-3 py-1 text-xs font-medium text-ink-light"
                            >
                              {highlight}
                            </span>
                          ))}
                        </motion.div>
                      </div>

                      {/* Bottom footer */}
                      <div className="relative mt-6 flex items-center justify-between border-t border-ink-light/8 pt-4">
                        <Link
                          href={`/tools?tool=${encodeURIComponent(tool.id)}`}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-night-950 transition-colors hover:text-gold-700"
                        >
                          <span>Learn More</span>
                          <span aria-hidden="true">→</span>
                        </Link>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-light-muted">
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 rounded-full bg-gold-500"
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

          {/* Mobile prev/next controls + pagination dots */}
          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={goToPrev}
              aria-label="Previous AI tools"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink-light/12 bg-day-white text-xs text-night-950 md:hidden"
            >
              ←
            </button>

            <div className="flex items-center gap-2" role="tablist" aria-label="Featured AI tools pages">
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
                    className={`h-2 rounded-full transition-all duration-300 ${
                      isActive
                        ? "w-6 bg-gold-500"
                        : "w-2 bg-ink-light/20 hover:bg-ink-light/40"
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={goToNext}
              aria-label="Next AI tools"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink-light/12 bg-day-white text-xs text-night-950 md:hidden"
            >
              →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
