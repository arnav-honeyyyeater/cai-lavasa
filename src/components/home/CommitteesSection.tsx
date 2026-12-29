"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { useReducedMotion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "@phosphor-icons/react";
import { KineticText } from "@/components/motion/KineticText";
import { Button } from "@/components/ui/Button";
import { extractInitials } from "@/components/ui/constellation";
import { getCommitteeHubMeta } from "@/lib/committee-hubs";
import type { CommitteeAvatarPreview } from "@/lib/public-data";

gsap.registerPlugin(ScrollTrigger);

export interface PublicCommittee {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  description: string;
  sortOrder: number;
  memberCount: number;
  activeProjectCount?: number;
  memberAvatars?: CommitteeAvatarPreview[];
  activityTags?: string[];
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
  night:
    "bg-night-950 text-ink-light border-night-950 hover:border-gold-500 hover:shadow-[0_14px_30px_rgba(10,21,48,0.16)]",
  cobalt:
    "bg-cobalt-500 text-ink-light border-cobalt-500 hover:border-night-950 hover:shadow-[0_14px_30px_rgba(10,21,48,0.14)]",
  white:
    "bg-day-white text-ink-dark border-ink-dark/12 hover:border-night-950/50 hover:shadow-[0_14px_30px_rgba(10,21,48,0.09)]",
  tinted:
    "bg-day-50 text-ink-dark border-ink-dark/12 hover:border-night-950/50 hover:shadow-[0_14px_30px_rgba(10,21,48,0.09)]",
};

const emptySubscribe = () => () => {};

interface CommitteeCardProps {
  committee: PublicCommittee;
  index: number;
  isLast: boolean;
  isReduced: boolean;
}

