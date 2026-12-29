"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { gsap } from "gsap";
import { ArrowUpRight } from "@phosphor-icons/react";
import { KineticText } from "@/components/motion/KineticText";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";
import { MemberPortrait } from "@/components/ui/MemberPortrait";
import { EASE_OUT } from "@/lib/intro-phase";

export interface FacultyMember {
  id: string;
  fullName: string;
  roleTitle: string;
  department: string;
  bio: string;
  sketchUrl: string | null;
  colorUrl: string | null;
  linkedinUrl: string | null;
}

interface FacultySketchSectionProps {
  faculty: FacultyMember[];
}

const emptySubscribe = () => () => {};

function buildOrganicBlobPath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  phase: number,
  wobbleScale = 1
): string {
  if (rx <= 1 || ry <= 1) return "M 0 0 Z";
  const pts = 20;
  const coords: [number, number][] = [];
  for (let i = 0; i < pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const wobble =
      1 +
      wobbleScale *
        (0.085 * Math.sin(a * 2 + phase * 1.3) + 0.045 * Math.cos(a * 3 - phase * 0.9));
    coords.push([cx + Math.cos(a) * rx * wobble, cy + Math.sin(a) * ry * wobble]);
  }
  let d = `M ${((coords[0][0] + coords[pts - 1][0]) / 2).toFixed(1)} ${(
    (coords[0][1] + coords[pts - 1][1]) /
    2
  ).toFixed(1)}`;
  for (let i = 0; i < pts; i++) {
    const p = coords[i];
    const next = coords[(i + 1) % pts];
    const mx = ((p[0] + next[0]) / 2).toFixed(1);
    const my = ((p[1] + next[1]) / 2).toFixed(1);
    d += ` Q ${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mx} ${my}`;
  }
  return `${d} Z`;
}

/**
 * Sketch-to-Life Spotlight on Daylight surface:
 * - Official CHRIST University faculty portraits + pixel-aligned graphite sketches
 * - Organic SVG <clipPath> cursor spotlight with smooth liquid wave click-to-fill / click-to-unfill
 * - Automatically pauses its rAF loop when scrolled off-screen to keep scrolling silky smooth
 */
