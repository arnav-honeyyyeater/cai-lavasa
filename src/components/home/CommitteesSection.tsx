"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { useReducedMotion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "@phosphor-icons/react";
import { KineticText } from "@/components/motion/KineticText";
import { Button } from "@/components/ui/Button";

gsap.registerPlugin(ScrollTrigger);

export interface PublicCommittee {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  description: string;
  sortOrder: number;
  memberCount: number;
}

const CELL_LAYOUT_BY_CODE: Record<
  string,
  { span: string; surface: "night" | "cobalt" | "white" | "tinted" }
> = {
  NPU: { span: "lg:col-span-5", surface: "night" },
  T2I: { span: "lg:col-span-4", surface: "cobalt" },
  AGI: { span: "lg:col-span-3", surface: "white" },
  NLG: { span: "lg:col-span-3", surface: "tinted" },
  FIN: { span: "lg:col-span-3", surface: "white" },
  RAG: { span: "lg:col-span-3", surface: "tinted" },
  EVT: { span: "lg:col-span-3", surface: "white" },
};

const COMMITTEE_LOGO_BY_CODE: Record<string, string> = {
  NPU: "/committees/npu-light.png",
  T2I: "/committees/t2i-light.png",
  AGI: "/committees/agi.png",
  NLG: "/committees/nlg.png",
  FIN: "/committees/fin.png",
  RAG: "/committees/rag.png",
  EVT: "/committees/evt.png",
};

const SURFACE_CLASSES = {
  night: "bg-night-950 text-ink-light border-night-950 hover:border-gold-500",
  cobalt: "bg-cobalt-500 text-ink-light border-cobalt-500 hover:border-night-950",
  white: "bg-day-white text-ink-dark border-ink-dark/12 hover:border-night-950",
  tinted: "bg-day-100 text-ink-dark border-ink-dark/12 hover:border-night-950",
};

const emptySubscribe = () => () => {};

interface CommitteeCardRefs {
  flip: HTMLDivElement | null;
  wrapHeader: HTMLDivElement | null;
  wrapBody: HTMLDivElement | null;
  wrapFooter: HTMLDivElement | null;
}

interface CommitteeCardProps {
  committee: PublicCommittee;
  index: number;
  isReduced: boolean;
  onRegisterRef: (index: number, key: keyof CommitteeCardRefs, el: HTMLDivElement | null) => void;
}

