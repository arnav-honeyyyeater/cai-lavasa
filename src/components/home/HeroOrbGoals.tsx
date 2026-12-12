"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowDown,
  ArrowUpRight,
  CaretDown,
  EnvelopeSimple,
  Plus,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { ScrambleText } from "@/components/motion/ScrambleText";
import { SITE_INFO } from "@/content/site";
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
  return (
    <svg
      className="h-full w-full -rotate-85 select-none"
      viewBox="0 0 400 400"
      aria-hidden="true"
    >
      <defs>
        <path
          id="cai-hero-orbit-path"
          d="M 200,200 m -154,0 a 154,154 0 1,1 308,0 a 154,154 0 1,1 -308,0"
        />
      </defs>
      <text
        style={{ fontSize: 16.5, letterSpacing: "0.28em" }}
        className="fill-ink-light/88 font-semibold uppercase"
      >
        <textPath href="#cai-hero-orbit-path" startOffset="50%" textAnchor="middle">
          {text}
        </textPath>
      </text>
    </svg>
  );
}

/**
 * Interactive 2-Stage Awwwards Observatory Hero:
 * - Stage 1 ("ui" -> "handoff" -> "done"): Live centered CAI Eclipse + corona, CircularText ring,
 *   and 6 flanking directional photo-wipe wing links.
 * - Stage 2 (ScrollTrigger scrub): Left/right wings glide out, CircularText dissolves upward,
 *   the exact same CAI Eclipse scales 2.3x down into a lower planetary horizon crowned by a
 *   dashed orbit of 5 pulsing '+' pillar hotspots + ScrambleText mission manifesto.
 */
