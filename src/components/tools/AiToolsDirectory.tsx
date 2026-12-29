"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useReducedMotion } from "motion/react";
import { gsap } from "gsap";
import { acquireScrollLock } from "@/lib/smooth-scroll";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenText,
  ChartBar,
  Check,
  Copy,
  MagnifyingGlass,
  ShieldCheck,
  Sparkle,
  SquaresFour,
  X,
} from "@phosphor-icons/react";
import {
  AI_TOOLS,
  AI_TOOL_CATEGORIES,
  searchAiTools,
  type AiDeploymentType,
  type AiLicenseType,
  type AiPricingType,
  type AiToolCategory,
  type AiToolItem,
} from "@/content/ai-tools";
import type { PublicPlaybookItem } from "@/lib/public-data";
import { AiToolLogo } from "@/components/tools/AiToolLogo";
import { Button } from "@/components/ui/Button";

const emptySubscribe = () => () => {};

interface AiToolsDirectoryProps {
  initialCategory?: string;
  initialToolId?: string;
  initialDepartment?: string;
  playbooks?: PublicPlaybookItem[];
}

function resolveInitialCategory(raw?: string): AiToolCategory | "All" {
  if (!raw) return "All";
  const q = raw.trim().toLowerCase();
  const matched = AI_TOOL_CATEGORIES.find((cat) => cat.toLowerCase() === q);
  return matched ?? "All";
}

function resolveInitialPlaybookSlug(
  playbooks: PublicPlaybookItem[],
  initialDepartment?: string
): string | null {
  if (playbooks.length === 0) return null;
  if (initialDepartment) {
    const q = initialDepartment.trim().toLowerCase();
    const matched = playbooks.find(
      (p) =>
        p.slug.toLowerCase() === q ||
        p.department.toLowerCase().includes(q)
    );
    if (matched) return matched.slug;
  }
  return playbooks[0].slug;
}

