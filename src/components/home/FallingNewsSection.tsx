"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, InstagramLogo } from "@phosphor-icons/react";
import { KineticText } from "@/components/motion/KineticText";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { SITE_INFO } from "@/content/site";

export interface PublicNewsItem {
  id: string;
  title: string;
  summary: string;
  bodyMarkdown?: string | null;
  category: string;
  sourceLabel: string;
  sourceType?: string;
  externalUrl: string | null;
  coverUrl: string | null;
  publishedAt: string;
}

interface FallingNewsSectionProps {
  items: PublicNewsItem[];
}

const IG_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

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

export function FallingNewsSection({ items }: FallingNewsSectionProps) {
  const [polledItems, setPolledItems] = useState<PublicNewsItem[] | null>(null);
  const liveItems = polledItems ?? items;

  // Auto-refresh from /api/news so new Instagram posts appear automatically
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
    }, IG_REFRESH_INTERVAL_MS);

    const onVisibility = () => {
      if (!document.hidden) {
        void refreshNews();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const latest =
    liveItems.find((i) => i.sourceType === "instagram" || i.sourceLabel.startsWith("@")) ??
    liveItems[0] ??
    null;
  const recentLedger = liveItems.filter((i) => i.id !== latest?.id).slice(0, 3);
  const isIg = latest ? latest.sourceType === "instagram" || latest.sourceLabel.startsWith("@") : false;
  const isApiMedia = Boolean(latest?.coverUrl?.startsWith("/api/media/"));
  const latestExternalHref = latest ? safeExternalUrl(latest.externalUrl) : null;

  return (
    <Section id="news" theme="day" surface="base" className="border-t border-ink-dark/10">
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <KineticText
            as="h2"
            tone="day"
            text="News and Instagram dispatches"
            className="text-4xl font-bold leading-[1.06] tracking-tight text-ink-dark sm:text-5xl"
          />

          <p className="mt-4 max-w-[48ch] text-base leading-relaxed text-ink-dark-muted">
            Campus announcements and live updates from {SITE_INFO.instagramHandle}. Open the
            newsroom to read full dispatches on-site and browse the complete archive.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button href="/news" variant="primary" tone="day">
              Open news &amp; dispatches
              <ArrowUpRight size={14} weight="bold" />
            </Button>
            <Button href={SITE_INFO.instagramUrl} external variant="secondary" tone="day">
              <InstagramLogo size={15} weight="bold" />
              Follow {SITE_INFO.instagramHandle}
              <ArrowUpRight size={14} weight="bold" />
            </Button>
          </div>

          <p className="mt-5 font-mono text-xs text-ink-dark-muted">
            {liveItems.length} published {liveItems.length === 1 ? "dispatch" : "dispatches"} ·
            On-site reader &amp; full archive
          </p>

          {recentLedger.length > 0 && (
            <div className="mt-8 border-t border-ink-dark/12 pt-5">
              <p className="font-mono text-[11px] font-semibold text-ink-dark-muted">
                More recent dispatches
              </p>
              <ul className="mt-3 divide-y divide-ink-dark/10">
                {recentLedger.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/news?dispatch=${encodeURIComponent(item.id)}`}
                      className="group -mx-2 flex items-start justify-between gap-3 rounded-[2px] px-2 py-3 transition-colors hover:bg-day-100/80"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-ink-dark-muted">
                          <span className="font-semibold text-gold-700">{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDate(item.publishedAt)}</span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-ink-dark transition-colors group-hover:text-cobalt-700">
                          {item.title}
                        </p>
                      </div>
                      <ArrowUpRight
                        size={14}
                        weight="bold"
                        className="mt-1 shrink-0 text-ink-dark-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-cobalt-700"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          {latest ? (
            <ScrollReveal variant="rise">
              <article className="group overflow-hidden rounded-[2px] border border-ink-dark/14 bg-day-white shadow-[0_14px_32px_rgba(10,21,48,0.06)] transition-colors hover:border-night-950/40">
                {latest.coverUrl ? (
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-day-100">
                    <Image
                      src={latest.coverUrl}
                      alt={latest.title}
                      fill
                      sizes="(max-width: 1024px) 100vw, 720px"
                      unoptimized={isApiMedia}
                      className="ev-thumb object-cover object-[50%_35%]"
                    />
                  </div>
                ) : (
                  <div className="relative flex aspect-[16/10] w-full items-end justify-between overflow-hidden bg-night-950 p-6 text-ink-light">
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
                      {latest.category}
                    </span>
                    <span className="relative z-10 font-mono text-[11px] tracking-[0.14em] text-ink-light-muted">
                      CAI Lavasa
                    </span>
                  </div>
                )}

                <div className="p-6 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-ink-dark-muted">
                    <span className="inline-flex items-center gap-2">
                      <span className="font-semibold text-cobalt-700">Latest dispatch</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-gold-700">{latest.category}</span>
                    </span>
                    <span>{formatDate(latest.publishedAt)}</span>
                  </div>
                  <h3 className="mt-3 text-2xl font-bold leading-snug tracking-tight text-ink-dark sm:text-[1.65rem]">
                    {latest.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink-dark-muted sm:text-base">
                    {latest.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-dark/10 px-6 py-3.5 sm:px-7">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-dark-muted">
                    {isIg && <InstagramLogo size={14} weight="bold" className="text-cobalt-700" />}
                    {latest.sourceLabel}
                  </span>
                  <div className="flex items-center gap-4">
                    <Link
                      href={`/news?dispatch=${encodeURIComponent(latest.id)}`}
                      className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-ink-dark hover:text-cobalt-700 hover:underline"
                    >
                      Read dispatch
                      <ArrowUpRight size={13} weight="bold" />
                    </Link>
                    {latestExternalHref && (
                      <a
                        href={latestExternalHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-cobalt-700 hover:underline"
                      >
                        {isIg ? "Open post" : "Source"}
                        <ArrowUpRight size={13} weight="bold" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            </ScrollReveal>
          ) : (
            <div className="rounded-[2px] border border-ink-dark/12 bg-day-white p-10 text-center">
              <p className="text-sm text-ink-dark-muted">
                No dispatches are published right now. Follow {SITE_INFO.instagramHandle} for live
                announcements.
              </p>
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}
