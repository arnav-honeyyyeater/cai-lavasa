"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { useReducedMotion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, InstagramLogo } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { SITE_INFO } from "@/content/site";

gsap.registerPlugin(ScrollTrigger);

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

const emptySubscribe = () => () => {};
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

export function FallingNewsSection({ items }: FallingNewsSectionProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const titleWrapTopRef = useRef<HTMLDivElement | null>(null);
  const titleWrapBottomRef = useRef<HTMLDivElement | null>(null);
  const subtextWrapRef = useRef<HTMLDivElement | null>(null);
  const actionsRef = useRef<HTMLDivElement | null>(null);
  const cardFlipRef = useRef<HTMLDivElement | null>(null);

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

  const reduced = useReducedMotion();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const isReduced = mounted && Boolean(reduced);

  const latest =
    liveItems.find((i) => i.sourceType === "instagram" || i.sourceLabel.startsWith("@")) ??
    liveItems[0] ??
    null;
  const isIg = latest ? latest.sourceType === "instagram" || latest.sourceLabel.startsWith("@") : false;
  const isApiMedia = Boolean(latest?.coverUrl?.startsWith("/api/media/"));

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    if (isReduced) {
      if (cardFlipRef.current) gsap.set(cardFlipRef.current, { rotateY: 0 });
      if (actionsRef.current) gsap.set(actionsRef.current, { opacity: 1, y: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true });

      // Heading split black wrap reveal: top half opens up, bottom half opens down
      if (titleWrapTopRef.current) {
        tl.fromTo(
          titleWrapTopRef.current,
          { scaleY: 1 },
          { scaleY: 0, duration: 0.7, ease: "power3.inOut" },
          0
        );
      }
      if (titleWrapBottomRef.current) {
        tl.fromTo(
          titleWrapBottomRef.current,
          { scaleY: 1 },
          { scaleY: 0, duration: 0.7, ease: "power3.inOut" },
          0
        );
      }

      // Subtext black wrap reveal
      if (subtextWrapRef.current) {
        tl.fromTo(
          subtextWrapRef.current,
          { scaleX: 1 },
          { scaleX: 0, duration: 0.65, ease: "power2.inOut" },
          0.28
        );
      }

      // CTA buttons and count gently rise in
      if (actionsRef.current) {
        tl.fromTo(
          actionsRef.current,
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.55, ease: "power2.out" },
          0.45
        );
      }

      // Slow, smooth, fluid 3D flip for the news image card
      if (cardFlipRef.current) {
        tl.fromTo(
          cardFlipRef.current,
          { rotateY: 180 },
          { rotateY: 0, duration: 1.25, ease: "power2.inOut" },
          0.08
        );
      }

      const st = ScrollTrigger.create({
        trigger: wrap,
        start: "top 86%",
        end: "bottom 14%",
        invalidateOnRefresh: true,
        onEnter: () => tl.play(),
        onEnterBack: () => tl.play(),
      });

      if (st.progress > 0 || wrap.getBoundingClientRect().top < window.innerHeight * 0.86) {
        tl.progress(1);
      }
    }, wrap);

    return () => ctx.revert();
  }, [isReduced, latest?.id]);

  return (
    <Section id="news" theme="day" surface="base" className="border-t border-ink-dark/10">
      <div ref={wrapRef} className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <div className="relative overflow-hidden">
            <h2 className="text-4xl font-bold leading-[1.06] tracking-tight text-ink-dark sm:text-5xl">
              News and Instagram dispatches
            </h2>
            {!isReduced && (
              <>
                <div
                  ref={titleWrapTopRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 z-20 h-1/2 origin-top bg-night-950 will-change-transform"
                />
                <div
                  ref={titleWrapBottomRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-1/2 origin-bottom bg-night-950 will-change-transform"
                />
              </>
            )}
          </div>

          <div className="relative mt-4 max-w-[48ch] overflow-hidden">
            <p className="text-base leading-relaxed text-ink-dark-muted">
              Campus announcements and live updates from {SITE_INFO.instagramHandle}. Open the
              interactive newsroom to toss, arrange, and explore every dispatch.
            </p>
            {!isReduced && (
              <div
                ref={subtextWrapRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 origin-right bg-night-950 will-change-transform"
              />
            )}
          </div>

          <div ref={actionsRef}>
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
              {liveItems.length} published {liveItems.length === 1 ? "dispatch" : "dispatches"} · Playable
              newsroom &amp; full archive
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 [perspective:1200px]">
          {latest ? (
            <div
              ref={cardFlipRef}
              className="relative [transform-style:preserve-3d] will-change-transform"
            >
              {/* Back face shown before the slow flip completes */}
              <div
                aria-hidden="true"
                className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-[2px] border border-gold-400/30 bg-night-950 p-8 text-center [backface-visibility:hidden] [transform:rotateY(180deg)]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/cai-eclipse-emblem.webp"
                  alt=""
                  className="h-20 w-20 rounded-full border border-gold-400/40 object-cover"
                />
                <span className="font-mono text-xs tracking-[0.16em] text-gold-400">
                  CAI Lavasa · Dispatch
                </span>
              </div>

              {/* Front face */}
              <article className="group overflow-hidden rounded-[2px] border border-ink-dark/14 bg-day-white shadow-[0_14px_32px_rgba(10,21,48,0.08)] transition-colors [backface-visibility:hidden] [transform:rotateY(0deg)] hover:border-night-950/40">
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
            </div>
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