export function HeroOrbGoals({ goals }: HeroOrbGoalsProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const starsRef = useRef<HTMLDivElement | null>(null);
  const discWrapRef = useRef<HTMLDivElement | null>(null);
  const orbitRingRef = useRef<HTMLDivElement | null>(null);
  const leftWingRef = useRef<HTMLDivElement | null>(null);
  const rightWingRef = useRef<HTMLDivElement | null>(null);
  const bottomDockRef = useRef<HTMLDivElement | null>(null);
  const stage2TopRef = useRef<HTMLDivElement | null>(null);
  const horizonArcRef = useRef<HTMLDivElement | null>(null);

  const phase = useIntroPhase();
  const reducedMotion = useReducedMotion();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const isReduced = mounted && Boolean(reducedMotion);

  const [stage2Active, setStage2Active] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);
  const [openGoalId, setOpenGoalId] = useState<string | null>(null);
  const [mobileOpenId, setMobileOpenId] = useState<string | null>(goals[0]?.id ?? null);

  const stage2Visible = isReduced || stage2Active;
  const stage1Hidden = !isReduced && stage2Active;
  const uiRevealed = isReduced || phase !== "sky";
  const discReady = isReduced || phase === "handoff" || phase === "done";
  const pillars = useMemo(() => goals.slice(0, 5), [goals]);

  // Gentle desktop pointer parallax on starfield
  useEffect(() => {
    if (isReduced || reducedMotion || window.innerWidth < 1024 || !starsRef.current) return;
    const qx = gsap.quickTo(starsRef.current, "x", { duration: 0.9, ease: "power3.out" });
    const qy = gsap.quickTo(starsRef.current, "y", { duration: 0.9, ease: "power3.out" });

    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      qx(nx * -14);
      qy(ny * -10);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [isReduced, reducedMotion]);

  // Continuous ScrollTrigger scrub from Stage 1 (Totality) -> Stage 2 (Orbital Horizon)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || isReduced || reducedMotion || window.innerWidth < 768) return;

    let blinkTimer: number | undefined;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.65,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const entered = self.progress > 0.48;
            setStage2Active((prev) => {
              if (!prev && entered) {
                setIsBlinking(true);
                window.clearTimeout(blinkTimer);
                blinkTimer = window.setTimeout(() => setIsBlinking(false), 1600);
              }
              return entered;
            });
            if (self.progress <= 0.35) {
              setOpenGoalId(null);
            }
          },
        },
      });

      // Stage 1 exits (0.05..0.38)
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

      // CircularText expands upward & fades out (0.10..0.38)
      if (orbitRingRef.current) {
        tl.to(
          orbitRingRef.current,
          { yPercent: -65, scale: 2.2, opacity: 0, duration: 0.28, ease: "power2.inOut" },
          0.1
        );
      }

      // Eclipse centerpiece glides down smoothly to form Stage 2 lower horizon (0.10..0.52)
      if (discWrapRef.current) {
        tl.to(
          discWrapRef.current,
          { y: "44vh", scale: 2.0, duration: 0.42, ease: "power2.inOut" },
          0.1
        );
      }

      // Stage 2 top manifesto row (0.38..0.64) + lower dashed orbital hotspots (0.42..0.68)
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

      // Resting full-opacity dwell window (0.68..1.0)
      tl.to({}, { duration: 0.32 }, 0.68);
    }, section);

    return () => {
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

  return (
    <section
      id="goals"
      data-theme="night"
      ref={sectionRef}
      className={`relative bg-night-950 text-ink-light ${
        isReduced ? "md:min-h-0" : "md:min-h-[210dvh]"
      }`}
    >
      {/* DESKTOP / TABLET STICKY OBSERVATORY STAGE */}
      <div
        className={`hidden md:block ${
          isReduced
            ? "md:relative md:overflow-hidden"
            : "md:sticky md:top-0 md:h-[100dvh] md:overflow-hidden"
        }`}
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

        {/* STAGE 1 BLOCK (normal-flow min-h-[680px] under reduced-motion; full sticky 100dvh otherwise) */}
        <div
          className={
            isReduced
              ? "md:relative md:flex md:min-h-[680px] md:w-full md:flex-col"
              : "relative h-full w-full"
          }
        >
          {/* PIXEL-LOCKED CENTRAL ECLIPSE + RADIALLY MASKED CORONA (Matches WebGL 220px/180px disc) */}
          <div
            ref={discWrapRef}
            className={`pointer-events-none absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 will-change-transform ${
              discReady
                ? isReduced
                  ? "opacity-100"
                  : "opacity-100 transition-opacity duration-1000 ease-in-out"
                : "opacity-0"
            }`}
          >
            <div className="relative flex h-[220px] w-[220px] items-center justify-center">
              {/* Soft radial solar corona blended smoothly with pure-black margins */}
              <div
                className="pointer-events-none absolute flex items-center justify-center mix-blend-screen"
                style={{ width: 647, height: 647 }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/visuals/eclipse-corona.webp"
                  alt=""
                  aria-hidden="true"
                  className="eclipse-corona-motion eclipse-corona-mask h-full w-full object-cover"
                />
              </div>

              {/* Crisp CAI Moon Disc with Nano Banana medallion */}
              <div className="moon-rim-disk relative z-10 flex h-[220px] w-[220px] items-center justify-center overflow-hidden rounded-full border border-gold-400/35 bg-night-950">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/cai-eclipse-emblem.webp"
                  alt="Centre for Artificial Intelligence official emblem"
                  className="h-full w-full rounded-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* STAGE 1: CIRCULAR ORBIT TEXT */}
          <div
            ref={orbitRingRef}
            className="pointer-events-none absolute top-1/2 left-1/2 z-30 -translate-x-1/2 -translate-y-1/2 will-change-transform"
          >
            <motion.div
              initial={{ scale: 1.55, opacity: 0, rotate: -28 }}
              animate={
                uiRevealed
                  ? { scale: 1, opacity: 1, rotate: 0 }
                  : { scale: 1.55, opacity: 0, rotate: -28 }
              }
              transition={isReduced ? { duration: 0 } : { duration: 2.0, ease: EASE_OUT }}
              className="relative h-[380px] w-[380px] lg:h-[420px] lg:w-[420px]"
            >
              <CircularOrbitText text="CENTRE FOR ARTIFICIAL INTELLIGENCE · CHRIST LAVASA · " />
            </motion.div>
          </div>

          {/* STAGE 1: STRUCTURED 3-BAND OVERLAY */}
          <div
            className={`relative z-35 mx-auto flex flex-1 w-full max-w-[1260px] flex-col justify-between px-6 lg:px-14 ${
              isReduced ? "pt-16 pb-6" : "h-full pt-20 pb-8"
            } ${stage1Hidden ? "pointer-events-none" : ""}`}
          >
            {/* Top band: accessible semantic Title + institutional kicker */}
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={
                uiRevealed && !stage1Hidden ? { opacity: 1, y: 0 } : { opacity: 0, y: -12 }
              }
              transition={isReduced ? { duration: 0 } : { duration: 0.45, ease: EASE_OUT }}
              className="pointer-events-none text-center"
            >
              <p className="text-[11px] font-medium tracking-[0.22em] text-gold-400 uppercase">
                {SITE_INFO.university}
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-light lg:text-[1.75rem]">
                {SITE_INFO.name}
              </h1>
            </motion.div>

            {/* Middle band: symmetric photo-wipe flanking wings */}
            <div className="flex flex-1 items-center justify-between">
              <div ref={leftWingRef} className="w-[180px] lg:w-[210px]">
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

              <div ref={rightWingRef} className="w-[180px] lg:w-[210px]">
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

            {/* Bottom band: coordinate tag, primary CTA & scroll cue */}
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

        {/* STAGE 2 BLOCK (normal-flow stacked under reduced-motion; overlaid sticky otherwise) */}
        <div className={isReduced ? "md:relative md:border-t md:border-ink-light/12 md:py-16" : "contents"}>
          {/* STAGE 2: TOP OBSERVATORY MANIFESTO ROW (SCRAMBLED REVEAL) */}
          <div
            ref={stage2TopRef}
            className={`mx-auto flex max-w-[1260px] items-start justify-between gap-8 px-6 lg:px-14 ${
              isReduced
                ? "md:static md:opacity-100"
                : "absolute inset-x-0 top-24 z-35 opacity-0"
            } ${stage2Visible ? "pointer-events-auto" : "pointer-events-none"}`}
          >
            <div className="max-w-lg">
              <ScrambleText
                as="h2"
                play={stage2Visible}
                text={"Transforming university education\nthrough responsible AI."}
                className="text-2xl font-bold leading-[1.08] tracking-tight text-ink-light sm:text-3xl lg:text-[2.25rem]"
              />
              <p className="mt-2.5 max-w-[46ch] text-xs leading-relaxed text-ink-light-muted sm:text-sm">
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

          {/* STAGE 2: DASHED ORBITAL ARC & 5 PULSING '+' PILLAR HOTSPOTS */}
          <div
            ref={horizonArcRef}
            style={isReduced ? undefined : { top: "calc(50% + 44vh)" }}
            className={`${
              isReduced
                ? "md:relative md:top-0 md:left-0 md:z-40 md:mx-auto md:mt-14 md:h-[360px] md:w-[650px] md:translate-x-0 md:translate-y-0 md:overflow-visible md:opacity-100"
                : "absolute left-1/2 z-40 h-[650px] w-[650px] -translate-x-1/2 -translate-y-1/2 opacity-0"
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
                      {/* Label tag above node */}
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

                      {/* Popover card above orbital node */}
                      <div
                        role="region"
                        aria-hidden={!isOpen}
                        className={`pointer-events-none absolute bottom-full mb-5 w-72 rounded-[2px] border border-ink-light/18 bg-night-900/95 p-5 text-left shadow-2xl backdrop-blur-md transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${popoverPosition} ${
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
      </div>

      {/* MOBILE (< 768px): CLEAN VERTICAL OBSERVATORY STACK */}
      <div className="overflow-hidden px-4 pt-24 pb-16 md:hidden">
        <div className="text-center">
          <p className="text-[11px] font-medium tracking-[0.18em] text-gold-400 uppercase">
            {SITE_INFO.university}
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ink-light">
            {SITE_INFO.name}
          </h1>
        </div>

        {/* Centered Mobile Eclipse Disc + Circular Ring */}
        <div className="relative mx-auto my-8 flex h-[280px] w-[280px] items-center justify-center">
          <div
            className="pointer-events-none absolute flex items-center justify-center mix-blend-screen"
            style={{ width: 420, height: 420 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/visuals/eclipse-corona.webp"
              alt=""
              aria-hidden="true"
              className="eclipse-corona-motion eclipse-corona-mask h-full w-full object-cover"
            />
          </div>

          <div className="pointer-events-none absolute inset-0">
            <CircularOrbitText text="CENTRE FOR ARTIFICIAL INTELLIGENCE · CHRIST LAVASA · " />
          </div>

          <div className="moon-rim-disk relative z-10 flex h-[180px] w-[180px] items-center justify-center overflow-hidden rounded-full border border-gold-400/35 bg-night-950">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/cai-eclipse-emblem.webp"
              alt="Centre for Artificial Intelligence official emblem"
              className="h-full w-full rounded-full object-cover"
            />
          </div>
        </div>

        <p className="text-center font-mono text-[11px] tracking-[0.2em] text-gold-400">
          [ CHRIST LAVASA · BLOCK 4 ]
        </p>

        <div className="mt-6 flex flex-col items-center gap-3">
          <Button href="/register" variant="primary" tone="night" className="w-full justify-center">
            Join CAI Lavasa
            <ArrowUpRight size={14} weight="bold" />
          </Button>
          <a
            href={`mailto:${SITE_INFO.email}`}
            className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-light-muted hover:text-gold-400"
          >
            <EnvelopeSimple size={14} weight="bold" />
            {SITE_INFO.email}
          </a>
        </div>

        {/* 2x3 Mobile Quick Links */}
        <div className="mt-8 grid grid-cols-2 border-b border-ink-light/14">
          {[...LEFT_WINGS, ...RIGHT_WINGS].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="border-t border-ink-light/14 px-2 py-3 text-center text-xs font-semibold tracking-[0.06em] text-ink-light/90 uppercase transition-colors hover:text-gold-400"
            >
              {item.title}
            </Link>
          ))}
        </div>

        {/* Mobile Strategic Pillars Accordion */}
        <div className="mt-12 border-t border-ink-light/12 pt-8">
          <ScrambleText
            as="h2"
            play={isReduced ? true : undefined}
            text="Transforming university education through responsible AI."
            className="text-2xl font-bold leading-snug tracking-tight text-ink-light"
          />
          <div className="mt-5 space-y-2.5">
            {pillars.map((goal) => {
              const open = mobileOpenId === goal.id;
              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => setMobileOpenId(open ? null : goal.id)}
                  className={`w-full rounded-[2px] border p-4 text-left transition-colors ${
                    open
                      ? "border-gold-500 bg-night-900"
                      : "border-ink-light/14 bg-night-950"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-gold-400">{goal.code}</span>
                    <CaretDown
                      size={14}
                      weight="bold"
                      className={`text-ink-light-muted transition-transform ${
                        open ? "rotate-180 text-gold-400" : ""
                      }`}
                    />
                  </div>
                  <p className="mt-1 text-sm font-semibold text-ink-light">{goal.title}</p>
                  {open && (
                    <p className="mt-2 text-xs leading-relaxed text-ink-light-muted">
                      {goal.summary}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
