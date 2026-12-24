"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Plus,
  X,
} from "@phosphor-icons/react";
import type { PublicPhoto } from "@/components/home/EventGallerySection";
import { Button } from "@/components/ui/Button";
import { ScrambleText } from "@/components/motion/ScrambleText";
import { SITE_INFO } from "@/content/site";
import {
  buildDepthLoopSlots,
  computeDepthLoopPhotoFrame,
  smoothstep,
} from "@/lib/event-tunnel";
import { EASE_OUT, useIntroPhase } from "@/lib/intro-phase";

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

// 5 evenly spaced radial positions along the top arc of the 660x660 orbital ring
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

/**
 * Circular SVG Orbital Text Ring (ported from divulgacion.trioeclipses.es CircularText)
 */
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
 * Interactive 4-Beat Awwwards Observatory Hero:
 * - Slide 1 (Totality): Live centered CAI Eclipse + corona, CircularText ring, and 6 wing links.
 * - Slide 2 (Strategic Pillars): CAI Eclipse glides down into a lower planetary horizon with 5 '+' nodes.
 * - Slide 3 (Inside the CAI Logo): Camera returns to and dives straight into the CAI emblem, flying
 *   through symmetrical alternating quartet waves of all hosted event photographs.
 * - Out Transition (MANY MORE portal): Bold knockout typography zooms open to reveal Daylight Act II
 *   (KineticManifesto) emerging cleanly from inside the text.
 */
