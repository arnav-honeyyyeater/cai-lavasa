"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Plus,
} from "@phosphor-icons/react";
import type { PublicPhoto } from "@/components/home/EventGallerySection";
import { Button } from "@/components/ui/Button";
import { ScrambleText } from "@/components/motion/ScrambleText";
import { SITE_INFO } from "@/content/site";
import { EASE_OUT, useIntroPhase } from "@/lib/intro-phase";
import { rubberband } from "@/lib/rubberband";
import {
  getLenis,
  isScrollLocked,
  registerScrollInterceptor,
} from "@/lib/smooth-scroll";

gsap.registerPlugin(ScrollTrigger);

export interface HeroGoal {
  id: string;
  code: string;
  title: string;
  summary: string;
  anchorX: number;
  anchorY: number;
  side: string;
}

interface HeroOrbGoalsProps {
  goals: HeroGoal[];
  photos?: PublicPhoto[];
  preloaderDone?: boolean;
}

interface WingLinkItem {
  title: string;
  href: string;
  image: string;
}

const emptySubscribe = () => () => {};

const LEFT_WINGS: WingLinkItem[] = [
  { title: "Committees", href: "#committees", image: "/photos/cinematic/035.webp" },
  { title: "Field Gallery", href: "#events", image: "/photos/cinematic/024.webp" },
  { title: "News & Instagram", href: "#news", image: "/news/ig-qwen4.webp" },
];

const RIGHT_WINGS: WingLinkItem[] = [
  { title: "Faculty Mentors", href: "#faculty", image: "/photos/cinematic/056.webp" },
  { title: "Student Builders", href: "#people", image: "/photos/cinematic/088.webp" },
  { title: "Dispatches & Issues", href: "/newsletter", image: "/news/ig-launch-vision.webp" },
];

// 5 evenly spaced radial positions along the top arc of the 650x650 orbital ring
const HOTSPOT_COORDS = [
  { left: "11%", top: "27%" },
  { left: "28.5%", top: "11%" },
  { left: "50%", top: "4%" },
  { left: "71.5%", top: "11%" },
  { left: "89%", top: "27%" },
] as const;

function HeroWingLink({
  item,
  index,
  align,
}: {
  item: WingLinkItem;
  index: number;
  align: "end" | "start";
}) {
  const isRightWing = align === "start";
  return (
    <Link
      href={item.href}
      className={`group relative w-full overflow-hidden px-3 py-4 text-xs tracking-[0.14em] uppercase whitespace-nowrap transition-colors duration-300 ${
        index !== 0 ? "border-t border-ink-light/14" : ""
      } ${align === "end" ? "text-right" : "text-left"}`}
    >
      <div
        aria-hidden="true"
        style={{ backgroundImage: `url(${item.image})` }}
        className={`absolute inset-0 scale-110 bg-cover bg-center brightness-[0.38] saturate-[0.88] transition-[clip-path,transform] duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-100 ${
          isRightWing
            ? "[clip-path:inset(0_100%_0_0)] group-hover:[clip-path:inset(0_0_0_0)]"
            : "[clip-path:inset(0_0_0_100%)] group-hover:[clip-path:inset(0_0_0_0)]"
        }`}
      />
      <span className="relative z-10 inline-flex items-center gap-2 font-medium text-ink-light/85 transition-[letter-spacing,color] duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:tracking-[0.19em] group-hover:text-ink-light">
        {item.title}
      </span>
    </Link>
  );
}

function CircularOrbitText({ text }: { text: string }) {
  const pathId = `cai-hero-orbit-path-${useId().replace(/:/g, "")}`;
  return (
    <svg className="h-full w-full -rotate-85 select-none" viewBox="0 0 400 400" aria-hidden="true">
      <defs>
        <path
          id={pathId}
          d="M 200,200 m -154,0 a 154,154 0 1,1 308,0 a 154,154 0 1,1 -308,0"
        />
      </defs>
      <text
        style={{ fontSize: 16.5, letterSpacing: "0.28em" }}
        className="fill-ink-light/88 font-semibold uppercase"
      >
        <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
          {text}
        </textPath>
      </text>
    </svg>
  );
}

