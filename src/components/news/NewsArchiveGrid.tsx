"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import {
  ArrowCounterClockwise,
  ArrowsOutCardinal,
  ArrowUpRight,
  GridFour,
  InstagramLogo,
} from "@phosphor-icons/react";
import type { PublicNewsItem } from "@/components/home/FallingNewsSection";
import { InteractiveNewsStage } from "@/components/news/InteractiveNewsStage";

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

function NewsGridCard({ item }: { item: PublicNewsItem }) {
  const isIg = item.sourceType === "instagram" || item.sourceLabel.startsWith("@");
  const isApiMedia = Boolean(item.coverUrl?.startsWith("/api/media/"));

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-[2px] border border-ink-dark/12 bg-day-white transition-colors hover:border-night-950/40">
      <div>
        {item.coverUrl ? (
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-day-100">
            <Image
              src={item.coverUrl}
              alt={item.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              unoptimized={isApiMedia}
              className="object-cover object-[50%_35%]"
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
          <h2 className="mt-2.5 text-lg font-bold leading-snug text-ink-dark">{item.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-dark-muted">{item.summary}</p>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-ink-dark/10 px-6 py-3">
        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-dark-muted">
          {isIg && <InstagramLogo size={14} weight="bold" className="text-cobalt-500" />}
          {item.sourceLabel}
        </span>
        {item.externalUrl && (
          <a
            href={item.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-cobalt-500 hover:underline"
          >
            {isIg ? "Open on Instagram" : "Read source"}
            <ArrowUpRight size={13} weight="bold" />
          </a>
        )}
      </div>
    </article>
  );
}

export function NewsArchiveGrid({ items }: { items: PublicNewsItem[] }) {
  const [polledItems, setPolledItems] = useState<PublicNewsItem[] | null>(null);
  const liveItems = polledItems ?? items;
  const [filter, setFilter] = useState<"all" | "instagram" | "campus">("all");
  const [viewMode, setViewMode] = useState<"interactive" | "grid">("interactive");
  const [aligned, setAligned] = useState(false);
  const [dropVersion, setDropVersion] = useState(0);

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
        if (Array.isArray(data.items) && data.items.length > 0 && !cancelled) {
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

  const isReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const filtered = useMemo(() => {
    if (filter === "instagram") {
      return liveItems.filter((i) => i.sourceType === "instagram" || i.sourceLabel.startsWith("@"));
    }
    if (filter === "campus") {
      return liveItems.filter((i) => i.sourceType !== "instagram" && !i.sourceLabel.startsWith("@"));
    }
    return liveItems;
  }, [liveItems, filter]);

  const tabs: { id: "all" | "instagram" | "campus"; label: string }[] = [
    { id: "all", label: `All dispatches (${liveItems.length})` },
    { id: "instagram", label: "Instagram @cai.christlavasa" },
    { id: "campus", label: "Campus & Outreach" },
  ];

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

        {!isReducedMotion && filtered.length > 0 && (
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
                  Drag and toss cards freely across the page, or align them into a reading grid.
                </p>
                <InteractiveNewsStage
                  items={stageItems}
                  aligned={aligned}
                  dropVersion={dropVersion}
                />
                {overflowItems.length > 0 && (
                  <div className="mt-10">
                    <h2 className="mb-5 font-mono text-xs font-semibold tracking-[0.06em] text-ink-dark-muted">
                      Earlier dispatches
                    </h2>
                    <div className="grid grid-cols-3 gap-6">
                      {overflowItems.map((item) => (
                        <NewsGridCard key={item.id} item={item} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-6">
                {filtered.map((item) => (
                  <NewsGridCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:hidden">
            {filtered.map((item) => (
              <NewsGridCard key={item.id} item={item} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
