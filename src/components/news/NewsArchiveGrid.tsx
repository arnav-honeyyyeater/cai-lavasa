"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, InstagramLogo } from "@phosphor-icons/react";
import type { PublicNewsItem } from "@/components/home/FallingNewsSection";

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

export function NewsArchiveGrid({ items }: { items: PublicNewsItem[] }) {
  const [filter, setFilter] = useState<"all" | "instagram" | "campus">("all");

  const filtered = useMemo(() => {
    if (filter === "instagram") {
      return items.filter((i) => i.sourceType === "instagram" || i.sourceLabel.startsWith("@"));
    }
    if (filter === "campus") {
      return items.filter((i) => i.sourceType !== "instagram" && !i.sourceLabel.startsWith("@"));
    }
    return items;
  }, [items, filter]);

  const tabs: { id: "all" | "instagram" | "campus"; label: string }[] = [
    { id: "all", label: `All dispatches (${items.length})` },
    { id: "instagram", label: "Instagram @cai.christlavasa" },
    { id: "campus", label: "Campus & Outreach" },
  ];

  return (
    <div>
      <div className="mb-10 flex flex-wrap gap-2 border-b border-ink-dark/12 pb-5">
        {tabs.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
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

      {filtered.length === 0 ? (
        <div className="rounded-[2px] border border-ink-dark/12 bg-day-white p-10 text-center text-sm text-ink-dark-muted">
          No dispatches match this filter yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const isIg = item.sourceType === "instagram" || item.sourceLabel.startsWith("@");
            const isApiMedia = Boolean(item.coverUrl?.startsWith("/api/media/"));
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between overflow-hidden rounded-[2px] border border-ink-dark/12 bg-day-white transition-colors hover:border-night-950/40"
              >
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
                        <circle
                          cx="130"
                          cy="60"
                          r="3"
                          fill="currentColor"
                          className="text-gold-400/70"
                        />
                      </svg>
                      <span className="relative z-10 font-mono text-xs text-gold-400">
                        {item.category}
                      </span>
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
                      {item.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-ink-dark-muted">
                      {item.summary}
                    </p>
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
          })}
        </div>
      )}
    </div>
  );
}
