"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import {
  ArrowCounterClockwise,
  ArrowLeft,
  ArrowRight,
  ArrowsOutCardinal,
  ArrowUpRight,
  BookOpenText,
  GridFour,
  InstagramLogo,
  X,
} from "@phosphor-icons/react";
import type { PublicNewsItem } from "@/components/home/FallingNewsSection";
import { InteractiveNewsStage } from "@/components/news/InteractiveNewsStage";
import { acquireScrollLock } from "@/lib/smooth-scroll";

function subscribeReducedMotion(onStoreChange: () => void): () => void {
  const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
  mql.addEventListener("change", onStoreChange);
  return () => mql.removeEventListener("change", onStoreChange);
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

interface NewsArchiveGridProps {
  items: PublicNewsItem[];
  initialDispatchId?: string;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

function safeExternalUrl(url: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return null;
}

function DispatchBody({
  bodyMarkdown,
  summary,
  sourceLabel,
  category,
}: {
  bodyMarkdown?: string | null;
  summary: string;
  sourceLabel: string;
  category: string;
}) {
  const source = bodyMarkdown?.trim();
  if (!source) {
    return (
      <div className="space-y-4">
        <p className="text-base leading-relaxed text-ink-dark">{summary}</p>
        <p className="rounded-[2px] border border-ink-dark/12 bg-day-50 px-4 py-3 font-mono text-xs text-ink-dark-muted">
          Published via {sourceLabel} under {category} · Centre for Artificial Intelligence, CHRIST
          Pune Lavasa.
        </p>
      </div>
    );
  }

  const blocks = source
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-4">
      {blocks.map((block, idx) => {
        if (block.startsWith("### ")) {
          return (
            <h4 key={idx} className="pt-2 text-base font-bold tracking-tight text-ink-dark">
              {block.slice(4).trim()}
            </h4>
          );
        }
        if (block.startsWith("## ") || block.startsWith("# ")) {
          const text = block.replace(/^#{1,3}\s+/, "").trim();
          return (
            <h3 key={idx} className="pt-2 text-lg font-bold tracking-tight text-ink-dark">
              {text}
            </h3>
          );
        }
        const lines = block.split("\n").map((l) => l.trim());
        const isList = lines.every((l) => l.startsWith("- ") || l.startsWith("* "));
        if (isList) {
          return (
            <ul key={idx} className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-dark-muted sm:text-base">
              {lines.map((line, li) => (
                <li key={li}>{line.slice(2).trim()}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className="text-sm leading-relaxed text-ink-dark-muted sm:text-base">
            {block}
          </p>
        );
      })}
    </div>
  );
}

function NewsGridCard({
  item,
  onOpen,
}: {
  item: PublicNewsItem;
  onOpen: (id: string, triggerEl: HTMLButtonElement) => void;
}) {
  const isIg = item.sourceType === "instagram" || item.sourceLabel.startsWith("@");
  const isApiMedia = Boolean(item.coverUrl?.startsWith("/api/media/"));
  const externalHref = safeExternalUrl(item.externalUrl);

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-[2px] border border-ink-dark/12 bg-day-white transition-colors hover:border-night-950/40">
      <div>
        {item.coverUrl ? (
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-day-100">
            <Image
              src={item.coverUrl}
              alt={item.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              unoptimized={isApiMedia}
              className="ev-thumb object-cover object-[50%_35%]"
            />
          </div>
        ) : (
          <div className="relative flex aspect-[16/10] w-full flex-col justify-between overflow-hidden bg-night-950 p-5 text-ink-light">
            <svg
              viewBox="0 0 220 140"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute -top-6 -right-6 h-44 w-44 text-ink-light/15"
            >
              <circle cx="130" cy="60" r="56" stroke="currentColor" strokeWidth="1" />
              <circle
                cx="130"
                cy="60"
                r="38"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="3 4"
                className="text-gold-400/45"
              />
              <circle cx="130" cy="60" r="3" fill="currentColor" className="text-gold-400/70" />
            </svg>
            <span className="relative z-10 font-mono text-xs text-gold-400">{item.category}</span>
            <span className="relative z-10 font-mono text-[11px] tracking-[0.14em] text-ink-light-muted">
              CAI Lavasa
            </span>
          </div>
        )}
        <div className="p-6">
          <div className="flex items-center justify-between gap-2 font-mono text-xs text-ink-dark-muted">
            <span className="font-medium text-gold-700">{item.category}</span>
            <span>{formatDate(item.publishedAt)}</span>
          </div>
          <h2 className="mt-2.5 text-lg font-bold leading-snug text-ink-dark">
            <button
              type="button"
              onClick={(e) => onOpen(item.id, e.currentTarget)}
              className="cursor-pointer text-left transition-colors hover:text-cobalt-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt-500"
            >
              {item.title}
            </button>
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-dark-muted">{item.summary}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-dark/10 px-6 py-3">
        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-dark-muted">
          {isIg && <InstagramLogo size={14} weight="bold" className="text-cobalt-500" />}
          {item.sourceLabel}
        </span>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={(e) => onOpen(item.id, e.currentTarget)}
            className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-xs font-semibold text-ink-dark transition-colors hover:text-cobalt-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-500"
          >
            <BookOpenText size={14} weight="bold" />
            Read dispatch
          </button>
          {externalHref && (
            <a
              href={externalHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-cobalt-500 hover:underline"
            >
              {isIg ? "Instagram" : "Source"}
              <ArrowUpRight size={13} weight="bold" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function NewsArchiveGrid({ items, initialDispatchId }: NewsArchiveGridProps) {
  const [polledItems, setPolledItems] = useState<PublicNewsItem[] | null>(null);
  const liveItems = polledItems ?? items;
  const [filter, setFilter] = useState<"all" | "instagram" | "campus">("all");
  const [viewMode, setViewMode] = useState<"interactive" | "grid">("interactive");
  const [aligned, setAligned] = useState(false);
  const [dropVersion, setDropVersion] = useState(0);
  const [activeDispatchId, setActiveDispatchId] = useState<string | null>(() => {
    if (!initialDispatchId) return null;
    return items.some((i) => i.id === initialDispatchId) ? initialDispatchId : null;
  });

  const [prevInitialDispatchId, setPrevInitialDispatchId] = useState(initialDispatchId);
  if (initialDispatchId !== prevInitialDispatchId) {
    setPrevInitialDispatchId(initialDispatchId);
    setActiveDispatchId(
      initialDispatchId && liveItems.some((i) => i.id === initialDispatchId)
        ? initialDispatchId
        : null
    );
  }

  const isReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let lastFetched = 0;

    const refreshNews = async () => {
      if (document.hidden) return;
      const now = Date.now();
      if (now - lastFetched < 30_000) return;
      lastFetched = now;
      try {
        const res = await fetch("/api/news", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { items?: PublicNewsItem[] };
        if (Array.isArray(data.items) && !cancelled) {
          setPolledItems(data.items);
        }
      } catch {
        // Keep current items if offline
      }
    };

    const initTimer = window.setTimeout(() => {
      void refreshNews();
    }, 1500);
    const interval = window.setInterval(() => {
      void refreshNews();
    }, 5 * 60 * 1000);
    const onVisibility = () => {
      if (!document.hidden) void refreshNews();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const filtered = useMemo(() => {
    if (filter === "instagram") {
      return liveItems.filter((i) => i.sourceType === "instagram" || i.sourceLabel.startsWith("@"));
    }
    if (filter === "campus") {
      return liveItems.filter((i) => i.sourceType !== "instagram" && !i.sourceLabel.startsWith("@"));
    }
    return liveItems;
  }, [liveItems, filter]);

  const activeItem = useMemo(
    () => (activeDispatchId ? liveItems.find((i) => i.id === activeDispatchId) ?? null : null),
    [activeDispatchId, liveItems]
  );

  const drawerList = useMemo(() => {
    if (!activeItem) return filtered;
    return filtered.some((i) => i.id === activeItem.id) ? filtered : liveItems;
  }, [activeItem, filtered, liveItems]);

  const activeIndex = activeItem ? drawerList.findIndex((i) => i.id === activeItem.id) : -1;
  const prevItem = activeIndex > 0 ? drawerList[activeIndex - 1] : null;
  const nextItem =
    activeIndex >= 0 && activeIndex < drawerList.length - 1 ? drawerList[activeIndex + 1] : null;

  const openDrawer = useCallback((id: string, el: HTMLButtonElement) => {
    triggerRef.current = el;
    setActiveDispatchId(id);
  }, []);

  const closeDrawer = useCallback(() => {
    setActiveDispatchId(null);
    requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!activeItem) return;
    const releaseLock = acquireScrollLock("news-drawer");
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeDrawer();
      } else if (e.key === "ArrowLeft" && prevItem) {
        setActiveDispatchId(prevItem.id);
      } else if (e.key === "ArrowRight" && nextItem) {
        setActiveDispatchId(nextItem.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      releaseLock();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeItem, closeDrawer, prevItem, nextItem]);

  const tabs: { id: "all" | "instagram" | "campus"; label: string }[] = [
    { id: "all", label: `All dispatches (${liveItems.length})` },
    { id: "instagram", label: "Instagram @cai.christlavasa" },
    { id: "campus", label: "Campus & Outreach" },
  ];

  const activeIsIg = activeItem
    ? activeItem.sourceType === "instagram" || activeItem.sourceLabel.startsWith("@")
    : false;
  const activeExternalHref = activeItem ? safeExternalUrl(activeItem.externalUrl) : null;

  const showInteractive = !isReducedMotion && viewMode === "interactive" && filtered.length > 0;
  const stageItems = filtered.slice(0, 6);
  const overflowItems = filtered.slice(6);

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-ink-dark/12 pb-5">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setFilter(tab.id);
                  setAligned(false);
                }}
                className={`cursor-pointer rounded-[2px] border px-4 py-2 font-mono text-xs transition-colors ${
                  active
                    ? "border-night-950 bg-night-950 text-ink-light"
                    : "border-ink-dark/18 bg-day-white text-ink-dark hover:border-night-950"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {!isReducedMotion && filtered.length > 0 ? (
          <div className="hidden items-center gap-2 lg:flex">
            {viewMode === "interactive" && (
              <>
                <button
                  type="button"
                  aria-pressed={aligned}
                  onClick={() => setAligned((prev) => !prev)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-ink-dark/18 bg-day-white px-3.5 py-2 font-mono text-xs text-ink-dark transition-colors hover:border-night-950"
                >
                  {aligned ? <ArrowsOutCardinal size={14} /> : <GridFour size={14} />}
                  {aligned ? "Release pile" : "Align to grid"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAligned(false);
                    setDropVersion((v) => v + 1);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-ink-dark/18 bg-day-white px-3.5 py-2 font-mono text-xs text-ink-dark transition-colors hover:border-night-950"
                >
                  <ArrowCounterClockwise size={14} />
                  Drop again
                </button>
              </>
            )}

            <button
              type="button"
              aria-pressed={viewMode === "grid"}
              onClick={() => setViewMode((m) => (m === "interactive" ? "grid" : "interactive"))}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border px-3.5 py-2 font-mono text-xs transition-colors ${
                viewMode === "grid"
                  ? "border-night-950 bg-night-950 text-ink-light"
                  : "border-ink-dark/18 bg-day-white text-ink-dark hover:border-night-950"
              }`}
            >
              <GridFour size={14} />
              {viewMode === "interactive" ? "Static grid" : "Playable desk"}
            </button>
          </div>
        ) : (
          <p className="font-mono text-xs text-ink-dark-muted">
            Showing {filtered.length} {filtered.length === 1 ? "dispatch" : "dispatches"}
          </p>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[2px] border border-ink-dark/12 bg-day-white p-10 text-center text-sm text-ink-dark-muted">
          No dispatches match this filter yet.
        </div>
      ) : (
        <>
          <div className="hidden lg:block">
            {showInteractive ? (
              <div>
                <p className="mb-3 font-mono text-xs text-ink-dark-muted">
                  Drag and toss cards freely across the page, align them into a reading grid, or
                  open any dispatch on-site.
                </p>
                <InteractiveNewsStage
                  items={stageItems}
                  aligned={aligned}
                  dropVersion={dropVersion}
                  drawerOpen={Boolean(activeItem)}
                  onOpen={openDrawer}
                />
                {overflowItems.length > 0 && (
                  <div className="mt-10">
                    <h2 className="mb-5 font-mono text-xs font-semibold tracking-[0.06em] text-ink-dark-muted">
                      Earlier dispatches
                    </h2>
                    <div className="grid grid-cols-3 gap-6">
                      {overflowItems.map((item) => (
                        <NewsGridCard key={item.id} item={item} onOpen={openDrawer} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-6">
                {filtered.map((item) => (
                  <NewsGridCard key={item.id} item={item} onOpen={openDrawer} />
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:hidden">
            {filtered.map((item) => (
              <NewsGridCard key={item.id} item={item} onOpen={openDrawer} />
            ))}
          </div>
        </>
      )}

      {/* INLINE DISPATCH READER DRAWER */}
      {activeItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dispatch-drawer-title"
          onClick={closeDrawer}
          className="fixed inset-0 z-50 flex justify-end bg-night-950/75 backdrop-blur-sm"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-2xl flex-col overflow-hidden border-l border-ink-dark/15 bg-day-white text-ink-dark shadow-2xl"
          >
            {/* Sticky Drawer Top Bar */}
            <div className="flex items-center justify-between gap-4 border-b border-ink-dark/12 bg-day-50 px-5 py-4 sm:px-7">
              <div className="flex min-w-0 flex-wrap items-center gap-2 font-mono text-xs text-ink-dark-muted">
                <span className="font-semibold text-gold-700">{activeItem.category}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  {activeIsIg && (
                    <InstagramLogo size={13} weight="bold" className="text-cobalt-500" />
                  )}
                  {activeItem.sourceLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatDate(activeItem.publishedAt)}</span>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeDrawer}
                aria-label="Close dispatch reader"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border border-ink-dark/20 bg-day-white text-ink-dark transition-colors hover:bg-night-950 hover:text-ink-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-500"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Story Content */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-7 sm:py-8">
              {activeItem.coverUrl ? (
                <div className="relative mb-6 aspect-[16/9] w-full overflow-hidden rounded-[2px] border border-ink-dark/12 bg-day-100">
                  <Image
                    src={activeItem.coverUrl}
                    alt={activeItem.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 640px"
                    unoptimized={Boolean(activeItem.coverUrl.startsWith("/api/media/"))}
                    className="object-cover object-[50%_35%]"
                  />
                </div>
              ) : (
                <div className="relative mb-6 flex aspect-[16/7] w-full items-end justify-between overflow-hidden rounded-[2px] bg-night-950 p-6 text-ink-light">
                  <svg
                    viewBox="0 0 220 140"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-8 -right-8 h-52 w-52 text-ink-light/15"
                  >
                    <circle cx="130" cy="60" r="56" stroke="currentColor" strokeWidth="1" />
                    <circle
                      cx="130"
                      cy="60"
                      r="38"
                      stroke="currentColor"
                      strokeWidth="1"
                      strokeDasharray="3 4"
                      className="text-gold-400/45"
                    />
                    <circle cx="130" cy="60" r="3" fill="currentColor" className="text-gold-400/70" />
                  </svg>
                  <span className="relative z-10 font-mono text-xs text-gold-400">
                    {activeItem.category}
                  </span>
                  <span className="relative z-10 font-mono text-[11px] tracking-[0.14em] text-ink-light-muted">
                    CAI Lavasa
                  </span>
                </div>
              )}

              <h2
                id="dispatch-drawer-title"
                className="text-2xl font-bold leading-tight tracking-tight text-ink-dark sm:text-3xl"
              >
                {activeItem.title}
              </h2>

              <div className="mt-6 border-t border-ink-dark/12 pt-6">
                <DispatchBody
                  bodyMarkdown={activeItem.bodyMarkdown}
                  summary={activeItem.summary}
                  sourceLabel={activeItem.sourceLabel}
                  category={activeItem.category}
                />
              </div>

              {activeExternalHref && (
                <div className="mt-8 border-t border-ink-dark/12 pt-5">
                  <a
                    href={activeExternalHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[2px] border border-cobalt-500/35 bg-day-50 px-4 py-2.5 font-mono text-xs font-semibold text-cobalt-700 transition-colors hover:border-cobalt-500 hover:bg-cobalt-500 hover:text-ink-light"
                  >
                    {activeIsIg ? "Open original Instagram post" : "Open original post"}
                    <ArrowUpRight size={14} weight="bold" />
                  </a>
                </div>
              )}
            </div>

            {/* Footer Prev / Next Controls */}
            <div className="flex items-center justify-between gap-3 border-t border-ink-dark/12 bg-day-50 px-5 py-4 sm:px-7">
              <button
                type="button"
                disabled={!prevItem}
                onClick={() => prevItem && setActiveDispatchId(prevItem.id)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-ink-dark/18 bg-day-white px-3.5 py-2 font-mono text-xs font-medium text-ink-dark transition-colors hover:border-night-950 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowLeft size={13} weight="bold" />
                Previous
              </button>

              <span className="font-mono text-xs text-ink-dark-muted">
                {activeIndex >= 0 ? `${activeIndex + 1} / ${drawerList.length}` : ""}
              </span>

              <button
                type="button"
                disabled={!nextItem}
                onClick={() => nextItem && setActiveDispatchId(nextItem.id)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-ink-dark/18 bg-day-white px-3.5 py-2 font-mono text-xs font-medium text-ink-dark transition-colors hover:border-night-950 disabled:cursor-not-allowed disabled:opacity-35"
              >
                Next
                <ArrowRight size={13} weight="bold" />
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