function CommitteeCard({ committee, index, isReduced, onRegisterRef }: CommitteeCardProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const flipRef = useRef<HTMLDivElement | null>(null);
  const pressureGlowRef = useRef<HTMLDivElement | null>(null);
  const wrapHeaderRef = useRef<HTMLDivElement | null>(null);
  const wrapBodyRef = useRef<HTMLDivElement | null>(null);
  const wrapFooterRef = useRef<HTMLDivElement | null>(null);

  const layout = CELL_LAYOUT_BY_CODE[committee.code] ?? {
    span: "lg:col-span-4",
    surface: "white" as const,
  };
  const isDarkCell = layout.surface === "night" || layout.surface === "cobalt";
  const logoSrc = COMMITTEE_LOGO_BY_CODE[committee.code];

  // Mobile & Tablet (< 1024px): smooth triggered flip & black wrap-off reveal via matchMedia
  useEffect(() => {
    const outer = outerRef.current;
    const flip = flipRef.current;
    if (!outer || !flip) return;

    if (isReduced) {
      gsap.set(flip, { rotateY: 0 });
      return;
    }

    const mm = gsap.matchMedia();
    mm.add("(max-width: 1023px)", () => {
      const tl = gsap.timeline({ paused: true });

      tl.fromTo(
        flip,
        { rotateY: 180 },
        { rotateY: 0, duration: 0.9, ease: "power2.inOut" },
        0
      );

      if (wrapHeaderRef.current) {
        tl.fromTo(
          wrapHeaderRef.current,
          { scaleX: 1 },
          { scaleX: 0, duration: 0.45, ease: "power2.inOut" },
          0.45
        );
      }
      if (wrapBodyRef.current) {
        tl.fromTo(
          wrapBodyRef.current,
          { scaleX: 1 },
          { scaleX: 0, duration: 0.45, ease: "power2.inOut" },
          0.58
        );
      }
      if (wrapFooterRef.current) {
        tl.fromTo(
          wrapFooterRef.current,
          { scaleX: 1 },
          { scaleX: 0, duration: 0.45, ease: "power2.inOut" },
          0.7
        );
      }

      const st = ScrollTrigger.create({
        trigger: outer,
        start: "top 88%",
        end: "bottom 12%",
        invalidateOnRefresh: true,
        onEnter: () => tl.play(),
        onEnterBack: () => tl.play(),
      });

      if (st.progress > 0 || outer.getBoundingClientRect().top < window.innerHeight * 0.88) {
        tl.progress(1);
      }
    });

    return () => mm.revert();
  }, [index, isReduced]);

  // Cursor inward pressure-bend 3D tilt (cached rect + rAF-batched updates)
  useEffect(() => {
    const tilt = tiltRef.current;
    const glow = pressureGlowRef.current;
    if (!tilt || isReduced) return;

    let cachedRect: DOMRect | null = null;
    let rafId = 0;
    let pending: { px: number; py: number } | null = null;

    const applyTilt = (px: number, py: number, scale: number, transition: string) => {
      const nx = (px - 0.5) * 2;
      const ny = (py - 0.5) * 2;
      const rotY = (nx * 11).toFixed(2);
      const rotX = (-ny * 11).toFixed(2);
      tilt.style.transition = transition;
      tilt.style.transform = `perspective(1100px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale3d(${scale}, ${scale}, 1)`;

      if (glow) {
        glow.style.setProperty("--px", `${(px * 100).toFixed(1)}%`);
        glow.style.setProperty("--py", `${(py * 100).toFixed(1)}%`);
        glow.style.opacity = "1";
      }
    };

    const getNormalized = (e: PointerEvent) => {
      const rect = cachedRect ?? tilt.getBoundingClientRect();
      cachedRect = rect;
      if (rect.width === 0 || rect.height === 0) return null;
      return {
        px: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
        py: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
      };
    };

    const onPointerEnter = () => {
      cachedRect = tilt.getBoundingClientRect();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const norm = getNormalized(e);
      if (!norm) return;
      pending = norm;
      if (!rafId) {
        rafId = window.requestAnimationFrame(() => {
          rafId = 0;
          if (!pending) return;
          applyTilt(pending.px, pending.py, 0.985, "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)");
          pending = null;
        });
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const norm = getNormalized(e);
      if (!norm) return;
      applyTilt(norm.px, norm.py, 0.968, "transform 110ms cubic-bezier(0.22, 1, 0.36, 1)");
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const norm = getNormalized(e);
      if (!norm) return;
      applyTilt(norm.px, norm.py, 0.985, "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)");
    };

    const onPointerLeave = () => {
      cachedRect = null;
      pending = null;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      tilt.style.transition = "transform 680ms cubic-bezier(0.34, 1.56, 0.64, 1)";
      tilt.style.transform = "perspective(1100px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)";
      if (glow) {
        glow.style.opacity = "0";
      }
    };

    tilt.addEventListener("pointerenter", onPointerEnter, { passive: true });
    tilt.addEventListener("pointermove", onPointerMove, { passive: true });
    tilt.addEventListener("pointerdown", onPointerDown, { passive: true });
    tilt.addEventListener("pointerup", onPointerUp, { passive: true });
    tilt.addEventListener("pointerleave", onPointerLeave, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      tilt.removeEventListener("pointerenter", onPointerEnter);
      tilt.removeEventListener("pointermove", onPointerMove);
      tilt.removeEventListener("pointerdown", onPointerDown);
      tilt.removeEventListener("pointerup", onPointerUp);
      tilt.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [isReduced]);

  const pressureGradient = isDarkCell
    ? "radial-gradient(240px circle at var(--px, 50%) var(--py, 50%), rgba(226,193,116,0.2), transparent 68%)"
    : "radial-gradient(240px circle at var(--px, 50%) var(--py, 50%), rgba(0,0,28,0.16), transparent 68%)";

  return (
    <div ref={outerRef} className={`${layout.span} [perspective:1100px]`}>
      <div
        ref={tiltRef}
        className="h-full min-h-[256px] lg:min-h-[218px] xl:min-h-[246px] [transform-style:preserve-3d] will-change-transform"
      >
        <div
          ref={(el) => {
            flipRef.current = el;
            onRegisterRef(index, "flip", el);
          }}
          className="relative h-full min-h-[256px] lg:min-h-[218px] xl:min-h-[246px] [transform-style:preserve-3d] will-change-transform"
        >
          {/* BACK FACE (logo only, visible as the card enters before flipping) */}
          <div
            aria-hidden="true"
            className={`absolute inset-0 flex items-center justify-center rounded-[2px] border p-8 [backface-visibility:hidden] [transform:rotateY(180deg)] ${SURFACE_CLASSES[layout.surface]}`}
          >
            {logoSrc ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={logoSrc}
                alt=""
                className="h-14 w-auto max-w-[220px] object-contain sm:h-16"
              />
            ) : (
              <span className="font-mono text-lg font-bold tracking-[0.1em]">
                CAI | {committee.code}
              </span>
            )}
          </div>

          {/* FRONT FACE (full interactive card with black wrap-off content reveal + pressure overlay) */}
          <Link
            href={`/team?committee=${encodeURIComponent(committee.code)}`}
            className={`btn-sweep group relative flex h-full min-h-[256px] flex-col justify-between overflow-hidden rounded-[2px] border p-6 lg:min-h-[218px] lg:p-5 xl:min-h-[246px] xl:p-6 transition-colors [backface-visibility:hidden] [transform:rotateY(0deg)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt-500 ${SURFACE_CLASSES[layout.surface]}`}
          >
            {/* Cursor pressure indent overlay */}
            {!isReduced && (
              <div
                ref={pressureGlowRef}
                aria-hidden="true"
                style={{ background: pressureGradient, opacity: 0 }}
                className="pointer-events-none absolute inset-0 z-15 transition-opacity duration-300"
              />
            )}

            {/* Header band: Transparent logo + arrow + black wrap-off panel */}
            <div className="relative z-10 flex items-start justify-between gap-4 overflow-hidden">
              <div className="min-w-0 flex-1">
                {logoSrc ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={logoSrc}
                      alt={`CAI ${committee.code} committee logo`}
                      className="h-10 w-auto max-w-[190px] object-contain object-left sm:h-12 lg:h-10 xl:h-12"
                    />
                    <span className="sr-only">CAI | {committee.code}</span>
                  </>
                ) : (
                  <span
                    className={`font-mono text-xs font-semibold tracking-[0.06em] ${
                      layout.surface === "night"
                        ? "text-gold-400"
                        : layout.surface === "cobalt"
                          ? "text-corona"
                          : "text-gold-700"
                    }`}
                  >
                    CAI | {committee.code}
                  </span>
                )}
              </div>

              <ArrowUpRight
                size={16}
                weight="bold"
                className={`shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1 group-hover:-translate-y-1 ${
                  isDarkCell ? "text-ink-light/80" : "text-ink-dark-muted"
                }`}
              />

              {!isReduced && (
                <div
                  ref={(el) => {
                    wrapHeaderRef.current = el;
                    onRegisterRef(index, "wrapHeader", el);
                  }}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 origin-right bg-night-950 will-change-transform"
                />
              )}
            </div>

            {/* Body band: Title + subtitle + description + black wrap-off panel */}
            <div className="relative z-10 mt-6 overflow-hidden lg:mt-4 xl:mt-6">
              <h3 className="text-xl font-bold tracking-tight lg:text-lg xl:text-xl">
                {committee.name}
                {committee.subtitle.toLowerCase() !== committee.name.toLowerCase() && (
                  <span
                    className={`ml-2 text-sm font-medium ${
                      isDarkCell ? "text-ink-light/75" : "text-ink-dark-muted"
                    }`}
                  >
                    ({committee.subtitle})
                  </span>
                )}
              </h3>
              <p
                className={`mt-2 text-sm leading-relaxed lg:mt-1.5 lg:text-[13px] xl:mt-2 xl:text-sm ${
                  isDarkCell ? "text-ink-light/85" : "text-ink-dark-muted"
                }`}
              >
                {committee.description}
              </p>

              {!isReduced && (
                <div
                  ref={(el) => {
                    wrapBodyRef.current = el;
                    onRegisterRef(index, "wrapBody", el);
                  }}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 origin-right bg-night-950 will-change-transform"
                />
              )}
            </div>

            {/* Footer band: member count + black wrap-off panel */}
            <div
              className={`relative z-10 mt-6 overflow-hidden border-t pt-3 font-mono text-xs lg:mt-4 lg:pt-2.5 xl:mt-6 xl:pt-3 ${
                isDarkCell
                  ? "border-ink-light/15 text-ink-light/75"
                  : "border-ink-dark/10 text-ink-dark-muted"
              }`}
            >
              <p>
                {committee.memberCount > 0
                  ? `${committee.memberCount} ${committee.memberCount === 1 ? "member" : "members"}`
                  : `Explore CAI | ${committee.code}`}
              </p>

              {!isReduced && (
                <div
                  ref={(el) => {
                    wrapFooterRef.current = el;
                    onRegisterRef(index, "wrapFooter", el);
                  }}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 origin-right bg-night-950 will-change-transform"
                />
              )}
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

export function CommitteesSection({ committees }: { committees: PublicCommittee[] }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const cardRefs = useRef<CommitteeCardRefs[]>([]);
  const reduced = useReducedMotion();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isReduced = mounted && Boolean(reduced);

  // Put featured R&D (NPU) and Media (T2I) first to match the 5+4+3 asymmetric bento rhythm
  const orderPriority = ["NPU", "T2I", "AGI", "NLG", "FIN", "RAG", "EVT"];
  const ordered = [...committees].sort((a, b) => {
    const ia = orderPriority.indexOf(a.code);
    const ib = orderPriority.indexOf(b.code);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  const handleRegisterRef = (
    index: number,
    key: keyof CommitteeCardRefs,
    el: HTMLDivElement | null
  ) => {
    if (!cardRefs.current[index]) {
      cardRefs.current[index] = {
        flip: null,
        wrapHeader: null,
        wrapBody: null,
        wrapFooter: null,
      };
    }
    cardRefs.current[index][key] = el;
  };

  // Desktop (>= 1024px): One unified pinned ScrollTrigger timeline so the entire flip
  // transition plays slowly & fluidly (scrub: 2.2) and completes before scrolling away.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || isReduced) return;

    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: 2.2,
          invalidateOnRefresh: true,
        },
      });

      const stagger = 0.055;
      const flipDuration = 0.34;

      ordered.forEach((_committee, idx) => {
        const refs = cardRefs.current[idx];
        if (!refs?.flip) return;
        const start = idx * stagger;

        tl.fromTo(
          refs.flip,
          { rotateY: 180 },
          { rotateY: 0, duration: flipDuration, ease: "power2.inOut" },
          start
        );

        if (refs.wrapHeader) {
          tl.fromTo(
            refs.wrapHeader,
            { scaleX: 1 },
            { scaleX: 0, duration: 0.16, ease: "power2.inOut" },
            start + 0.17
          );
        }
        if (refs.wrapBody) {
          tl.fromTo(
            refs.wrapBody,
            { scaleX: 1 },
            { scaleX: 0, duration: 0.16, ease: "power2.inOut" },
            start + 0.22
          );
        }
        if (refs.wrapFooter) {
          tl.fromTo(
            refs.wrapFooter,
            { scaleX: 1 },
            { scaleX: 0, duration: 0.16, ease: "power2.inOut" },
            start + 0.27
          );
        }
      });

      // Hold buffer so the pinned slide only unsticks after every card flip & reveal ends
      tl.to({}, { duration: 0.14 }, 0.86);
    });

    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReduced, ordered.length]);

  return (
    <section
      id="committees"
      ref={sectionRef}
      data-theme="day"
      className={`relative border-t border-ink-dark/10 bg-day-100 text-ink-dark ${
        isReduced ? "py-20 sm:py-24 lg:py-28" : "py-20 sm:py-24 lg:min-h-[300dvh] lg:py-0"
      }`}
    >
      <div
        className={`mx-auto w-full max-w-[1320px] px-4 sm:px-8 ${
          isReduced ? "" : "lg:sticky lg:top-0 lg:flex lg:min-h-[100dvh] lg:flex-col lg:justify-center lg:py-8 xl:py-12"
        }`}
      >
        <div className="max-w-2xl">
          <p className="font-mono text-xs tracking-[0.08em] text-gold-700 uppercase">
            Student Chapters
          </p>
          <KineticText
            as="h2"
            tone="day"
            text="Seven committees powering the Centre"
            className="mt-2 text-4xl font-bold leading-[1.06] tracking-tight text-ink-dark sm:text-5xl lg:text-[2.6rem] xl:text-5xl"
          />
          <p className="mt-3 max-w-[58ch] text-base leading-relaxed text-ink-dark-muted lg:mt-2 lg:text-sm xl:mt-3 xl:text-base">
            Each working group owns a distinct track across research, media, documentation,
            editorial dispatches, and campus events at CHRIST Pune Lavasa.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-7 lg:grid-cols-12 xl:mt-10">
          {ordered.map((committee, idx) => (
            <CommitteeCard
              key={committee.id}
              committee={committee}
              index={idx}
              isReduced={isReduced}
              onRegisterRef={handleRegisterRef}
            />
          ))}
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-ink-dark/12 pt-6 sm:flex-row sm:items-center lg:mt-6 lg:pt-4 xl:mt-8 xl:pt-5">
          <p className="text-sm text-ink-dark-muted">
            Student membership intake is open across all seven tracks.
          </p>
          <Button href="/register" variant="primary" tone="day">
            Apply to join a committee
            <ArrowUpRight size={14} weight="bold" />
          </Button>
        </div>
      </div>
    </section>
  );
}