export function HeroOrbGoals({ goals, photos = [] }: HeroOrbGoalsProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stickyStageRef = useRef<HTMLDivElement | null>(null);
  const starsRef = useRef<HTMLDivElement | null>(null);
  const discWrapRef = useRef<HTMLDivElement | null>(null);
  const coronaWrapRef = useRef<HTMLDivElement | null>(null);
  const portalRingRef = useRef<HTMLDivElement | null>(null);
  const orbitRingRef = useRef<HTMLDivElement | null>(null);
  const leftWingRef = useRef<HTMLDivElement | null>(null);
  const rightWingRef = useRef<HTMLDivElement | null>(null);
  const bottomDockRef = useRef<HTMLDivElement | null>(null);
  const stage1TitleRef = useRef<HTMLDivElement | null>(null);
  const tunnelGlowRef = useRef<HTMLDivElement | null>(null);
  const tunnelHeaderRef = useRef<HTMLDivElement | null>(null);
  const photoCardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardVisibleRef = useRef<boolean[]>([]);
  const isInViewRef = useRef(true);
  const openGoalIdRef = useRef<string | null>(null);
  const manyMoreLayerRef = useRef<HTMLDivElement | null>(null);
  const manyMoreMaskRef = useRef<HTMLDivElement | null>(null);
  const manyMoreBloomRef = useRef<HTMLDivElement | null>(null);
  const stage2TopRef = useRef<HTMLDivElement | null>(null);
  const horizonArcRef = useRef<HTMLDivElement | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const phase = useIntroPhase();
  const reducedMotion = useReducedMotion();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const isReduced = mounted && Boolean(reducedMotion);

  const [stage, setStage] = useState<1 | 2 | 3 | 4>(1);
  const [isBlinking, setIsBlinking] = useState(false);
  const [openGoalId, setOpenGoalId] = useState<string | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const lightboxOpenRef = useRef(false);

  const hasTunnel = photos.length > 0;
  const loopSlots = useMemo(() => buildDepthLoopSlots(photos.length), [photos.length]);
  const desktopHeightDvh = hasTunnel ? 360 : 210;

  useEffect(() => {
    lightboxOpenRef.current = lightboxIdx !== null;
  }, [lightboxIdx]);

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
  const discReady = isReduced || phase === "handoff" || phase === "done";
  const pillars = useMemo(() => goals.slice(0, 5), [goals]);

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

  // Continuous ScrollTrigger scrub: Slide 1 -> Slide 2 (Pillars) -> Slide 3 (Auto-looping Events) -> MANY MORE Portal
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || isReduced || reducedMotion) return;

    let blinkTimer: number | undefined;
    let snapTimer: number | undefined;
    let autoGlidingUntil = 0;
    let isExitingSlide3 = false;
    let anchorSuppressUntil = 0;
    let scrollDir: 1 | -1 = 1;
    let loopPhase = 0;
    let prevScrollProgress = 0;
    let stage3Envelope = 0;
    let wasTunnelVisible = false;
    const BASE_SPEED = 0.042;
    let vw = stickyStageRef.current?.clientWidth || window.innerWidth;
    let vh = stickyStageRef.current?.clientHeight || window.innerHeight;

    const clearPendingSnap = () => {
      if (snapTimer !== undefined) {
        window.clearTimeout(snapTimer);
        snapTimer = undefined;
      }
    };

    const suppressAutoGlide = () => {
      clearPendingSnap();
      isExitingSlide3 = false;
      autoGlidingUntil = 0;
      anchorSuppressUntil = performance.now() + 1400;
    };

    const onUserWheelInput = (e: WheelEvent) => {
      clearPendingSnap();
      if (isExitingSlide3) {
        // Only scrolling UP cancels the 3-second Slide 3 exit glide
        if (e.deltaY < -4) {
          isExitingSlide3 = false;
          autoGlidingUntil = 0;
        }
        return;
      }
      if (performance.now() < autoGlidingUntil) {
        autoGlidingUntil = 0;
      }
    };

    const onUserTouchStart = () => {
      clearPendingSnap();
      if (!isExitingSlide3 && performance.now() < autoGlidingUntil) {
        autoGlidingUntil = 0;
      }
    };

    const onAnchorClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('a[href^="#"]')) {
        suppressAutoGlide();
      }
    };

    const dispatchSmoothGlide = (targetY: number, duration: number, exitingSlide3 = false) => {
      isExitingSlide3 = exitingSlide3;
      autoGlidingUntil = performance.now() + duration * 1000 + 180;
      window.dispatchEvent(
        new CustomEvent("cai-scroll-to", {
          detail: { top: targetY, duration },
        })
      );
    };

    const updateTunnelFrames = (phaseVal: number, envelope: number) => {
      if (envelope <= 0.005) {
        if (!wasTunnelVisible) return;
        wasTunnelVisible = false;
        for (let i = 0; i < loopSlots.length; i += 1) {
          if (!cardVisibleRef.current[i]) continue;
          const el = photoCardRefs.current[i];
          if (!el) continue;
          el.style.opacity = "0";
          el.style.visibility = "hidden";
          el.style.pointerEvents = "none";
          el.style.zIndex = "1";
          cardVisibleRef.current[i] = false;
        }
        return;
      }

      wasTunnelVisible = true;
      for (let i = 0; i < loopSlots.length; i += 1) {
        const el = photoCardRefs.current[i];
        if (!el) continue;
        const frame = computeDepthLoopPhotoFrame(loopSlots[i], phaseVal, vw, vh);
        const finalOpacity = frame.opacity * envelope;
        if (!frame.visible || finalOpacity <= 0.004) {
          if (!cardVisibleRef.current[i]) continue;
          el.style.opacity = "0";
          el.style.visibility = "hidden";
          el.style.pointerEvents = "none";
          el.style.zIndex = "1";
          el.style.transform = "translate3d(-50%, -50%, 0) scale(0.42)";
          cardVisibleRef.current[i] = false;
        } else {
          if (!cardVisibleRef.current[i]) {
            el.style.visibility = "visible";
            cardVisibleRef.current[i] = true;
          }
          el.style.opacity = finalOpacity.toFixed(3);
          el.style.zIndex = String(frame.zIndex);
          el.style.pointerEvents = finalOpacity > 0.42 ? "auto" : "none";
          el.style.transform = `translate3d(calc(-50% + ${frame.x.toFixed(1)}px), calc(-50% + ${frame.y.toFixed(1)}px), 0) scale(${frame.scale.toFixed(3)})`;
        }
      }
    };

    const tickTunnel = (_time: number, deltaMs: number) => {
      if (!hasTunnel || document.hidden || stage3Envelope <= 0.005) return;
      const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
      if (!lightboxOpenRef.current) {
        loopPhase = (((loopPhase + BASE_SPEED * dt) % 1) + 1) % 1;
        updateTunnelFrames(loopPhase, stage3Envelope);
      }
    };

    const onResize = () => {
      vw = stickyStageRef.current?.clientWidth || window.innerWidth;
      vh = stickyStageRef.current?.clientHeight || window.innerHeight;
      if (hasTunnel) updateTunnelFrames(loopPhase, stage3Envelope);
    };

    let ro: ResizeObserver | null = null;
    if (hasTunnel && typeof ResizeObserver !== "undefined" && stickyStageRef.current) {
      ro = new ResizeObserver(onResize);
      ro.observe(stickyStageRef.current);
    }
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("wheel", onUserWheelInput, { passive: true });
    window.addEventListener("touchstart", onUserTouchStart, { passive: true });
    window.addEventListener("hashchange", suppressAutoGlide);
    window.addEventListener("cai-scroll-top", suppressAutoGlide);
    document.addEventListener("click", onAnchorClick, true);
    if (hasTunnel) {
      gsap.ticker.add(tickTunnel);
    }

    const ctx = gsap.context(() => {
      if (hasTunnel) {
        updateTunnelFrames(0, 0);

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.4,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const pr = self.progress;
              const delta = pr - prevScrollProgress;
              prevScrollProgress = pr;
              if (Math.abs(delta) > 0.0001) {
                scrollDir = delta > 0 ? 1 : -1;
              }

              if (isExitingSlide3 && performance.now() >= autoGlidingUntil) {
                isExitingSlide3 = false;
              }
              if (pr <= 0.03) {
                isExitingSlide3 = false;
              }

              stage3Envelope =
                smoothstep(0.34, 0.41, pr) * (1 - smoothstep(0.79, 0.84, pr));
              updateTunnelFrames(loopPhase, stage3Envelope);

              const now = performance.now();
              if (now >= autoGlidingUntil && now >= anchorSuppressUntil) {
                const sectionTop = section.offsetTop;
                const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);

                // Transition Zone 1 (Start of Slide 3): End of Slide 2 -> settle at Slide 3 entry
                if (scrollDir > 0 && pr >= 0.275 && pr < 0.425) {
                  clearPendingSnap();
                  snapTimer = window.setTimeout(() => {
                    dispatchSmoothGlide(sectionTop + 0.425 * scrollable, 0.9);
                  }, 60);
                } else if (scrollDir < 0 && pr > 0.24 && pr <= 0.44) {
                  clearPendingSnap();
                  snapTimer = window.setTimeout(() => {
                    dispatchSmoothGlide(sectionTop + 0.21 * scrollable, 0.85);
                  }, 120);
                }
                // Slide 3 scroll down: exit smoothly in 3.0 seconds regardless of floating video progress
                else if (scrollDir > 0 && pr >= 0.43 && pr < 0.78) {
                  clearPendingSnap();
                  dispatchSmoothGlide(sectionTop + section.offsetHeight, 3.0, true);
                }
                // MANY MORE rubber-band portal zone: auto-slide out into Daylight Act II or back into Slide 3
                else if (pr >= 0.78 && pr < 0.995) {
                  clearPendingSnap();
                  if (scrollDir > 0) {
                    dispatchSmoothGlide(sectionTop + section.offsetHeight, 1.35, true);
                  } else if (pr <= 0.985) {
                    snapTimer = window.setTimeout(() => {
                      dispatchSmoothGlide(sectionTop + 0.68 * scrollable, 0.95);
                    }, 160);
                  }
                }
              }

              const nextStage: 1 | 2 | 3 | 4 =
                pr < 0.09 ? 1 : pr < 0.31 ? 2 : pr < 0.84 ? 3 : 4;
              setStage((prev) => {
                if (prev !== nextStage && nextStage === 2) {
                  setIsBlinking(true);
                  window.clearTimeout(blinkTimer);
                  blinkTimer = window.setTimeout(() => setIsBlinking(false), 1600);
                }
                return prev === nextStage ? prev : nextStage;
              });
              if ((pr < 0.1 || pr >= 0.28) && openGoalIdRef.current !== null) {
                setOpenGoalId(null);
              }
            },
          },
        });

        // SLIDE 1 -> SLIDE 2: Explicit fromTo so reverse scroll ALWAYS restores Slide 1 cleanly
        if (stage1TitleRef.current) {
          tl.fromTo(
            stage1TitleRef.current,
            { y: 0, opacity: 1 },
            { y: -18, opacity: 0, duration: 0.06, ease: "power2.inOut" },
            0.01
          );
        }
        if (bottomDockRef.current) {
          tl.fromTo(
            bottomDockRef.current,
            { y: 0, opacity: 1 },
            { y: 40, opacity: 0, duration: 0.07, ease: "power2.inOut" },
            0.01
          );
        }
        if (leftWingRef.current) {
          tl.fromTo(
            leftWingRef.current,
            { x: 0, opacity: 1 },
            { x: -100, opacity: 0, duration: 0.07, ease: "power2.inOut" },
            0.02
          );
        }
        if (rightWingRef.current) {
          tl.fromTo(
            rightWingRef.current,
            { x: 0, opacity: 1 },
            { x: 100, opacity: 0, duration: 0.07, ease: "power2.inOut" },
            0.02
          );
        }
        if (orbitRingRef.current) {
          tl.fromTo(
            orbitRingRef.current,
            { yPercent: 0, scale: 1, opacity: 1 },
            { yPercent: -65, scale: 2.2, opacity: 0, duration: 0.08, ease: "power2.inOut" },
            0.02
          );
        }
        if (discWrapRef.current) {
          tl.fromTo(
            discWrapRef.current,
            { y: "0vh", scale: 1, opacity: 1 },
            { y: "44vh", scale: 2.0, opacity: 1, duration: 0.11, ease: "power2.inOut" },
            0.02
          );
        }
        if (stage2TopRef.current) {
          tl.fromTo(
            stage2TopRef.current,
            { opacity: 0, y: 36 },
            { opacity: 1, y: 0, duration: 0.07, ease: "power2.out" },
            0.1
          );
        }
        if (horizonArcRef.current) {
          tl.fromTo(
            horizonArcRef.current,
            { opacity: 0, y: 90, scale: 0.92 },
            { opacity: 1, y: 0, scale: 1, duration: 0.07, ease: "power2.out" },
            0.11
          );
        }

        // SLIDE 2 -> SLIDE 3: Smooth background recession of CAI logo + circle boundary while Slide 3 flows over it
        if (stage2TopRef.current) {
          tl.to(
            stage2TopRef.current,
            { opacity: 0, y: -28, duration: 0.06, ease: "power2.inOut", immediateRender: false },
            0.27
          );
        }
        if (horizonArcRef.current) {
          tl.to(
            horizonArcRef.current,
            { opacity: 0, y: 24, scale: 0.88, duration: 0.065, ease: "power2.inOut", immediateRender: false },
            0.27
          );
        }
        if (coronaWrapRef.current) {
          tl.fromTo(
            coronaWrapRef.current,
            { opacity: 1 },
            { opacity: 0.18, duration: 0.08, ease: "power2.inOut" },
            0.28
          );
          tl.to(
            coronaWrapRef.current,
            { opacity: 0, duration: 0.06, ease: "power2.inOut", immediateRender: false },
            0.78
          );
        }
        if (discWrapRef.current) {
          tl.to(
            discWrapRef.current,
            { y: "0vh", scale: 1.35, opacity: 0.22, duration: 0.11, ease: "power2.inOut", immediateRender: false },
            0.275
          );
          tl.to(
            discWrapRef.current,
            { opacity: 0, duration: 0.06, ease: "power2.inOut", immediateRender: false },
            0.81
          );
        }
        if (portalRingRef.current) {
          tl.fromTo(
            portalRingRef.current,
            { scale: 1.65, opacity: 0 },
            { scale: 1.48, opacity: 0.26, duration: 0.1, ease: "power2.inOut" },
            0.29
          );
          tl.to(
            portalRingRef.current,
            { opacity: 0, duration: 0.06, ease: "power2.inOut", immediateRender: false },
            0.81
          );
        }

        // SLIDE 3: Arranged Auto-Flowing 3D Event Showcase (0.34..0.86)
        if (tunnelGlowRef.current) {
          tl.fromTo(
            tunnelGlowRef.current,
            { opacity: 0, scale: 0.75 },
            { opacity: 0.78, scale: 1, duration: 0.07, ease: "power2.out" },
            0.34
          );
          tl.to(
            tunnelGlowRef.current,
            { opacity: 0, scale: 1.18, duration: 0.05, ease: "power2.in", immediateRender: false },
            0.81
          );
        }
        if (tunnelHeaderRef.current) {
          tl.fromTo(
            tunnelHeaderRef.current,
            { opacity: 0, scale: 0.94, y: 20 },
            { opacity: 1, scale: 1, y: 0, duration: 0.07, ease: "power2.out" },
            0.35
          );
          tl.to(
            tunnelHeaderRef.current,
            { opacity: 0, y: -24, scale: 0.96, duration: 0.05, ease: "power2.in", immediateRender: false },
            0.81
          );
        }

        // OUT TRANSITION: "MANY MORE" emerges out of the zooming CAI logo into Daylight Slide 4
        if (manyMoreLayerRef.current) {
          tl.fromTo(
            manyMoreLayerRef.current,
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.04, ease: "power2.out" },
            0.84
          );
        }
        if (manyMoreMaskRef.current) {
          tl.fromTo(
            manyMoreMaskRef.current,
            { scale: 0.62, opacity: 1 },
            { scale: 1, opacity: 1, duration: 0.055, ease: "back.out(1.25)" },
            0.84
          );
          tl.to(
            manyMoreMaskRef.current,
            { scale: 18, duration: 0.09, ease: "power3.in", immediateRender: false },
            0.9
          );
          tl.to(
            manyMoreMaskRef.current,
            { opacity: 0, duration: 0.035, ease: "power2.in", immediateRender: false },
            0.955
          );
        }
        if (manyMoreBloomRef.current) {
          tl.fromTo(
            manyMoreBloomRef.current,
            { scale: 0.15, opacity: 0 },
            { scale: 16, opacity: 1, duration: 0.065, ease: "power3.in" },
            0.925
          );
        }

        // Normalize total timeline duration to 1.0
        tl.to({}, { duration: 0.01 }, 0.99);
      } else {
        // Fallback 2-stage timeline when no hosted event photographs exist
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.65,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const nextStage: 1 | 2 = self.progress > 0.48 ? 2 : 1;
              setStage((prev) => {
                if (prev !== nextStage && nextStage === 2) {
                  setIsBlinking(true);
                  window.clearTimeout(blinkTimer);
                  blinkTimer = window.setTimeout(() => setIsBlinking(false), 1600);
                }
                return prev === nextStage ? prev : nextStage;
              });
              if (self.progress <= 0.35) {
                setOpenGoalId(null);
              }
            },
          },
        });

        if (bottomDockRef.current) {
          tl.to(
            bottomDockRef.current,
            { y: 40, opacity: 0, duration: 0.28, ease: "power2.inOut" },
            0.05
          );
        }
        if (leftWingRef.current) {
          tl.to(
            leftWingRef.current,
            { x: -90, opacity: 0, duration: 0.3, ease: "power2.inOut" },
            0.08
          );
        }
        if (rightWingRef.current) {
          tl.to(
            rightWingRef.current,
            { x: 90, opacity: 0, duration: 0.3, ease: "power2.inOut" },
            0.08
          );
        }
        if (orbitRingRef.current) {
          tl.to(
            orbitRingRef.current,
            { yPercent: -65, scale: 2.2, opacity: 0, duration: 0.28, ease: "power2.inOut" },
            0.1
          );
        }
        if (discWrapRef.current) {
          tl.to(
            discWrapRef.current,
            { y: "44vh", scale: 2.0, duration: 0.42, ease: "power2.inOut" },
            0.1
          );
        }
        if (stage2TopRef.current) {
          tl.fromTo(
            stage2TopRef.current,
            { opacity: 0, y: 36 },
            { opacity: 1, y: 0, duration: 0.26, ease: "power2.out" },
            0.38
          );
        }
        if (horizonArcRef.current) {
          tl.fromTo(
            horizonArcRef.current,
            { opacity: 0, y: 90, scale: 0.92 },
            { opacity: 1, y: 0, scale: 1, duration: 0.26, ease: "power2.out" },
            0.42
          );
        }
        tl.to({}, { duration: 0.32 }, 0.68);
      }
    }, section);

    return () => {
      clearPendingSnap();
      window.clearTimeout(blinkTimer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("wheel", onUserWheelInput);
      window.removeEventListener("touchstart", onUserTouchStart);
      window.removeEventListener("hashchange", suppressAutoGlide);
      window.removeEventListener("cai-scroll-top", suppressAutoGlide);
      document.removeEventListener("click", onAnchorClick, true);
      if (hasTunnel) {
        gsap.ticker.remove(tickTunnel);
      }
      ro?.disconnect();
      ctx.revert();
    };
  }, [hasTunnel, isReduced, loopSlots, photos.length, reducedMotion]);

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

  const closeLightbox = useCallback(() => {
    setLightboxIdx(null);
    lastTriggerRef.current?.focus();
  }, []);

  // Accessible Lightbox keyboard controls
  useEffect(() => {
    if (lightboxIdx === null || photos.length === 0) return;
    closeBtnRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeLightbox();
      }
      if (e.key === "ArrowRight") {
        setLightboxIdx((i) => (i === null ? null : (i + 1) % photos.length));
      }
      if (e.key === "ArrowLeft") {
        setLightboxIdx((i) => (i === null ? null : (i - 1 + photos.length) % photos.length));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeLightbox, lightboxIdx, photos.length]);

  const activePhoto = lightboxIdx !== null ? photos[lightboxIdx] : null;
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
      {/* UNIFIED STICKY OBSERVATORY STAGE (MOBILE, TABLET, DESKTOP) */}
      <div
        ref={stickyStageRef}
        className={
          isReduced
            ? "relative overflow-hidden"
            : "sticky top-0 h-[100dvh] overflow-hidden"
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

        {/* SLIDE 1 BLOCK (normal-flow min-h-[680px] under reduced-motion; full sticky 100dvh otherwise) */}
        <div
          className={
            isReduced
              ? "md:relative md:flex md:min-h-[680px] md:w-full md:flex-col"
              : "relative h-full w-full"
          }
        >
          {/* PIXEL-LOCKED CENTRAL ECLIPSE + CORONA (Slide 1 -> Slide 2 Horizon -> Slide 3 Background) */}
          <div
            ref={discWrapRef}
            className="pointer-events-none absolute top-1/2 left-1/2 z-6 -translate-x-1/2 -translate-y-1/2 will-change-transform"
          >
            <div
              className={`relative flex h-[132px] w-[132px] items-center justify-center md:h-[180px] md:w-[180px] lg:h-[220px] lg:w-[220px] ${
                discReady
                  ? isReduced
                    ? "opacity-100"
                    : "opacity-100 transition-opacity duration-1000 ease-in-out"
                  : "opacity-0"
              }`}
            >
              <div
                ref={coronaWrapRef}
                className="pointer-events-none absolute flex h-[388px] w-[388px] items-center justify-center mix-blend-screen will-change-[opacity] md:h-[529px] md:w-[529px] lg:h-[647px] lg:w-[647px]"
              >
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

          {/* SUBTLE BACKGROUND ORBITAL BOUNDARY RING (accompanies CAI logo in background of Slide 3) */}
          {!isReduced && hasTunnel && (
            <div
              ref={portalRingRef}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 z-5 h-[132px] w-[132px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold-400/35 opacity-0 will-change-transform md:h-[180px] md:w-[180px] lg:h-[220px] lg:w-[220px]"
            />
          )}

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

        {/* SLIDE 2 BLOCK: STRATEGIC PILLARS & ORBITAL HORIZON */}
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
                    : idx === 4
                      ? "right-0 translate-x-0 origin-bottom-right"
                      : "left-1/2 -translate-x-1/2 origin-bottom";
                return (
                  <div
                    key={goal.id}
                    style={{ left: pos.left, top: pos.top }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenGoalId(isOpen ? null : goal.id);
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 ${
                      stage2Visible ? "pointer-events-auto" : "pointer-events-none"
                    }`}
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
                        className={`pointer-events-none absolute bottom-full mb-4 w-[min(80vw,240px)] rounded-[2px] border border-ink-light/18 bg-night-900/95 p-3.5 text-left shadow-2xl backdrop-blur-md transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] md:mb-5 md:w-60 md:p-4 lg:w-72 lg:p-5 ${popoverPosition} ${
                          isOpen
                            ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
                            : "translate-y-2 scale-95 opacity-0"
                        }`}
                      >
                        <p className="font-mono text-xs font-semibold text-gold-400">{goal.code}</p>
                        <h3 className="mt-1 text-sm font-bold text-ink-light">{goal.title}</h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-ink-light-muted">
                          {goal.summary}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* SLIDE 3: ARRANGED 3D EVENT SHOWCASE + "MANY MORE" ZOOM PORTAL (FULL MOTION) */}
        {!isReduced && hasTunnel && (
          <>
            <div
              ref={tunnelGlowRef}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 z-8 h-[680px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 will-change-transform"
              style={{
                background:
                  "radial-gradient(circle, rgba(226,193,116,0.18) 0%, rgba(46,111,183,0.12) 38%, rgba(0,0,28,0) 72%)",
              }}
            />

            <div
              ref={tunnelHeaderRef}
              className="pointer-events-none absolute top-1/2 left-1/2 z-24 flex w-full max-w-md -translate-x-1/2 -translate-y-1/2 flex-col items-center px-6 text-center opacity-0 will-change-transform"
            >
              <h2 className="text-3xl font-bold leading-[1.05] tracking-tight text-ink-light drop-shadow-[0_4px_24px_rgba(0,0,28,0.85)] sm:text-4xl lg:text-[2.6rem]">
                Hosted Events &amp; Field Moments
              </h2>
              <p className="mt-3 max-w-[38ch] text-xs leading-relaxed text-ink-light-muted sm:text-sm">
                Documentary frames from VidyalAI school outreach, workshops, and CAI Lavasa
                sessions.
              </p>
              <div className={stage === 3 ? "pointer-events-auto mt-5" : "pointer-events-none mt-5"}>
                <Button href="#events" variant="secondary" tone="night">
                  Open Full Gallery
                  <ArrowUpRight size={14} weight="bold" />
                </Button>
              </div>
            </div>

            {photos.map((photo, idx) => (
              <div
                key={photo.id}
                ref={(el) => {
                  photoCardRefs.current[idx] = el;
                }}
                style={{ opacity: 0, visibility: "hidden", zIndex: 1 }}
                className="pointer-events-none absolute top-1/2 left-1/2 will-change-transform"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    lastTriggerRef.current = e.currentTarget;
                    setLightboxIdx(idx);
                  }}
                  aria-label={`View photograph ${idx + 1}: ${photo.caption}`}
                  className="group relative block aspect-[4/3] w-[128px] cursor-pointer overflow-hidden rounded-[6px] border border-ink-light/18 bg-night-900 shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400 sm:w-[155px] md:w-[175px] lg:w-[265px]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.src}
                    alt={photo.caption}
                    loading={idx < 8 ? "eager" : "lazy"}
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-night-950/90 via-night-950/45 to-transparent px-3 pt-6 pb-2 text-left text-[11px] leading-snug text-ink-light opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    {photo.caption}
                  </span>
                </button>
              </div>
            ))}

            {/* OUT TRANSITION: "MANY MORE" Typography Zoom Portal into Daylight Slide 4 */}
            <div
              ref={manyMoreLayerRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-55 overflow-hidden bg-day-50 opacity-0 will-change-transform"
            >
              {/* Daylight destination revealed through the cutout letters */}
              <div className="absolute inset-0 flex items-center justify-center bg-day-50 px-6 text-center">
                <p className="font-mono text-xs tracking-[0.22em] text-ink-dark/70 uppercase">
                  Block 4 Innovation Centre · CHRIST Lavasa
                </p>
              </div>

              {/* Knockout SVG mask zooming open through "MANY MORE" */}
              <div
                ref={manyMoreMaskRef}
                className="absolute inset-0 origin-center will-change-transform"
              >
                <svg
                  viewBox="0 0 1440 900"
                  preserveAspectRatio="xMidYMid slice"
                  className="h-full w-full"
                >
                  <defs>
                    <mask id="cai-many-more-mask">
                      <rect width="1440" height="900" fill="white" />
                      <text
                        x="720"
                        y="390"
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="black"
                        style={{
                          fontSize: 156,
                          fontWeight: 900,
                          letterSpacing: "-0.04em",
                        }}
                      >
                        MANY
                      </text>
                      <text
                        x="720"
                        y="530"
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="black"
                        style={{
                          fontSize: 156,
                          fontWeight: 900,
                          letterSpacing: "-0.04em",
                        }}
                      >
                        MORE
                      </text>
                    </mask>
                  </defs>
                  <rect
                    width="1440"
                    height="900"
                    className="fill-night-950"
                    mask="url(#cai-many-more-mask)"
                  />
                </svg>
              </div>

              {/* Soft Daylight bloom expanding from inside the text for a zero-seam handoff */}
              <div
                ref={manyMoreBloomRef}
                className="pointer-events-none absolute top-1/2 left-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full bg-day-50 opacity-0 will-change-transform"
              />
            </div>
          </>
        )}

        {/* REDUCED-MOTION STATIC SLIDE 3 PHOTO GRID (NORMAL FLOW, NO SCROLL TRAP) */}
        {isReduced && hasTunnel && (
          <div className="md:relative md:border-t md:border-ink-light/12 md:px-6 md:py-16 lg:px-14">
            <div className="mx-auto max-w-[1260px]">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight text-ink-light">
                    Hosted Events &amp; Field Moments
                  </h2>
                  <p className="mt-2 max-w-[54ch] text-sm text-ink-light-muted">
                    Documentary frames from VidyalAI school outreach, workshops, and CAI Lavasa
                    sessions.
                  </p>
                </div>
                <Button href="#events" variant="secondary" tone="night">
                  Open Full Gallery
                </Button>
              </div>
              <div className="mt-8 grid grid-cols-3 gap-4 lg:grid-cols-4">
                {photos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={(e) => {
                      lastTriggerRef.current = e.currentTarget;
                      setLightboxIdx(idx);
                    }}
                    aria-label={`View photograph ${idx + 1}: ${photo.caption}`}
                    className="group relative aspect-[4/3] cursor-pointer overflow-hidden rounded-[6px] border border-ink-light/16 bg-night-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.src}
                      alt={photo.caption}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
              <p className="mt-10 text-center text-sm font-semibold tracking-[0.22em] text-gold-400 uppercase">
                And many more
              </p>
            </div>
          </div>
        )}
      </div>

      {/* LIGHTBOX MODAL FOR TUNNEL PHOTOGRAPHS */}
      <AnimatePresence>
        {activePhoto && lightboxIdx !== null && (
          <motion.div
            key="hero-tunnel-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE_OUT }}
            role="dialog"
            aria-modal="true"
            aria-label="Event photograph viewer"
            onClick={closeLightbox}
            className="fixed inset-0 z-50 flex items-center justify-center bg-night-950/92 p-4 backdrop-blur-md sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[90dvh] w-full max-w-5xl flex-col items-center"
            >
              <div className="mb-3 flex w-full items-center justify-between font-mono text-xs text-ink-light-muted">
                <span>
                  {activePhoto.eventTitle || "VidyalAI Outreach"} · {lightboxIdx + 1} /{" "}
                  {photos.length}
                </span>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={closeLightbox}
                  aria-label="Close photograph viewer"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] border border-ink-light/25 text-ink-light hover:border-gold-400 hover:text-gold-400"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="relative flex w-full items-center justify-center overflow-hidden rounded-[2px] bg-night-900">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={activePhoto.id}
                    src={activePhoto.src}
                    alt={activePhoto.caption}
                    initial={isReduced ? false : { opacity: 0, scale: 0.985 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={isReduced ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.22, ease: EASE_OUT }}
                    className="max-h-[72dvh] w-auto object-contain"
                  />
                </AnimatePresence>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx((lightboxIdx - 1 + photos.length) % photos.length)
                  }
                  aria-label="Previous photograph"
                  className="absolute left-3 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[2px] bg-night-950/80 text-ink-light transition-colors hover:bg-gold-500 hover:text-night-950"
                >
                  <ArrowLeft size={18} weight="bold" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx((lightboxIdx + 1) % photos.length)}
                  aria-label="Next photograph"
                  className="absolute right-3 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[2px] bg-night-950/80 text-ink-light transition-colors hover:bg-gold-500 hover:text-night-950"
                >
                  <ArrowRight size={18} weight="bold" />
                </button>
              </div>

              <p className="mt-4 text-center text-sm text-ink-light">{activePhoto.caption}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
