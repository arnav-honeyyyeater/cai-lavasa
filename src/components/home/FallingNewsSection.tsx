"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import Matter from "matter-js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, GridFour, InstagramLogo } from "@phosphor-icons/react";
import { KineticText } from "@/components/motion/KineticText";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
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

/**
 * 1:1 Manul Costa (manulcosta.com page-d9b51e29d0a3b354.js) Falling Physics -> Scroll Grid:
 * - Engine.create({ enableSleeping: true }), gravity.y = 0.6
 * - chamfer: { radius: 14 }, restitution: 0.1, friction: 0.5, frictionAir: 0.02, density: 0.003
 * - Interactive pointer grab & drag on pile + pinned ScrollTrigger morph into 3-col grid
 * - Styled cleanly on Daylight theme with @cai.christlavasa Instagram posts & thumbnails
 */
export function FallingNewsSection({ items }: FallingNewsSectionProps) {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [staticGrid, setStaticGrid] = useState(false);
  const isReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const visibleItems = useMemo(() => items.slice(0, 6), [items]);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage || visibleItems.length === 0) return;

    const isDesktop = window.innerWidth >= 1024;
    if (isReducedMotion || !isDesktop || staticGrid) {
      return;
    }

    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const cols = 3;
    const gap = 18;
    const padX = 20;
    const padY = 26;
    const cardW = Math.floor((width - padX * 2 - gap * (cols - 1)) / cols);
    const cardH = 268;

    const targets = visibleItems.map((_, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      return {
        x: padX + col * (cardW + gap) + cardW / 2,
        y: padY + row * (cardH + gap) + cardH / 2,
      };
    });

    const engine = Matter.Engine.create({ enableSleeping: true });
    engine.gravity.y = 0.6;

    const wallOpts = { isStatic: true, friction: 1 };
    const floor = Matter.Bodies.rectangle(width / 2, height + 25, width + 400, 50, wallOpts);
    const leftWall = Matter.Bodies.rectangle(-25, height / 2, 50, height * 6, wallOpts);
    const rightWall = Matter.Bodies.rectangle(width + 25, height / 2, 50, height * 6, wallOpts);

    const n = visibleItems.length;
    const bodies = visibleItems.map((_, i) => {
      const spawnX = n > 1 ? width * (0.16 + (0.68 * i) / (n - 1)) : width * 0.5;
      const spawnY = cardH / 2 + 16 + (i % 2) * 32;
      return Matter.Bodies.rectangle(spawnX, spawnY, cardW, cardH, {
        chamfer: { radius: 14 },
        restitution: 0.1,
        friction: 0.5,
        frictionAir: 0.02,
        density: 0.003,
        angle: (i % 2 === 0 ? 1 : -1) * (0.04 + i * 0.016),
      });
    });

    Matter.Composite.add(engine.world, [floor, leftWall, rightWall, ...bodies]);

    const mouse = Matter.Mouse.create(stage);
    const mouseEl = mouse.element as HTMLElement & {
      removeEventListener: HTMLElement["removeEventListener"];
    };
    const mouseWithWheel = mouse as Matter.Mouse & { mousewheel?: EventListener };
    if (mouseWithWheel.mousewheel) {
      mouseEl.removeEventListener("mousewheel", mouseWithWheel.mousewheel);
      mouseEl.removeEventListener("DOMMouseScroll", mouseWithWheel.mousewheel);
    }

    const mouseConstraint = Matter.MouseConstraint.create(engine, {
      mouse,
      constraint: { stiffness: 0.2, render: { visible: false } },
    });
    Matter.Composite.add(engine.world, mouseConstraint);

    let morph = 0;
    let isIntersecting = false;
    let rafId = 0;
    let lastTime = performance.now();

    const io = new IntersectionObserver(
      ([entry]) => {
        isIntersecting = entry.isIntersecting;
      },
      { threshold: 0.15 }
    );
    io.observe(stage);

    const morphTrigger = ScrollTrigger.create({
      trigger: stage,
      start: "top 75%",
      end: "center 35%",
      pin: false,
      scrub: 0.45,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        morph = Math.min(1, Math.max(0, (self.progress - 0.1) / 0.8));
      },
    });
    if (morphTrigger.progress === 1) {
      morph = 1;
    }

    const renderFrame = (now: number) => {
      const dt = Math.min(32, now - lastTime);
      lastTime = now;

      if (!document.hidden && isIntersecting && morph < 0.06) {
        Matter.Engine.update(engine, dt);
      }

      const eased = 1 - Math.pow(1 - morph, 3);

      bodies.forEach((body, idx) => {
        const el = cardRefs.current[idx];
        const target = targets[idx];
        if (!el || !target) return;

        const cx = body.position.x + (target.x - body.position.x) * eased;
        const cy = body.position.y + (target.y - body.position.y) * eased;
        const angle = body.angle * (1 - eased);

        el.style.width = `${cardW}px`;
        el.style.height = `${cardH}px`;
        el.style.transform = `translate3d(${(cx - cardW / 2).toFixed(1)}px, ${(
          cy -
          cardH / 2
        ).toFixed(1)}px, 0px) rotate(${angle.toFixed(4)}rad)`;
      });

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      io.disconnect();
      morphTrigger.kill();
      Matter.World.clear(engine.world, false);
      Matter.Engine.clear(engine);
    };
  }, [visibleItems, staticGrid, isReducedMotion]);

  return (
    <Section id="news" theme="day" surface="base" className="border-t border-ink-dark/10">
      <div ref={sectionRef}>
        <div className="max-w-2xl">
          <KineticText
            as="h2"
            tone="day"
            text="News and Instagram dispatches"
            className="text-4xl font-bold leading-[1.06] tracking-tight text-ink-dark sm:text-5xl"
          />
          <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-ink-dark-muted">
            Campus announcements and live updates from {SITE_INFO.instagramHandle}. Drag the
            cards below or continue scrolling to align them into the reading grid.
          </p>
        </div>

        <ScrollReveal variant="rise" delay={0.08}>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-ink-dark/10 py-3">
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={SITE_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.06em] text-ink-dark uppercase hover:text-cobalt-500"
            >
              <InstagramLogo size={15} weight="bold" />
              Follow {SITE_INFO.instagramHandle}
              <ArrowUpRight size={13} weight="bold" />
            </a>
            <Link
              href="/news"
              className="inline-flex items-center gap-1 text-xs font-semibold tracking-[0.06em] text-gold-700 uppercase hover:underline"
            >
              View full archive
              <ArrowUpRight size={13} weight="bold" />
            </Link>
          </div>

          {!isReducedMotion && (
            <button
              type="button"
              onClick={() => setStaticGrid((s) => !s)}
              className="hidden cursor-pointer items-center gap-1.5 font-mono text-xs text-ink-dark-muted transition-colors hover:text-ink-dark lg:inline-flex"
            >
              <GridFour size={14} />
              {staticGrid ? "Interactive pile view" : "Switch to static grid"}
            </button>
          )}
          </div>
        </ScrollReveal>

        {visibleItems.length === 0 ? (
          <div className="mt-10 rounded-[2px] border border-ink-dark/12 bg-day-white p-10 text-center">
            <p className="text-sm text-ink-dark-muted">
              No dispatches are published right now. Follow {SITE_INFO.instagramHandle} for live
              announcements.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-8 hidden lg:block">
              {isReducedMotion || staticGrid ? (
                <div className="grid grid-cols-3 gap-5">
                  {visibleItems.map((item) => (
                    <NewsCardBody key={item.id} item={item} />
                  ))}
                </div>
              ) : (
                <div
                  ref={stageRef}
                  className="relative h-[620px] w-full overflow-hidden rounded-[2px] border border-ink-dark/12 bg-day-50"
                >
                  {visibleItems.map((item, idx) => (
                    <div
                      key={item.id}
                      ref={(el) => {
                        cardRefs.current[idx] = el;
                      }}
                      className="absolute top-0 left-0 cursor-grab will-change-transform select-none active:cursor-grabbing"
                    >
                      <NewsCardBody item={item} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:hidden">
              {visibleItems.map((item, idx) => (
                <ScrollReveal key={item.id} variant="rise" delay={idx * 0.06}>
                  <NewsCardBody item={item} />
                </ScrollReveal>
              ))}
            </div>
          </>
        )}
      </div>
    </Section>
  );
}

function NewsCardBody({ item }: { item: PublicNewsItem }) {
  const isIg = item.sourceType === "instagram" || item.sourceLabel.startsWith("@");
  const isApiMedia = Boolean(item.coverUrl?.startsWith("/api/media/"));

  return (
    <article className="group flex h-full flex-col justify-between overflow-hidden rounded-[2px] border border-ink-dark/14 bg-day-white shadow-[0_12px_28px_rgba(10,21,48,0.08)] transition-colors hover:border-night-950/40">
      <div>
        {item.coverUrl ? (
          <div className="relative h-28 w-full overflow-hidden bg-day-100">
            <Image
              src={item.coverUrl}
              alt={item.title}
              fill
              sizes="(max-width: 1024px) 90vw, 400px"
              unoptimized={isApiMedia}
              className="ev-thumb object-cover object-[50%_35%]"
            />
          </div>
        ) : (
          <div className="relative flex h-28 w-full items-end justify-between overflow-hidden bg-night-950 p-4 text-ink-light">
            <svg
              viewBox="0 0 200 112"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute -top-6 -right-6 h-36 w-36 text-ink-light/15"
            >
              <circle cx="120" cy="48" r="46" stroke="currentColor" strokeWidth="1" />
              <circle
                cx="120"
                cy="48"
                r="30"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="3 4"
                className="text-gold-400/45"
              />
              <circle cx="120" cy="48" r="2.5" fill="currentColor" className="text-gold-400/70" />
            </svg>
            <span className="relative z-10 font-mono text-xs text-gold-400">
              {item.category}
            </span>
            <span className="relative z-10 font-mono text-[10px] tracking-[0.14em] text-ink-light-muted">
              CAI Lavasa
            </span>
          </div>
        )}
        <div className="p-4">
          <div className="flex items-center justify-between gap-2 font-mono text-xs text-ink-dark-muted">
            <span className="font-medium text-gold-700">{item.category}</span>
            <span>{formatDate(item.publishedAt)}</span>
          </div>
          <h3 className="mt-2 line-clamp-2 text-sm font-bold leading-snug text-ink-dark">
            {item.title}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-dark-muted">
            {item.summary}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-ink-dark/10 px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-dark-muted">
          {isIg && <InstagramLogo size={13} weight="bold" className="text-cobalt-500" />}
          {item.sourceLabel}
        </span>
        {item.externalUrl && (
          <a
            href={item.externalUrl}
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
  );
}