export function FacultySketchSection({ faculty }: FacultySketchSectionProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [lockedColor, setLockedColor] = useState(false);
  const reduced = useReducedMotion();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const isReduced = mounted && Boolean(reduced);

  const stackRef = useRef<HTMLDivElement | null>(null);
  const clipPathRef = useRef<SVGPathElement | null>(null);
  const ringPathRef = useRef<SVGPathElement | null>(null);
  const fillStateRef = useRef({ progress: 0 });
  const isInViewRef = useRef(false);
  const wakeLoopRef = useRef<(() => void) | null>(null);
  const boxSizeRef = useRef({ w: 420, h: 560 });

  const ptrRef = useRef({
    active: false,
    tx: 210,
    ty: 240,
    cx: 210,
    cy: 240,
    ox: 210,
    oy: 240,
    hoverR: 0,
  });

  const active = faculty[selectedIdx] ?? faculty[0];
  const hasRealPair = Boolean(active?.sketchUrl && active?.colorUrl);

  const triggerFillToggle = (clientX?: number, clientY?: number) => {
    const nextLocked = !lockedColor;
    setLockedColor(nextLocked);

    const stack = stackRef.current;
    if (stack) {
      if (typeof clientX === "number" && typeof clientY === "number") {
        const rect = stack.getBoundingClientRect();
        ptrRef.current.ox = Math.max(0, Math.min(rect.width, clientX - rect.left));
        ptrRef.current.oy = Math.max(0, Math.min(rect.height, clientY - rect.top));
      } else {
        ptrRef.current.ox = ptrRef.current.cx;
        ptrRef.current.oy = ptrRef.current.cy;
      }
    }

    if (isReduced) {
      fillStateRef.current.progress = nextLocked ? 1 : 0;
      if (clipPathRef.current) {
        clipPathRef.current.setAttribute(
          "d",
          nextLocked ? "M 0 0 H 1000 V 1200 H 0 Z" : "M 0 0 Z"
        );
      }
      if (ringPathRef.current) {
        ringPathRef.current.style.opacity = "0";
      }
      return;
    }

    gsap.to(fillStateRef.current, {
      progress: nextLocked ? 1 : 0,
      duration: 0.95,
      ease: "power2.inOut",
      overwrite: "auto",
      onStart: () => wakeLoopRef.current?.(),
      onUpdate: () => wakeLoopRef.current?.(),
    });
    wakeLoopRef.current?.();
  };

  useEffect(() => {
    const stack = stackRef.current;
    if (!stack || !hasRealPair) return;

    const updateSize = () => {
      boxSizeRef.current = {
        w: stack.clientWidth || 420,
        h: stack.clientHeight || 560,
      };
    };
    updateSize();

    if (isReduced) {
      if (clipPathRef.current) {
        clipPathRef.current.setAttribute(
          "d",
          lockedColor ? "M 0 0 H 1000 V 1200 H 0 Z" : "M 0 0 Z"
        );
      }
      return;
    }

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(updateSize);
      ro.observe(stack);
    }

    let rafId = 0;
    const t0 = performance.now();

    const tick = (now: number) => {
      rafId = 0;
      if (document.hidden || !isInViewRef.current) return;

      const p = ptrRef.current;
      const { w, h } = boxSizeRef.current;
      const fillP = fillStateRef.current.progress;

      const targetHoverR = p.active ? 128 : 0;
      p.cx += (p.tx - p.cx) * 0.16;
      p.cy += (p.ty - p.cy) * 0.16;
      p.hoverR += (targetHoverR - p.hoverR) * 0.14;

      // Corner-to-corner radius from the click/tap epicenter so color fills every pixel smoothly
      const maxR =
        Math.hypot(Math.max(p.ox, w - p.ox), Math.max(p.oy, h - p.oy)) * 1.18;

      const blendedCx = p.cx + (p.ox - p.cx) * fillP;
      const blendedCy = p.cy + (p.oy - p.cy) * fillP;
      const rx = p.hoverR * 1.14 * (1 - fillP) + maxR * fillP;
      const ry = p.hoverR * 0.86 * (1 - fillP) + maxR * fillP;
      const isMidWave = fillP > 0.02 && fillP < 0.96;
      const wobbleScale = isMidWave ? 1.18 : 1 - fillP * 0.85;

      const phase = (now - t0) * 0.0024;
      const d = buildOrganicBlobPath(blendedCx, blendedCy, rx, ry, phase, wobbleScale);

      if (clipPathRef.current) {
        clipPathRef.current.setAttribute("d", d);
      }
      if (ringPathRef.current) {
        const avgR = (rx + ry) * 0.5;
        if (avgR > 6 && fillP < 0.95) {
          ringPathRef.current.setAttribute("d", d);
          const ringFade = fillP > 0.8 ? (0.95 - fillP) / 0.15 : 1;
          const entryFade = Math.min(1, avgR / 70);
          ringPathRef.current.style.opacity = Math.max(
            0,
            Math.min(1, entryFade * ringFade)
          ).toFixed(2);
        } else {
          ringPathRef.current.style.opacity = "0";
        }
      }

      const needsNextFrame =
        p.active || p.hoverR > 0.5 || (fillP > 0.002 && fillP < 0.998);
      if (needsNextFrame) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const wakeLoop = () => {
      if (!rafId && !document.hidden && isInViewRef.current) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    wakeLoopRef.current = wakeLoop;

    const io = new IntersectionObserver(
      ([entry]) => {
        isInViewRef.current = Boolean(entry?.isIntersecting);
        if (isInViewRef.current) {
          const fillP = fillStateRef.current.progress;
          if (ptrRef.current.active || ptrRef.current.hoverR > 0.5 || (fillP > 0.002 && fillP < 0.998)) {
            wakeLoop();
          }
        }
      },
      { rootMargin: "120px 0px" }
    );
    io.observe(stack);

    wakeLoop();
    return () => {
      wakeLoopRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      io.disconnect();
      ro?.disconnect();
    };
  }, [hasRealPair, isReduced, lockedColor, selectedIdx]);

  if (!active) return null;

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    ptrRef.current.active = true;
    ptrRef.current.tx = e.clientX - rect.left;
    ptrRef.current.ty = e.clientY - rect.top;
    wakeLoopRef.current?.();
  };

  return (
    <Section id="faculty" theme="day" surface="raised" className="border-t border-ink-dark/10">
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <ScrollReveal variant="clip-up">
            {hasRealPair ? (
              <>
                <div
                  ref={stackRef}
                  onPointerMove={handleMove}
                  onPointerEnter={(e) => {
                    handleMove(e);
                    ptrRef.current.active = true;
                  }}
                  onPointerLeave={() => {
                    ptrRef.current.active = false;
                  }}
                  onClick={(e) => triggerFillToggle(e.clientX, e.clientY)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      triggerFillToggle();
                    }
                  }}
                  aria-label={`Reveal colour portrait of ${active.fullName}`}
                  className="relative mx-auto aspect-[3/4] w-full max-w-[340px] cursor-crosshair overflow-hidden rounded-[2px] border border-ink-dark/14 border-t-2 border-t-gold-500 bg-day-50 shadow-[0_14px_30px_rgba(10,21,48,0.08)] sm:max-w-[380px] lg:max-w-[420px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt-500"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={active.sketchUrl!}
                    alt={`${active.fullName} graphite sketch portrait`}
                    className="h-full w-full object-cover object-top"
                  />

                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={active.colorUrl!}
                    alt=""
                    aria-hidden="true"
                    style={{ clipPath: "url(#cai-faculty-aperture)" }}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top will-change-[clip-path]"
                  />

                  <svg
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                  >
                    <defs>
                      <clipPath id="cai-faculty-aperture" clipPathUnits="userSpaceOnUse">
                        <path ref={clipPathRef} d="M 0 0 Z" />
                      </clipPath>
                    </defs>
                    <path
                      ref={ringPathRef}
                      d="M 0 0 Z"
                      fill="rgba(201, 161, 72, 0.08)"
                      stroke="var(--color-gold-500)"
                      strokeOpacity="0.45"
                      strokeWidth="3"
                      style={{ opacity: 0, transition: "opacity 220ms ease" }}
                    />
                  </svg>
                </div>
                <div className="mx-auto mt-3 flex w-full max-w-[340px] items-center justify-between gap-2 font-mono text-xs text-ink-dark-muted sm:max-w-[380px] lg:max-w-[420px]">
                  <span className="hidden md:inline">
                    {lockedColor
                      ? "Colour locked · Click to sketch"
                      : "Move cursor over portrait · Click to lock"}
                  </span>
                  <span className="md:hidden">
                    {lockedColor
                      ? "Colour locked · Tap for sketch"
                      : "Tap portrait to reveal colour"}
                  </span>
                  <span className="shrink-0 rounded-[2px] border border-gold-500/35 bg-day-white px-2 py-0.5 text-[11px] font-semibold text-gold-700">
                    {lockedColor ? "Colour" : "Sketch"}
                  </span>
                </div>
              </>
            ) : (
              <div className="relative mx-auto aspect-[3/4] w-full max-w-[340px] overflow-hidden rounded-[2px] border border-ink-dark/14 border-t-2 border-t-gold-500 sm:max-w-[380px] lg:max-w-[420px]">
                <MemberPortrait
                  fullName={active.fullName}
                  roleTitle={active.roleTitle}
                  src={active.colorUrl}
                />
              </div>
            )}
          </ScrollReveal>
        </div>

        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={isReduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={isReduced ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.34, ease: EASE_OUT }}
            >
              <p className="font-mono text-xs font-medium text-gold-700">{active.roleTitle}</p>

              <KineticText
                as="h2"
                tone="day"
                text={active.fullName}
                className="mt-2 text-4xl font-bold leading-[1.05] tracking-tight text-ink-dark sm:text-5xl"
              />

              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-ink-dark-muted">
                {active.bio}
              </p>
            </motion.div>
          </AnimatePresence>

          {faculty.length > 1 && (
            <div className="mt-7 flex flex-wrap gap-2">
              {faculty.map((member, idx) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => {
                    gsap.killTweensOf(fillStateRef.current);
                    fillStateRef.current.progress = 0;
                    ptrRef.current.hoverR = 0;
                    setSelectedIdx(idx);
                    setLockedColor(false);
                  }}
                  className={`btn-sweep inline-flex cursor-pointer items-center gap-2 rounded-[2px] border px-4 py-2 font-mono text-xs transition-colors ${
                    idx === selectedIdx
                      ? "border-night-950 bg-night-950 text-ink-light"
                      : "border-ink-dark/20 bg-day-white text-ink-dark hover:border-night-950"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`relative z-10 h-1.5 w-1.5 rounded-full ${
                      idx === selectedIdx ? "bg-gold-400" : "bg-ink-dark/25"
                    }`}
                  />
                  <span className="relative z-10">
                    {String(idx + 1).padStart(2, "0")} · {member.fullName}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Button href="/team" variant="primary" tone="day">
              Explore full directory
            </Button>
            {active.linkedinUrl && (
              <Button href={active.linkedinUrl} external variant="secondary" tone="day">
                CHRIST faculty profile
                <ArrowUpRight size={14} weight="bold" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}