/**
 * Focused 2-Stage Act I Observatory Hero (180dvh):
 * - Stage 1 (Totality): Live centered CAI Eclipse + corona, CircularText ring, and 6 wing links.
 * - Stage 2 (Strategic Pillars): CAI Eclipse glides down into a planetary horizon with 5 '+' nodes
 *   and Pillar 01 Education expanded by default with Prev / Next stepping through 01..05.
 */
export function HeroOrbGoals({ goals }: HeroOrbGoalsProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const starsRef = useRef<HTMLDivElement | null>(null);
  const discWrapRef = useRef<HTMLDivElement | null>(null);
  const orbitRingRef = useRef<HTMLDivElement | null>(null);
  const leftWingRef = useRef<HTMLDivElement | null>(null);
  const rightWingRef = useRef<HTMLDivElement | null>(null);
  const bottomDockRef = useRef<HTMLDivElement | null>(null);
  const stage1TitleRef = useRef<HTMLDivElement | null>(null);
  const stage2RubberRef = useRef<HTMLDivElement | null>(null);
  const stage2TopRef = useRef<HTMLDivElement | null>(null);
  const horizonArcRef = useRef<HTMLDivElement | null>(null);
  const isInViewRef = useRef(true);

  const phase = useIntroPhase();
  const reducedMotion = useReducedMotion();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const isReduced = mounted && Boolean(reducedMotion);

  const pillars = useMemo(() => goals.slice(0, 5), [goals]);

  const [stage, setStage] = useState<1 | 2>(1);
  const [isBlinking, setIsBlinking] = useState(false);
  const [openGoalId, setOpenGoalId] = useState<string | null>(null);
  const openGoalIdRef = useRef<string | null>(null);

  const desktopHeightDvh = 180;

  useEffect(() => {
    openGoalIdRef.current = openGoalId;
  }, [openGoalId]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === "undefined") return;
    section.dataset.offscreen = "false";
    const io = new IntersectionObserver(
      ([entry]) => {
        const visible = Boolean(entry?.isIntersecting);
        isInViewRef.current = visible;
        section.dataset.offscreen = visible ? "false" : "true";
      },
      { rootMargin: "150px 0px" }
    );
    io.observe(section);
    return () => io.disconnect();
  }, []);

  const stage2Visible = isReduced || stage === 2;
  const stage1Hidden = !isReduced && stage !== 1;
  const uiRevealed = isReduced || phase !== "sky";
  const discReady = isReduced || phase === "ui" || phase === "handoff" || phase === "done";

  // Gentle desktop pointer parallax on starfield
  useEffect(() => {
    if (isReduced || reducedMotion || !starsRef.current) return;
    const qx = gsap.quickTo(starsRef.current, "x", { duration: 0.9, ease: "power3.out" });
    const qy = gsap.quickTo(starsRef.current, "y", { duration: 0.9, ease: "power3.out" });

    const onMove = (e: PointerEvent) => {
      if (window.innerWidth < 1024 || !isInViewRef.current) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      qx(nx * -14);
      qy(ny * -10);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [isReduced, reducedMotion]);

  // 2-stage ScrollTrigger scrub (180dvh): Totality -> Five Strategic Pillars + Stage 2 rubberband detent
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || isReduced || reducedMotion) return;

    let blinkTimer: number | undefined;

    const STAGE2_DETENT_PR = 0.74;
    const DETENT_MAX_Y = 18;
    const DETENT_COOLDOWN_MS = 260;
    const DETENT_BREAKTHROUGH = 85;
    const RELEASE_DAMP_MS = 240;

    let detentState: "armed" | "engaged" | "released" = "armed";
    let detentPull = 0;
    let detentStretchY = 0;
    let detentSpringTimer: number | undefined;
    let detentTween: gsap.core.Tween | null = null;
    let bypassDetentUntil = 0;
    let engagedAt = 0;
    let releasedUntil = 0;
    let prevPr = 0;

    const getMetrics = () => {
      const rect = section.getBoundingClientRect();
      const sectionTop = rect.top + window.scrollY;
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
      return {
        sectionTop,
        scrollable,
        detentY: Math.round(sectionTop + STAGE2_DETENT_PR * scrollable),
      };
    };

    const applyStage2Stretch = (y: number) => {
      detentStretchY = y;
      const el = stage2RubberRef.current;
      if (!el) return;
      if (Math.abs(y) < 0.25) {
        detentStretchY = 0;
        el.style.transform = "";
      } else {
        el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
      }
    };

    const springStage2Back = (delayMs = 90, resetPull = true, duration = 0.46) => {
      window.clearTimeout(detentSpringTimer);
      detentSpringTimer = window.setTimeout(() => {
        detentSpringTimer = undefined;
        detentTween?.kill();
        if (Math.abs(detentStretchY) < 0.25) {
          if (resetPull) detentPull = 0;
          applyStage2Stretch(0);
          return;
        }
        const proxy = { y: detentStretchY };
        detentTween = gsap.to(proxy, {
          y: 0,
          duration,
          ease: "elastic.out(0.92, 0.72)",
          onUpdate: () => applyStage2Stretch(proxy.y),
          onComplete: () => {
            detentTween = null;
            if (resetPull) detentPull = 0;
            applyStage2Stretch(0);
          },
        });
      }, delayMs);
    };

    const cancelStage2StretchImmediate = () => {
      window.clearTimeout(detentSpringTimer);
      detentSpringTimer = undefined;
      detentTween?.kill();
      detentTween = null;
      detentPull = 0;
      applyStage2Stretch(0);
    };

    const bypassDetent = () => {
      bypassDetentUntil = performance.now() + 1400;
      detentState = "released";
      cancelStage2StretchImmediate();
    };

    const onAnchorClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('a[href^="#"], a[href^="/#"]')) {
        bypassDetent();
      }
    };

    document.addEventListener("click", onAnchorClick, true);
    window.addEventListener("cai-scroll-top", bypassDetent);
    window.addEventListener("cai-scroll-to", bypassDetent);
    window.addEventListener("hashchange", bypassDetent);

    const unregisterInterceptor = registerScrollInterceptor("hero-stage2-detent", (data) => {
      if (
        data.event.type !== "wheel" ||
        isScrollLocked() ||
        performance.now() < bypassDetentUntil
      ) {
        return true;
      }
      const lenis = getLenis();
      if (!lenis || lenis.isStopped) return true;

      const { sectionTop, scrollable, detentY } = getMetrics();

      if (detentState === "armed") {
        if (
          data.deltaY > 0 &&
          lenis.scroll >= sectionTop + 0.52 * scrollable &&
          lenis.scroll <= detentY + 36 &&
          lenis.targetScroll + data.deltaY >= detentY
        ) {
          detentState = "engaged";
          engagedAt = performance.now();
          detentPull = 0;
          if (data.event.cancelable) data.event.preventDefault();
          if (lenis.scroll < detentY - 12) {
            lenis.scrollTo(detentY, {
              duration: 0.3,
              easing: (t) => 1 - Math.pow(1 - t, 3),
              lock: false,
              force: true,
            });
          }
          const impulse = Math.min(70, Math.abs(lenis.velocity) * 2.5 + data.deltaY * 0.25);
          applyStage2Stretch(-rubberband(impulse, DETENT_MAX_Y, 0.55));
          springStage2Back(70, true);
          return false;
        }
        return true;
      }

      if (detentState === "engaged") {
        if (data.deltaY < -2) {
          detentState = "armed";
          detentPull = 0;
          springStage2Back(0, true, 0.35);
          return true;
        }
        if (data.deltaY > 0) {
          if (data.event.cancelable) data.event.preventDefault();
          const now = performance.now();
          detentTween?.kill();
          detentTween = null;

          if (now - engagedAt < DETENT_COOLDOWN_MS) {
            const cushion = Math.min(110, detentPull + data.deltaY * 0.45);
            detentPull = cushion;
            applyStage2Stretch(-rubberband(cushion, DETENT_MAX_Y, 0.55));
            springStage2Back(90, true);
            return false;
          }

          detentPull += data.deltaY;
          if (detentPull >= DETENT_BREAKTHROUGH) {
            detentState = "released";
            detentPull = 0;
            releasedUntil = now + RELEASE_DAMP_MS;
            springStage2Back(0, true, 0.4);
            lenis.scrollTo(
              Math.min(
                sectionTop + scrollable + 120,
                lenis.scroll + Math.min(110, Math.max(48, data.deltaY * 0.5))
              ),
              {
                duration: 0.32,
                easing: (t) => 1 - Math.pow(1 - t, 3),
                lock: false,
                force: true,
              }
            );
            return false;
          }

          applyStage2Stretch(-rubberband(detentPull, DETENT_MAX_Y, 0.55));
          springStage2Back(90, true);
          return false;
        }
        return false;
      }

      if (
        detentState === "released" &&
        performance.now() < releasedUntil &&
        data.deltaY > 80
      ) {
        data.deltaY = 80;
      }

      return true;
    });

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.22,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const pr = self.progress;

            if (
              pr < 0.42 ||
              (pr > 0.96 && performance.now() >= bypassDetentUntil)
            ) {
              if (detentState !== "armed") {
                detentState = "armed";
                cancelStage2StretchImmediate();
              }
            } else if (
              detentState === "armed" &&
              performance.now() >= bypassDetentUntil &&
              prevPr < STAGE2_DETENT_PR &&
              pr >= STAGE2_DETENT_PR &&
              pr < 0.94
            ) {
              const lenis = getLenis();
              if (lenis && !lenis.isStopped && lenis.velocity > 0.4) {
                detentState = "engaged";
                engagedAt = performance.now();
                detentPull = 0;
                const { detentY } = getMetrics();
                lenis.scrollTo(detentY, {
                  duration: 0.32,
                  easing: (t) => 1 - Math.pow(1 - t, 3),
                  lock: false,
                  force: true,
                });
                const impulse = Math.min(85, lenis.velocity * 3.2);
                applyStage2Stretch(-rubberband(impulse, DETENT_MAX_Y, 0.55));
                springStage2Back(60, true);
              }
            }
            prevPr = pr;

            const nextStage: 1 | 2 = pr >= 0.35 ? 2 : 1;
            setStage((prev) => {
              if (prev !== nextStage && nextStage === 2) {
                setIsBlinking(true);
                window.clearTimeout(blinkTimer);
                blinkTimer = window.setTimeout(() => setIsBlinking(false), 1200);
              }
              return prev === nextStage ? prev : nextStage;
            });

            if (pr < 0.22 && openGoalIdRef.current !== null) {
              setOpenGoalId(null);
            }
          },
        },
      });

      if (stage1TitleRef.current) {
        tl.fromTo(
          stage1TitleRef.current,
          { y: 0, opacity: 1 },
          { y: -18, opacity: 0, duration: 0.22, ease: "power2.inOut" },
          0.03
        );
      }
      if (bottomDockRef.current) {
        tl.fromTo(
          bottomDockRef.current,
          { y: 0, opacity: 1 },
          { y: 40, opacity: 0, duration: 0.24, ease: "power2.inOut" },
          0.04
        );
      }
      if (leftWingRef.current) {
        tl.fromTo(
          leftWingRef.current,
          { x: 0, opacity: 1 },
          { x: -100, opacity: 0, duration: 0.24, ease: "power2.inOut" },
          0.06
        );
      }
      if (rightWingRef.current) {
        tl.fromTo(
          rightWingRef.current,
          { x: 0, opacity: 1 },
          { x: 100, opacity: 0, duration: 0.24, ease: "power2.inOut" },
          0.06
        );
      }
      if (orbitRingRef.current) {
        tl.fromTo(
          orbitRingRef.current,
          { yPercent: 0, scale: 1, opacity: 1 },
          { yPercent: -65, scale: 2.2, opacity: 0, duration: 0.26, ease: "power2.inOut" },
          0.08
        );
      }
      if (discWrapRef.current) {
        tl.fromTo(
          discWrapRef.current,
          { y: "0vh", scale: 1, opacity: 1 },
          { y: "44vh", scale: 2.0, opacity: 1, duration: 0.36, ease: "power2.inOut" },
          0.08
        );
      }
      if (stage2TopRef.current) {
        tl.fromTo(
          stage2TopRef.current,
          { opacity: 0, y: 30 },
          { opacity: 1, y: 0, duration: 0.22, ease: "power2.out" },
          0.28
        );
      }
      if (horizonArcRef.current) {
        tl.fromTo(
          horizonArcRef.current,
          { opacity: 0, y: 80, scale: 0.92 },
          { opacity: 1, y: 0, scale: 1, duration: 0.22, ease: "power2.out" },
          0.3
        );
      }

      // Hold Stage 2 steady across the remainder of the 180dvh travel
      tl.to({}, { duration: 0.48 }, 0.52);
    }, section);

    return () => {
      unregisterInterceptor();
      cancelStage2StretchImmediate();
      document.removeEventListener("click", onAnchorClick, true);
      window.removeEventListener("cai-scroll-top", bypassDetent);
      window.removeEventListener("cai-scroll-to", bypassDetent);
      window.removeEventListener("hashchange", bypassDetent);
      section.dataset.theme = "night";
      window.clearTimeout(blinkTimer);
      ctx.revert();
    };
  }, [isReduced, reducedMotion]);

  // Close open hotspot popover on Escape or outside click
  useEffect(() => {
    const close = () => setOpenGoalId(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("click", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const sectionStyle: CSSProperties | undefined = isReduced
    ? undefined
    : ({ "--hero-stage-h": `${desktopHeightDvh}dvh` } as CSSProperties);

  return (
    <section
      id="goals"
      data-theme="night"
      ref={sectionRef}
      style={sectionStyle}
      className={`relative bg-night-950 text-ink-light ${
        isReduced ? "min-h-0" : "min-h-[var(--hero-stage-h)]"
      }`}
    >
      <div
        className={
          isReduced
            ? "relative overflow-hidden"
            : "sticky top-0 h-[100dvh] overflow-hidden"
        }
      >
        <div
          ref={stage2RubberRef}
          data-stage2-rubberband=""
          className={
            isReduced ? "relative" : "relative h-full w-full will-change-transform"
          }
        >
        {/* Drifting multi-depth cosmic starfield */}
        <div
          ref={starsRef}
          aria-hidden="true"
          className="stars-drift pointer-events-none absolute -inset-12"
        >
          <div
            className="stars-twinkle h-full w-full"
            style={{
              backgroundImage:
                "radial-gradient(1px 1px at 12% 20%, rgba(242,244,248,0.85) 80%, transparent), radial-gradient(1px 1px at 38% 14%, rgba(242,244,248,0.65) 80%, transparent), radial-gradient(1.3px 1.3px at 66% 24%, rgba(226,193,116,0.75) 80%, transparent), radial-gradient(1px 1px at 84% 44%, rgba(46,111,183,0.75) 80%, transparent), radial-gradient(1px 1px at 24% 66%, rgba(242,244,248,0.6) 80%, transparent), radial-gradient(1.2px 1.2px at 74% 78%, rgba(242,244,248,0.75) 80%, transparent)",
              backgroundSize: "380px 380px",
            }}
          />
        </div>

        {/* STAGE 1: TOTALITY HERO */}
        <div
          className={
            isReduced
              ? "md:relative md:flex md:min-h-[680px] md:w-full md:flex-col"
              : "relative h-full w-full"
          }
        >
          {/* PIXEL-LOCKED CENTRAL ECLIPSE + CORONA (rendered opaque behind WebGL canvas before crossfade) */}
          <div
            ref={discWrapRef}
            className="pointer-events-none absolute top-1/2 left-1/2 z-6 -translate-x-1/2 -translate-y-1/2 will-change-transform"
          >
            <div
              className={`relative flex h-[132px] w-[132px] items-center justify-center md:h-[180px] md:w-[180px] lg:h-[220px] lg:w-[220px] ${
                discReady ? "opacity-100" : "opacity-0"
              }`}
            >
              <div className="pointer-events-none absolute flex h-[388px] w-[388px] items-center justify-center mix-blend-screen md:h-[529px] md:w-[529px] lg:h-[647px] lg:w-[647px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/visuals/eclipse-corona.webp"
                  alt=""
                  aria-hidden="true"
                  className="eclipse-corona-motion eclipse-corona-mask h-full w-full object-cover"
                />
              </div>

              <div className="moon-rim-disk relative z-10 flex h-[132px] w-[132px] items-center justify-center overflow-hidden rounded-full border border-gold-400/35 bg-night-950 md:h-[180px] md:w-[180px] lg:h-[220px] lg:w-[220px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/cai-eclipse-emblem.webp"
                  alt="Centre for Artificial Intelligence official emblem"
                  className="h-full w-full rounded-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* SLIDE 1: CIRCULAR ORBIT TEXT */}
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
            <div ref={orbitRingRef} className="will-change-transform">
              <motion.div
                initial={{ scale: 1.55, opacity: 0, rotate: -28 }}
                animate={
                  uiRevealed
                    ? { scale: 1, opacity: 1, rotate: 0 }
                    : { scale: 1.55, opacity: 0, rotate: -28 }
                }
                transition={isReduced ? { duration: 0 } : { duration: 2.0, ease: EASE_OUT }}
                className="relative h-[248px] w-[248px] md:h-[310px] md:w-[310px] lg:h-[420px] lg:w-[420px]"
              >
                <CircularOrbitText text="CENTRE FOR ARTIFICIAL INTELLIGENCE · CHRIST LAVASA · " />
              </motion.div>
            </div>
          </div>

          {/* SLIDE 1: STRUCTURED 3-BAND OVERLAY */}
          <div
            className={`relative z-35 mx-auto flex flex-1 w-full max-w-[1260px] flex-col justify-between px-6 lg:px-14 ${
              isReduced ? "pt-16 pb-6" : "h-full pt-20 pb-8"
            } ${stage1Hidden ? "pointer-events-none" : ""}`}
          >
            <div
              ref={stage1TitleRef}
              className="pointer-events-none text-center will-change-transform"
            >
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={uiRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: -12 }}
                transition={isReduced ? { duration: 0 } : { duration: 0.45, ease: EASE_OUT }}
              >
                <p className="text-[11px] font-medium tracking-[0.22em] text-gold-400 uppercase">
                  {SITE_INFO.university}
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-light lg:text-[1.75rem]">
                  {SITE_INFO.name}
                </h1>
              </motion.div>
            </div>

            <div className="hidden flex-1 items-center justify-between md:flex">
              <div ref={leftWingRef} className="w-[152px] lg:w-[210px]">
                <div className="flex flex-col">
                  {LEFT_WINGS.map((item, idx) => (
                    <motion.div
                      key={item.href}
                      initial={{ opacity: 0, x: -36 }}
                      animate={uiRevealed ? { opacity: 1, x: 0 } : { opacity: 0, x: -36 }}
                      transition={
                        isReduced
                          ? { duration: 0 }
                          : {
                              duration: 1.1,
                              delay: phase === "ui" ? 0.05 + idx * 0.07 : 0.16 + idx * 0.07,
                              ease: EASE_OUT,
                            }
                      }
                    >
                      <HeroWingLink item={item} index={idx} align="end" />
                    </motion.div>
                  ))}
                </div>
              </div>

              <div ref={rightWingRef} className="w-[152px] lg:w-[210px]">
                <div className="flex flex-col">
                  {RIGHT_WINGS.map((item, idx) => (
                    <motion.div
                      key={item.href}
                      initial={{ opacity: 0, x: 36 }}
                      animate={uiRevealed ? { opacity: 1, x: 0 } : { opacity: 0, x: 36 }}
                      transition={
                        isReduced
                          ? { duration: 0 }
                          : {
                              duration: 1.1,
                              delay: phase === "ui" ? 0.05 + idx * 0.07 : 0.16 + idx * 0.07,
                              ease: EASE_OUT,
                            }
                      }
                    >
                      <HeroWingLink item={item} index={idx} align="start" />
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>

            <div ref={bottomDockRef} className="flex flex-col items-center gap-2.5 text-center">
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={uiRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                transition={
                  isReduced ? { duration: 0 } : { duration: 0.9, delay: 0.2, ease: EASE_OUT }
                }
                className="font-mono text-[11px] tracking-[0.2em] text-gold-400"
              >
                [ CHRIST LAVASA · BLOCK 4 ]
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={uiRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
                transition={
                  isReduced ? { duration: 0 } : { duration: 1.0, delay: 0.28, ease: EASE_OUT }
                }
                className="flex flex-wrap items-center justify-center gap-4"
              >
                <Button href="/register" variant="primary" tone="night">
                  Join CAI Lavasa
                  <ArrowUpRight size={14} weight="bold" />
                </Button>
              </motion.div>
              <motion.div
                initial={{ opacity: 0 }}
                animate={uiRevealed ? { opacity: 0.72 } : { opacity: 0 }}
                transition={
                  isReduced ? { duration: 0 } : { duration: 1.0, delay: 0.45, ease: EASE_OUT }
                }
                className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.2em] text-ink-light-muted uppercase"
              >
                <span>Scroll to explore</span>
                <ArrowDown size={12} weight="bold" />
              </motion.div>
            </div>
          </div>
        </div>

        {/* STAGE 2: FIVE STRATEGIC PILLARS & ORBITAL HORIZON */}
        <div
          className={
            isReduced ? "md:relative md:border-t md:border-ink-light/12 md:py-16" : "contents"
          }
        >
          <div
            ref={stage2TopRef}
            className={`mx-auto flex max-w-[1260px] flex-col items-start justify-between gap-4 px-5 md:flex-row md:gap-8 lg:px-14 ${
              isReduced
                ? "static opacity-100"
                : "absolute inset-x-0 top-20 z-35 opacity-0 md:top-24"
            } ${stage2Visible ? "pointer-events-auto" : "pointer-events-none"}`}
          >
            <div className="max-w-lg">
              <ScrambleText
                as="h2"
                play={stage2Visible}
                text={"Transforming university education\nthrough responsible AI."}
                className="text-xl font-bold leading-[1.08] tracking-tight text-ink-light sm:text-2xl lg:text-[2.25rem]"
              />
              <p className="mt-2 max-w-[46ch] text-xs leading-relaxed text-ink-light-muted sm:text-sm">
                Five strategic pillars guiding mentorship, student chapters, and campus outreach at
                Block 4. Inspect any orbital node below.
              </p>
            </div>
            <div className="shrink-0 pt-1">
              <Button href="#committees" variant="secondary" tone="night">
                Explore Committees
                <ArrowUpRight size={14} weight="bold" />
              </Button>
            </div>
          </div>

          <div
            ref={horizonArcRef}
            style={isReduced ? undefined : { top: "calc(50% + 44vh)" }}
            className={`${
              isReduced
                ? "relative top-0 left-0 z-40 mx-auto mt-14 h-[280px] w-[330px] translate-x-0 translate-y-0 overflow-visible opacity-100 sm:w-[420px] md:h-[360px] md:w-[520px] lg:w-[650px]"
                : "absolute left-1/2 z-40 h-[330px] w-[330px] -translate-x-1/2 -translate-y-1/2 opacity-0 sm:h-[420px] sm:w-[420px] md:h-[520px] md:w-[520px] lg:h-[650px] lg:w-[650px]"
            } ${stage2Visible ? "pointer-events-auto" : "pointer-events-none"}`}
          >
            <div
              className={
                isReduced
                  ? "pointer-events-none absolute inset-x-0 top-0 h-[360px] overflow-hidden"
                  : "pointer-events-none absolute inset-0"
              }
            >
              <svg
                viewBox="0 0 800 800"
                className={isReduced ? "h-[650px] w-[650px]" : "h-full w-full"}
                aria-hidden="true"
              >
                <circle
                  cx="400"
                  cy="400"
                  r="388"
                  fill="none"
                  stroke="rgba(242,244,248,0.42)"
                  strokeWidth="1.5"
                  strokeDasharray="14 10"
                />
              </svg>
            </div>

            <div className={isReduced ? "pointer-events-none relative h-[650px] w-[650px]" : "contents"}>
              {pillars.map((goal, idx) => {
                const pos = HOTSPOT_COORDS[idx] ?? HOTSPOT_COORDS[2];
                const isOpen = openGoalId === goal.id;
                const popoverPosition =
                  idx === 0
                    ? "left-0 translate-x-0 origin-bottom-left"
                    : idx === pillars.length - 1
                      ? "right-0 translate-x-0 origin-bottom-right"
                      : "left-1/2 -translate-x-1/2 origin-bottom";
                const prevGoal = pillars[(idx - 1 + pillars.length) % pillars.length];
                const nextGoal = pillars[(idx + 1) % pillars.length];

                return (
                  <div
                    key={goal.id}
                    style={{ left: pos.left, top: pos.top }}
                    onClick={(e) => e.stopPropagation()}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 ${
                      isOpen ? "z-50" : "z-10"
                    } ${stage2Visible ? "pointer-events-auto" : "pointer-events-none"}`}
                  >
                    <div className="relative flex flex-col items-center">
                      <span
                        className={`mb-2 font-mono text-[11px] font-medium whitespace-nowrap transition-colors ${
                          isOpen ? "text-gold-400" : "text-ink-light/85"
                        }`}
                      >
                        {goal.code}
                      </span>

                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-label={`${goal.code}: ${goal.title}`}
                        onClick={() => setOpenGoalId(isOpen ? null : goal.id)}
                        className={`group/pt relative z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-ink-light text-night-950 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400 ${
                          isOpen ? "scale-110 bg-gold-400" : "hover:scale-[1.16]"
                        } ${isBlinking ? "animate-node-blink" : ""}`}
                      >
                        {!isOpen && (
                          <span className="info-ping pointer-events-none absolute inset-0 rounded-full border border-ink-light transition-opacity duration-300 group-hover/pt:opacity-0" />
                        )}
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute -inset-2 rounded-full border border-ink-light/65 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            isOpen
                              ? "scale-100 opacity-100"
                              : "scale-50 opacity-0 group-hover/pt:scale-100 group-hover/pt:opacity-100"
                          }`}
                        />
                        <Plus
                          size={18}
                          weight="bold"
                          className={`transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            isOpen ? "rotate-45" : "group-hover/pt:rotate-90"
                          }`}
                        />
                      </button>

                      <div
                        role="region"
                        aria-hidden={!isOpen}
                        className={`absolute bottom-full mb-4 w-[min(82vw,260px)] rounded-[2px] border border-ink-light/18 bg-night-900/95 p-3.5 text-left shadow-2xl backdrop-blur-md transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] md:mb-5 md:w-64 md:p-4 lg:w-76 lg:p-5 ${popoverPosition} ${
                          isOpen
                            ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
                            : "pointer-events-none translate-y-2 scale-95 opacity-0"
                        }`}
                      >
                        <p className="font-mono text-xs font-semibold text-gold-400">{goal.code}</p>
                        <h3 className="mt-1 text-sm font-bold text-ink-light">{goal.title}</h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-ink-light-muted">
                          {goal.summary}
                        </p>

                        {pillars.length > 1 && (
                          <div className="mt-3.5 flex items-center justify-between border-t border-ink-light/14 pt-2.5">
                            <span className="font-mono text-[11px] text-ink-light-muted">
                              {String(idx + 1).padStart(2, "0")} /{" "}
                              {String(pillars.length).padStart(2, "0")}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                tabIndex={isOpen ? 0 : -1}
                                aria-label="Previous pillar"
                                onClick={() => prevGoal && setOpenGoalId(prevGoal.id)}
                                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] border border-ink-light/20 px-2 font-mono text-[11px] text-ink-light transition-colors hover:border-gold-400 hover:text-gold-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
                              >
                                <ArrowLeft size={11} weight="bold" />
                                Prev
                              </button>
                              <button
                                type="button"
                                tabIndex={isOpen ? 0 : -1}
                                aria-label="Next pillar"
                                onClick={() => nextGoal && setOpenGoalId(nextGoal.id)}
                                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] border border-ink-light/20 px-2 font-mono text-[11px] text-ink-light transition-colors hover:border-gold-400 hover:text-gold-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
                              >
                                Next
                                <ArrowRight size={11} weight="bold" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