export function AiToolsDirectory({
  initialCategory,
  initialToolId,
  initialDepartment,
  playbooks = [],
}: AiToolsDirectoryProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<AiToolCategory | "All">(() =>
    resolveInitialCategory(initialCategory)
  );
  const [pricing, setPricing] = useState<AiPricingType | "All">("All");
  const [licenseType, setLicenseType] = useState<AiLicenseType | "All">("All");
  const [deployment, setDeployment] = useState<AiDeploymentType | "All">("All");
  const [sort, setSort] = useState<"featured" | "az">("featured");

  const [selectedTool, setSelectedTool] = useState<AiToolItem | null>(() => {
    if (!initialToolId) return null;
    return AI_TOOLS.find((t) => t.id === initialToolId) ?? null;
  });

  const [activePlaybookSlug, setActivePlaybookSlug] = useState<string | null>(() =>
    resolveInitialPlaybookSlug(playbooks, initialDepartment)
  );
  const [copiedPromptKey, setCopiedPromptKey] = useState<string | null>(null);

  const [prevInitialToolId, setPrevInitialToolId] = useState(initialToolId);
  if (initialToolId !== prevInitialToolId) {
    setPrevInitialToolId(initialToolId);
    setSelectedTool(
      initialToolId ? AI_TOOLS.find((t) => t.id === initialToolId) ?? null : null
    );
  }

  const [prevInitialCategory, setPrevInitialCategory] = useState(initialCategory);
  if (initialCategory !== prevInitialCategory) {
    setPrevInitialCategory(initialCategory);
    setCategory(resolveInitialCategory(initialCategory));
  }

  const [prevInitialDepartment, setPrevInitialDepartment] = useState(initialDepartment);
  if (initialDepartment !== prevInitialDepartment) {
    setPrevInitialDepartment(initialDepartment);
    setActivePlaybookSlug(resolveInitialPlaybookSlug(playbooks, initialDepartment));
  }

  const reduced = useReducedMotion();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const isReduced = mounted && Boolean(reduced);

  const gridRef = useRef<HTMLDivElement | null>(null);
  const hasAnimatedRef = useRef(false);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const toolById = useMemo(
    () => new Map(AI_TOOLS.map((t) => [t.id, t])),
    []
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: AI_TOOLS.length };
    for (const cat of AI_TOOL_CATEGORIES) {
      counts[cat] = AI_TOOLS.filter((t) => t.category === cat).length;
    }
    return counts;
  }, []);

  const filteredTools = useMemo(
    () =>
      searchAiTools(AI_TOOLS, {
        query,
        category,
        pricing,
        licenseType,
        deployment,
        sort,
      }),
    [query, category, pricing, licenseType, deployment, sort]
  );

  // Immediate subtle entrance on /tools with zero artificial blocking delay
  useEffect(() => {
    if (isReduced || hasAnimatedRef.current) return;
    const grid = gridRef.current;
    if (!grid) return;

    const cards = grid.querySelectorAll<HTMLElement>("[data-ai-tool-card]");
    if (cards.length === 0) return;

    hasAnimatedRef.current = true;
    const tween = gsap.fromTo(
      Array.from(cards).slice(0, 18),
      { y: 12, opacity: 0.92 },
      {
        y: 0,
        opacity: 1,
        duration: 0.32,
        stagger: 0.015,
        ease: "power2.out",
        clearProps: "transform,opacity",
      }
    );

    return () => {
      tween.kill();
    };
  }, [isReduced]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const closeModal = useCallback(() => {
    setSelectedTool(null);
    requestAnimationFrame(() => {
      lastTriggerRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!selectedTool) return;
    const releaseLock = acquireScrollLock("tool-modal");
    closeBtnRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      releaseLock();
      window.removeEventListener("keydown", onKey);
    };
  }, [selectedTool, closeModal]);

  const handleCopyPrompt = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for restricted clipboard environments
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopiedPromptKey(key);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedPromptKey((curr) => (curr === key ? null : curr));
    }, 2000);
  };

  const activePlaybook = useMemo(() => {
    if (playbooks.length === 0) return null;
    return (
      playbooks.find((p) => p.slug === activePlaybookSlug) ?? playbooks[0]
    );
  }, [playbooks, activePlaybookSlug]);

  const hasActiveFilters =
    Boolean(query) ||
    category !== "All" ||
    pricing !== "All" ||
    licenseType !== "All" ||
    deployment !== "All";

  const resetAll = () => {
    setQuery("");
    setCategory("All");
    setPricing("All");
    setLicenseType("All");
    setDeployment("All");
  };

  return (
    <div>
      {/* Rounded Pill Search Bar + Live Counter */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="relative flex flex-1 max-w-3xl items-center rounded-full border border-ink-dark/14 bg-day-white p-1.5 shadow-[0_8px_24px_rgba(10,21,48,0.05)] focus-within:border-night-950"
        >
          <MagnifyingGlass
            size={18}
            weight="bold"
            className="pointer-events-none ml-4 shrink-0 text-ink-dark-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by tool name, company, or task (e.g. Nano Banana, AI image generation, coding, local)..."
            aria-label="Search AI tools by name or purpose"
            className="w-full bg-transparent px-3.5 py-2 text-sm text-ink-dark placeholder:text-ink-dark-muted/75 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search query"
              className="mr-1.5 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-dark-muted hover:bg-day-100 hover:text-ink-dark"
            >
              <X size={14} weight="bold" />
            </button>
          )}
          <button
            type="submit"
            aria-label="Search tools"
            className="inline-flex h-10 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-night-950 text-ink-light transition-colors hover:bg-cobalt-500"
          >
            <ArrowRight size={16} weight="bold" />
          </button>
        </form>

        <div className="flex items-center gap-2 font-mono text-xs text-ink-dark-muted">
          <ChartBar size={15} weight="bold" className="text-gold-700" />
          <span>
            Showing <strong className="text-night-950">{filteredTools.length}</strong> of{" "}
            {AI_TOOLS.length} tools
          </span>
        </div>
      </div>

      {/* Category Filter Pills (All 17 Categories) */}
      <div
        role="group"
        aria-label="Filter AI tools by category"
        className="mt-6 flex flex-wrap gap-2"
      >
        <button
          type="button"
          aria-pressed={category === "All"}
          onClick={() => setCategory("All")}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
            category === "All"
              ? "border-night-950 bg-night-950 text-ink-light ring-2 ring-gold-400/50"
              : "border-ink-dark/14 bg-day-white text-ink-dark hover:border-night-950"
          }`}
        >
          <SquaresFour size={14} weight="bold" />
          <span>All ({categoryCounts.All})</span>
        </button>
        {AI_TOOL_CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(cat)}
              className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-medium transition-all ${
                active
                  ? "border-night-950 bg-night-950 text-ink-light ring-2 ring-gold-400/50"
                  : "border-ink-dark/14 bg-day-white text-ink-dark hover:border-night-950"
              }`}
            >
              {cat} ({categoryCounts[cat]})
            </button>
          );
        })}
      </div>

      {/* Secondary Facet Filters: Pricing, License, Deployment, Sort */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-ink-dark/10 pb-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by pricing"
            value={pricing}
            onChange={(e) => setPricing(e.target.value as AiPricingType | "All")}
            className="cursor-pointer rounded-full border border-ink-dark/14 bg-day-white px-3.5 py-1.5 font-mono text-xs text-ink-dark focus:border-night-950 focus:outline-none"
          >
            <option value="All">Pricing: All</option>
            <option value="Free & Paid">Free &amp; Paid</option>
            <option value="Freemium">Freemium</option>
            <option value="Paid">Paid</option>
            <option value="Open Source">Open Source</option>
          </select>

          <select
            aria-label="Filter by license type"
            value={licenseType}
            onChange={(e) => setLicenseType(e.target.value as AiLicenseType | "All")}
            className="cursor-pointer rounded-full border border-ink-dark/14 bg-day-white px-3.5 py-1.5 font-mono text-xs text-ink-dark focus:border-night-950 focus:outline-none"
          >
            <option value="All">License: All</option>
            <option value="Proprietary">Proprietary</option>
            <option value="Open Source">Open Source</option>
            <option value="Open Weight">Open Weight</option>
          </select>

          <select
            aria-label="Filter by deployment"
            value={deployment}
            onChange={(e) => setDeployment(e.target.value as AiDeploymentType | "All")}
            className="cursor-pointer rounded-full border border-ink-dark/14 bg-day-white px-3.5 py-1.5 font-mono text-xs text-ink-dark focus:border-night-950 focus:outline-none"
          >
            <option value="All">Deployment: All</option>
            <option value="Cloud">Cloud</option>
            <option value="Local">Local</option>
            <option value="Cloud & Local">Cloud &amp; Local</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="cursor-pointer font-mono text-xs font-semibold text-cobalt-500 hover:underline"
            >
              Reset all
            </button>
          )}
        </div>

        <select
          aria-label="Sort AI tools"
          value={sort}
          onChange={(e) => setSort(e.target.value as "featured" | "az")}
          className="cursor-pointer rounded-full border border-ink-dark/14 bg-day-white px-3.5 py-1.5 font-mono text-xs text-ink-dark focus:border-night-950 focus:outline-none"
        >
          <option value="featured">Sort: Featured first</option>
          <option value="az">Sort: A to Z</option>
        </select>
      </div>

      {/* Tools Grid */}
      {filteredTools.length === 0 ? (
        <div className="mt-10 rounded-[18px] border border-ink-dark/12 bg-day-white p-12 text-center">
          <p className="text-base font-semibold text-ink-dark">
            No AI tools match your current filters
          </p>
          <p className="mt-2 text-sm text-ink-dark-muted">
            Try searching by model name (such as Nano Banana, Claude, ChatGPT, Ollama) or purpose
            (such as AI image generation, coding, video, or local).
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="mt-5 cursor-pointer rounded-full bg-night-950 px-5 py-2.5 font-mono text-xs font-semibold text-ink-light hover:bg-cobalt-500"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div
          ref={gridRef}
          className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filteredTools.map((tool) => {
            const cardAccentGlow =
              tool.accent === "cobalt"
                ? "from-cobalt-500/10"
                : tool.accent === "gold"
                  ? "from-gold-400/16"
                  : "from-night-950/6";

            return (
              <div
                key={tool.id}
                data-ai-tool-card=""
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  lastTriggerRef.current = e.currentTarget;
                  setSelectedTool(tool);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    lastTriggerRef.current = e.currentTarget;
                    setSelectedTool(tool);
                  }
                }}
                className="group relative flex h-full cursor-pointer flex-col justify-between overflow-hidden rounded-[18px] border border-ink-dark/12 bg-day-white p-6 text-left shadow-[0_8px_24px_rgba(10,21,48,0.04)] transition-all hover:border-night-950/45 hover:shadow-[0_16px_36px_rgba(10,21,48,0.09)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt-500"
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-0 right-0 h-28 w-44 rounded-bl-full bg-gradient-to-bl ${cardAccentGlow} to-transparent`}
                />

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-gold-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-gold-700">
                        {tool.category.split(" ")[0]}
                      </span>
                      <span className="rounded-full border border-ink-dark/10 bg-day-50 px-2.5 py-0.5 font-mono text-[11px] text-ink-dark-muted">
                        {tool.purpose}
                      </span>
                    </div>

                    <ArrowUpRight
                      size={16}
                      weight="bold"
                      className="shrink-0 text-ink-dark-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-night-950"
                    />
                  </div>

                  <div className="mt-4 flex items-start gap-3.5">
                    <AiToolLogo
                      id={tool.id}
                      name={tool.name}
                      url={tool.url}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-xl font-extrabold tracking-tight text-night-950">
                        {tool.name}
                      </h2>
                      <p className="mt-0.5 truncate font-mono text-xs text-cobalt-500">
                        {tool.maker} · {tool.topModel}
                      </p>
                      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-ink-dark-muted">
                        {tool.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {tool.highlights.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full border border-ink-dark/10 bg-day-50 px-2.5 py-1 text-[11px] font-medium text-ink-dark"
                      >
                        <Sparkle size={10} weight="fill" className="text-gold-700" />
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="relative z-10 mt-5 flex items-center justify-between gap-3 border-t border-ink-dark/10 pt-4">
                  <a
                    href={tool.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-night-950 px-4 py-1.5 text-xs font-semibold text-ink-light transition-colors hover:bg-cobalt-500"
                  >
                    <span>Open {tool.name}</span>
                    <ArrowUpRight size={13} weight="bold" />
                  </a>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink-dark">
                    <span className="h-2 w-2 rounded-full bg-gold-500" />
                    {tool.pricing}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CHRIST STUDENT WORKFLOWS / DEPARTMENTAL AI PLAYBOOKS */}
      {playbooks.length > 0 && (
        <section
          id="playbooks"
          aria-labelledby="departmental-playbooks-heading"
          className="mt-20 scroll-mt-28 border-t border-ink-dark/14 pt-14"
        >
          <div className="max-w-3xl">
            <p className="font-sans text-xs font-semibold tracking-[0.14em] text-gold-700 uppercase">
              CHRIST Student Workflows
            </p>
            <h2
              id="departmental-playbooks-heading"
              className="mt-2 text-3xl font-extrabold tracking-tight text-night-950 sm:text-4xl"
            >
              Departmental AI Playbooks
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-dark-muted sm:text-base">
              Practical tool stacks, copy-ready starter prompts, and ethical verification
              checklists tailored to academic disciplines at CHRIST Pune Lavasa.
            </p>
          </div>

          {/* Department selector pills */}
          <div
            role="group"
            aria-label="Select department playbook"
            className="mt-7 flex flex-wrap gap-2"
          >
            {playbooks.map((playbook) => {
              const active = activePlaybook?.slug === playbook.slug;
              return (
                <button
                  key={playbook.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActivePlaybookSlug(playbook.slug)}
                  className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
                    active
                      ? "border-night-950 bg-night-950 text-ink-light ring-2 ring-gold-400/50"
                      : "border-ink-dark/14 bg-day-white text-ink-dark hover:border-night-950"
                  }`}
                >
                  {playbook.department}
                </button>
              );
            })}
          </div>

          {activePlaybook && (
            <div className="mt-6 overflow-hidden rounded-[18px] border border-ink-dark/14 bg-day-white shadow-[0_12px_32px_rgba(10,21,48,0.06)]">
              {/* Playbook Header */}
              <div className="border-b border-ink-dark/10 bg-night-950 p-6 text-ink-light sm:p-8">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-gold-400">
                  <BookOpenText size={14} weight="bold" />
                  {activePlaybook.department}
                </span>
                <h3 className="mt-2 text-2xl font-bold tracking-tight text-ink-light">
                  {activePlaybook.title}
                </h3>
                <p className="mt-2 max-w-[70ch] text-sm leading-relaxed text-ink-light-muted">
                  {activePlaybook.summary}
                </p>

                {/* Recommended Tool Chips (click opens tool modal) */}
                {activePlaybook.recommendedToolIds.length > 0 && (
                  <div className="mt-5">
                    <p className="mb-2 font-mono text-[11px] font-semibold text-ink-light-muted">
                      Recommended Tools (select to inspect)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {activePlaybook.recommendedToolIds.map((toolId) => {
                        const tool = toolById.get(toolId);
                        if (!tool) return null;
                        return (
                          <button
                            key={tool.id}
                            type="button"
                            onClick={(e) => {
                              lastTriggerRef.current = e.currentTarget;
                              setSelectedTool(tool);
                            }}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-gold-400/35 bg-night-900 px-3.5 py-1.5 text-xs font-semibold text-ink-light transition-colors hover:border-gold-400 hover:bg-gold-500 hover:text-night-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
                          >
                            <Sparkle size={12} weight="fill" className="text-gold-400" />
                            <span>{tool.name}</span>
                            <span className="font-mono text-[10px] opacity-80">
                              {tool.pricing}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Starter Prompts + Verification Checklist */}
              <div className="grid grid-cols-1 divide-y divide-ink-dark/10 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
                <div className="space-y-4 p-6 sm:p-8 lg:col-span-7">
                  <h4 className="font-mono text-xs font-semibold text-ink-dark uppercase">
                    Starter Prompts
                  </h4>

                  {activePlaybook.starterPrompts.length === 0 ? (
                    <p className="text-sm text-ink-dark-muted">
                      Starter prompt templates are being curated for this department.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {activePlaybook.starterPrompts.map((item, idx) => {
                        const promptKey = `${activePlaybook.slug}-${idx}`;
                        const isCopied = copiedPromptKey === promptKey;
                        const promptTool = item.toolId ? toolById.get(item.toolId) : undefined;

                        return (
                          <div
                            key={promptKey}
                            className="rounded-[12px] border border-ink-dark/12 bg-day-50 p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-bold text-night-950">
                                  {item.title}
                                </p>
                                {promptTool && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      lastTriggerRef.current = e.currentTarget;
                                      setSelectedTool(promptTool);
                                    }}
                                    className="cursor-pointer rounded-full border border-cobalt-500/25 bg-cobalt-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-cobalt-700 hover:bg-cobalt-500 hover:text-ink-light"
                                  >
                                    {promptTool.name}
                                  </button>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => handleCopyPrompt(promptKey, item.prompt)}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ink-dark/16 bg-day-white px-3 py-1 font-mono text-[11px] font-semibold text-ink-dark transition-colors hover:border-night-950 hover:bg-night-950 hover:text-ink-light"
                              >
                                {isCopied ? (
                                  <>
                                    <Check size={12} weight="bold" className="text-ok-dark" />
                                    <span>Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy size={12} weight="bold" />
                                    <span>Copy prompt</span>
                                  </>
                                )}
                              </button>
                            </div>

                            <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-[8px] border border-ink-dark/10 bg-day-white p-3.5 font-mono text-xs leading-relaxed text-ink-dark">
                              {item.prompt}
                            </pre>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="p-6 sm:p-8 lg:col-span-5">
                  <h4 className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-ink-dark uppercase">
                    <ShieldCheck size={16} weight="bold" className="text-ok-dark" />
                    Ethical Verification Checklist
                  </h4>
                  <p className="mt-2 text-xs leading-relaxed text-ink-dark-muted">
                    Complete every verification step below before citing or submitting AI-assisted
                    academic work.
                  </p>

                  {activePlaybook.verificationChecklist.length === 0 ? (
                    <p className="mt-4 text-sm text-ink-dark-muted">
                      Verify primary sources and disclose AI assistance per university policy.
                    </p>
                  ) : (
                    <ul className="mt-4 space-y-3">
                      {activePlaybook.verificationChecklist.map((checkItem, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-3 rounded-[10px] border border-ink-dark/10 bg-day-50 p-3.5 text-xs leading-relaxed text-ink-dark"
                        >
                          <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ok-dark/12 font-mono text-[10px] font-bold text-ok-dark">
                            {idx + 1}
                          </span>
                          <span>{checkItem}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Tool Detail Modal */}
      {selectedTool && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedTool.name}
          onClick={closeModal}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-night-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-[18px] border border-ink-dark/20 bg-day-white p-6 text-ink-dark shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <AiToolLogo
                  id={selectedTool.id}
                  name={selectedTool.name}
                  url={selectedTool.url}
                  size="md"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-gold-700">
                      {selectedTool.category}
                    </span>
                    <span className="font-mono text-xs text-ink-dark-muted">
                      · {selectedTool.pricing}
                    </span>
                    {selectedTool.recommended && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-night-950 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-gold-400">
                        <Sparkle size={10} weight="fill" />
                        Recommended
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-night-950 sm:text-3xl">
                    {selectedTool.name}
                  </h2>
                  <p className="mt-0.5 font-mono text-xs text-ink-dark-muted">
                    Developed by {selectedTool.maker} · {selectedTool.licenseType} ·{" "}
                    {selectedTool.deployment}
                  </p>
                </div>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeModal}
                aria-label="Close tool details"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-ink-dark/20 text-ink-dark hover:bg-night-950 hover:text-ink-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-500"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 rounded-[12px] border border-ink-dark/10 bg-day-50 px-4 py-3">
              <p className="font-mono text-[11px] font-semibold text-gold-700">
                Top Model / Engine
              </p>
              <p className="mt-0.5 text-sm font-bold text-night-950">
                {selectedTool.topModel}
              </p>
            </div>

            <div className="mt-5">
              <p className="font-mono text-[11px] font-semibold text-ink-dark-muted">
                What it is used to do ({selectedTool.purpose})
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-dark">
                {selectedTool.description}
              </p>
              <ul className="mt-3 space-y-1.5">
                {selectedTool.useCases.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-xs leading-relaxed text-ink-dark-muted"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cobalt-500"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-ink-dark/12 pt-5">
              <span className="font-mono text-xs text-ink-dark-muted">
                Official website link
              </span>
              <Button href={selectedTool.url} external variant="primary" tone="day">
                Visit {selectedTool.name}
                <ArrowUpRight size={14} weight="bold" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