function CommitteeCard({ committee, index, isLast, isReduced }: CommitteeCardProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const pressureGlowRef = useRef<HTMLDivElement | null>(null);

  const layout = CELL_LAYOUT_BY_CODE[committee.code] ?? {
    span: "lg:col-span-4",
    surface: "white" as const,
  };
  const isDarkCell = layout.surface === "night" || layout.surface === "cobalt";
  const logoSrc = COMMITTEE_LOGO_BY_CODE[committee.code];
  const responsiveSpan = isLast ? `sm:col-span-2 ${layout.span}` : layout.span;

  const tags = (
    committee.activityTags && committee.activityTags.length > 0
      ? committee.activityTags
      : getCommitteeHubMeta(committee.code)?.activityTags ?? []
  ).slice(0, 2);

  const activeProjects = committee.activeProjectCount ?? 0;
  const avatars = (committee.memberAvatars ?? []).slice(0, 3);
  const overflowMembers = Math.max(0, committee.memberCount - avatars.length);

  // Subtle face-up entrance on scroll across all viewports (no back-face flip delay)
  useEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;

    if (isReduced) {
      gsap.set(outer, { y: 0, opacity: 1 });
      return;
    }

    const rect = outer.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.94) {
      gsap.set(outer, { y: 0, opacity: 1 });
      return;
    }

    const tween = gsap.fromTo(
      outer,
      { y: 18, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.45,
        delay: (index % 3) * 0.04,
        ease: "power2.out",
        scrollTrigger: {
          trigger: outer,
          start: "top 94%",
          once: true,
        },
      }
    );

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [index, isReduced]);

  // Cursor inward pressure-bend 3D tilt (6.5deg ceiling, cached rect + rAF-batched)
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
      const rotY = (nx * 6.5).toFixed(2);
      const rotX = (-ny * 6.5).toFixed(2);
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
          applyTilt(pending.px, pending.py, 0.992, "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)");
          pending = null;
        });
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const norm = getNormalized(e);
      if (!norm) return;
      applyTilt(norm.px, norm.py, 0.98, "transform 110ms cubic-bezier(0.22, 1, 0.36, 1)");
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const norm = getNormalized(e);
      if (!norm) return;
      applyTilt(norm.px, norm.py, 0.992, "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)");
    };

    const onPointerLeave = () => {
      cachedRect = null;
      pending = null;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      tilt.style.transition = "transform 600ms cubic-bezier(0.34, 1.56, 0.64, 1)";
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
    ? "radial-gradient(240px circle at var(--px, 50%) var(--py, 50%), rgba(226,193,116,0.18), transparent 68%)"
    : "radial-gradient(240px circle at var(--px, 50%) var(--py, 50%), rgba(10,21,48,0.1), transparent 68%)";

  const avatarRingClass =
    layout.surface === "night"
      ? "border-night-950 bg-night-800 text-ink-light"
      : layout.surface === "cobalt"
        ? "border-cobalt-500 bg-night-950 text-ink-light"
        : "border-day-white bg-day-100 text-ink-dark";

  return (
    <div ref={outerRef} className={`${responsiveSpan} [perspective:1100px]`}>
      <div
        ref={tiltRef}
        className="h-full min-h-[256px] lg:min-h-[236px] xl:min-h-[258px] will-change-transform"
      >
        <Link
          href={`/team?committee=${encodeURIComponent(committee.code)}`}
          className={`btn-sweep group relative flex h-full min-h-[256px] flex-col justify-between overflow-hidden rounded-[2px] border p-6 transition-[border-color,box-shadow] duration-300 lg:min-h-[236px] lg:p-5 xl:min-h-[258px] xl:p-6 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt-500 ${SURFACE_CLASSES[layout.surface]}`}
        >
          {!isReduced && (
            <div
              ref={pressureGlowRef}
              aria-hidden="true"
              style={{ background: pressureGradient, opacity: 0 }}
              className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
            />
          )}

          {/* Header band: Transparent logo + chapter index + arrow */}
          <div className="relative z-10 flex items-start justify-between gap-2.5 xl:gap-4">
            <div className="min-w-0 flex-1">
              {logoSrc ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={logoSrc}
                    alt={`CAI ${committee.code} committee logo`}
                    className={`h-10 w-auto object-contain object-left sm:h-11 xl:h-11 ${
                      layout.span === "lg:col-span-3"
                        ? "max-w-[140px] lg:h-8 lg:max-w-[112px] xl:h-10 xl:max-w-[155px]"
                        : "max-w-[190px] lg:h-10"
                    }`}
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

            <div className="flex shrink-0 items-center gap-2">
              <span
                className={`font-mono text-[11px] font-medium ${
                  isDarkCell ? "text-ink-light/65" : "text-ink-dark-muted/80"
                }`}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <ArrowUpRight
                size={16}
                weight="bold"
                className={`transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                  isDarkCell ? "text-ink-light/85" : "text-ink-dark-muted"
                }`}
              />
            </div>
          </div>

          {/* Body band: Title + subtitle + description + activity tags */}
          <div className="relative z-10 mt-5 lg:mt-4 xl:mt-5">
            <h3 className="text-xl font-bold tracking-tight lg:text-lg xl:text-xl">
              {committee.name}
              {committee.subtitle.toLowerCase() !== committee.name.toLowerCase() && (
                <span
                  className={`ml-2 text-sm font-medium ${
                    isDarkCell ? "text-ink-light/80" : "text-ink-dark-muted"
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

            {tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className={`rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-medium ${
                      isDarkCell
                        ? "border-ink-light/20 bg-ink-light/8 text-ink-light/90"
                        : "border-ink-dark/12 bg-day-100/80 text-ink-dark-muted"
                    }`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Footer micro-states: active project count + member avatar stack / open intake */}
          <div
            className={`relative z-10 mt-5 flex items-center justify-between gap-3 border-t pt-3 font-mono text-[11px] lg:mt-4 lg:pt-2.5 xl:mt-5 xl:pt-3 ${
              isDarkCell
                ? "border-ink-light/16 text-ink-light/85"
                : "border-ink-dark/12 text-ink-dark-muted"
            }`}
          >
            <span className="truncate font-medium">
              {activeProjects > 0
                ? `${activeProjects} active ${activeProjects === 1 ? "build" : "builds"}`
                : "Open for builds"}
            </span>

            {committee.memberCount > 0 ? (
              <div className="flex shrink-0 items-center gap-2">
                {avatars.length > 0 && (
                  <div className="flex -space-x-1.5">
                    {avatars.map((avatar) => (
                      <span
                        key={avatar.id}
                        title={avatar.fullName}
                        className={`inline-flex h-6 w-6 items-center justify-center overflow-hidden rounded-full border text-[9px] font-bold ${avatarRingClass}`}
                      >
                        {avatar.colorUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={avatar.colorUrl}
                            alt={avatar.fullName}
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <span aria-hidden="true">{extractInitials(avatar.fullName)}</span>
                        )}
                      </span>
                    ))}
                    {overflowMembers > 0 && (
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full border text-[9px] font-semibold ${avatarRingClass}`}
                      >
                        +{overflowMembers}
                      </span>
                    )}
                  </div>
                )}
                <span>
                  {committee.memberCount}{" "}
                  {committee.memberCount === 1 ? "member" : "members"}
                </span>
              </div>
            ) : (
              <div className="flex shrink-0 items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full border border-dashed text-[10px] ${
                    isDarkCell
                      ? "border-gold-400/55 text-gold-400"
                      : "border-gold-700/45 text-gold-700"
                  }`}
                >
                  +
                </span>
                <span
                  className={
                    layout.surface === "night"
                      ? "text-gold-400"
                      : layout.surface === "cobalt"
                        ? "text-corona"
                        : "text-gold-700"
                  }
                >
                  Open intake
                </span>
              </div>
            )}
          </div>
        </Link>
      </div>
    </div>
  );
}

export function CommitteesSection({ committees }: { committees: PublicCommittee[] }) {
  const reduced = useReducedMotion();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isReduced = mounted && Boolean(reduced);

  const orderPriority = ["NPU", "T2I", "AGI", "NLG", "FIN", "RAG", "EVT"];
  const ordered = [...committees].sort((a, b) => {
    const ia = orderPriority.indexOf(a.code);
    const ib = orderPriority.indexOf(b.code);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  return (
    <section
      id="committees"
      data-theme="day"
      className="relative border-t border-ink-dark/10 bg-day-100 py-20 text-ink-dark sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-8">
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

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-8 lg:grid-cols-12 xl:mt-9">
          {ordered.map((committee, idx) => (
            <CommitteeCard
              key={committee.id}
              committee={committee}
              index={idx}
              isLast={idx === ordered.length - 1}
              isReduced={isReduced}
            />
          ))}
        </div>

        <div className="mt-9 flex flex-col items-start justify-between gap-4 border-t border-ink-dark/12 pt-5 sm:flex-row sm:items-center lg:mt-7 lg:pt-5">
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
