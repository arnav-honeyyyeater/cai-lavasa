"use client";

import Image from "next/image";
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

export function FallingNewsSection({ items }: FallingNewsSectionProps) {
  const latest = items[0] ?? null;
  const isIg = latest ? latest.sourceType === "instagram" || latest.sourceLabel.startsWith("@") : false;
  const isApiMedia = Boolean(latest?.coverUrl?.startsWith("/api/media/"));

  return (
    <Section id="news" theme="day" surface="base" className="border-t border-ink-dark/10">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <KineticText
            as="h2"
            tone="day"
            text="News and Instagram dispatches"
            className="text-4xl font-bold leading-[1.06] tracking-tight text-ink-dark sm:text-5xl"
          />
          <p className="mt-4 max-w-[48ch] text-base leading-relaxed text-ink-dark-muted">
            Campus announcements and live updates from {SITE_INFO.instagramHandle}. Open the
            interactive newsroom to toss, arrange, and explore every dispatch.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button href="/news" variant="primary" tone="day">
              Explore interactive news
              <ArrowUpRight size={14} weight="bold" />
            </Button>
            <Button href={SITE_INFO.instagramUrl} external variant="secondary" tone="day">
              <InstagramLogo size={15} weight="bold" />
              Follow {SITE_INFO.instagramHandle}
              <ArrowUpRight size={14} weight="bold" />
            </Button>
          </div>

          <p className="mt-5 font-mono text-xs text-ink-dark-muted">
            {items.length} published {items.length === 1 ? "dispatch" : "dispatches"} · Playable
            newsroom &amp; full archive
          </p>
        </div>

        <div className="lg:col-span-7">
          <ScrollReveal variant="rise" delay={0.06}>
            {latest ? (
              <article className="group overflow-hidden rounded-[2px] border border-ink-dark/14 bg-day-white shadow-[0_14px_32px_rgba(10,21,48,0.08)] transition-colors hover:border-night-950/40">
                {latest.coverUrl ? (
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-day-100">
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
                  <div className="relative flex aspect-[16/9] w-full items-end justify-between overflow-hidden bg-night-950 p-6 text-ink-light">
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
                      <span className="font-semibold text-cobalt-500">Latest dispatch</span>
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
                    {isIg && <InstagramLogo size={14} weight="bold" className="text-cobalt-500" />}
                    {latest.sourceLabel}
                  </span>
                  {latest.externalUrl && (
                    <a
                      href={latest.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-cobalt-500 hover:underline"
                    >
                      {isIg ? "Open post" : "Read"}
                      <ArrowUpRight size={13} weight="bold" />
                    </a>
                  )}
                </div>
              </article>
            ) : (
              <div className="rounded-[2px] border border-ink-dark/12 bg-day-white p-10 text-center">
                <p className="text-sm text-ink-dark-muted">
                  No dispatches are published right now. Follow {SITE_INFO.instagramHandle} for live
                  announcements.
                </p>
              </div>
            )}
          </ScrollReveal>
        </div>
      </div>
    </Section>
  );
}
