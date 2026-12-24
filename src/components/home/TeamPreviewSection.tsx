"use client";

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { useReducedMotion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  CadillacArrow,
  type TeamCardMember,
} from "@/components/team/CadillacTeamGrid";
import { KineticText } from "@/components/motion/KineticText";
import { Button } from "@/components/ui/Button";
import { MemberPortrait } from "@/components/ui/MemberPortrait";

gsap.registerPlugin(ScrollTrigger);

const emptySubscribe = () => () => {};

/**
 * Cadillac Formula 1 Team (cadillacf1team.com) Pinned Horizontal Scroll Gallery:
 * - Crisp alabaster canvas with sharp 0px editorial frames and alternating vertical heights
 * - Stepped black geometric block-shutter panels peel open on scroll (and re-close when scrolling back up)
 * - Smooth ScrollTrigger-scrubbed horizontal track glide + live bottom gold progress rail
 */
export function TeamPreviewSection({ members }: { members: TeamCardMember[] }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const viewportWrapRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const shutterRefs = useRef<(HTMLDivElement | null)[][]>([]);

  const reduced = useReducedMotion();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const isReduced = mounted && Boolean(reduced);

  const studentMembers = useMemo(
    () => members.filter((m) => m.department !== "Faculty"),
    [members]
  );

  useEffect(() => {
    const section = sectionRef.current;
    const viewportWrap = viewportWrapRef.current;
    const track = trackRef.current;
    if (!section || !viewportWrap || !track || isReduced) return;

    const ctx = gsap.context(() => {
      const getMaxScrollX = () => Math.max(0, track.scrollWidth - viewportWrap.clientWidth);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top 65%",
          end: "bottom bottom",
          scrub: 0.85,
          invalidateOnRefresh: true,
        },
      });

      // Peel stepped black block-shutters open on each card as it enters the frame
      studentMembers.forEach((_m, idx) => {
        const blocks = shutterRefs.current[idx];
        if (!blocks) return;
        const [tlBlock, trBlock, blBlock] = blocks;
        const cardStart = idx < 3 ? idx * 0.035 : 0.14 + (idx - 3) * 0.072;
        const clampedStart = Math.min(cardStart, 0.78);

        if (tlBlock) {
          tl.fromTo(
            tlBlock,
            { scaleY: 1 },
            { scaleY: 0, duration: 0.13, ease: "power3.inOut" },
            clampedStart
          );
        }
        if (trBlock) {
          tl.fromTo(
            trBlock,
            { scaleX: 1 },
            { scaleX: 0, duration: 0.15, ease: "power3.inOut" },
            clampedStart + 0.025
          );
        }
        if (blBlock) {
          tl.fromTo(
            blBlock,
            { scaleY: 1 },
            { scaleY: 0, duration: 0.12, ease: "power3.inOut" },
            clampedStart + 0.05
          );
        }
      });

      // Horizontal glide across the staggered editorial card row
      tl.fromTo(
        track,
        { x: 0 },
        { x: () => -getMaxScrollX(), duration: 0.76, ease: "none" },
        0.18
      );

      // Progress rail synced to horizontal motion
      if (progressBarRef.current) {
        tl.fromTo(
          progressBarRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.76, ease: "none" },
          0.18
        );
      }

      // Normalize total duration cleanly
      tl.to({}, { duration: 0.06 }, 0.94);
    }, section);

    return () => ctx.revert();
  }, [isReduced, studentMembers]);

  const setShutterRef = (cardIdx: number, blockIdx: number, el: HTMLDivElement | null) => {
    if (!shutterRefs.current[cardIdx]) {
      shutterRefs.current[cardIdx] = [];
    }
    shutterRefs.current[cardIdx][blockIdx] = el;
  };

  return (
    <section
      id="people"
      ref={sectionRef}
      data-theme="day"
      className={`relative border-t border-ink-dark/10 bg-day-white text-ink-dark ${
        isReduced ? "py-16 sm:py-20" : "min-h-[220dvh] py-0 lg:min-h-[300dvh]"
      }`}
    >
      {/* UNIFIED PINNED CADILLAC F1 HORIZONTAL GALLERY (ALL SCREEN SIZES) */}
      <div
        className={`flex flex-col justify-center ${
          isReduced ? "py-4" : "sticky top-0 h-[100dvh] overflow-hidden"
        }`}
      >
        <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="max-w-2xl">
              <KineticText
                as="h2"
                tone="day"
                text="People and student members"
                className="text-3xl font-bold tracking-tight text-ink-dark sm:text-4xl lg:text-5xl"
              />
              <p className="mt-2 max-w-[56ch] text-sm leading-relaxed text-ink-dark-muted sm:mt-3 sm:text-base">
                Twelve student builders and coordinators alongside faculty mentors at CHRIST Pune
                Lavasa.
              </p>
            </div>
            <div className="shrink-0">
              <Button href="/team" variant="primary" tone="day" className="rounded-none">
                Explore full directory
                <CadillacArrow className="h-3.5 w-3.5 fill-current" />
              </Button>
            </div>
          </div>
        </div>

        {/* Full-bleed horizontal viewport wrapper */}
        <div
          ref={viewportWrapRef}
          className="mt-6 w-full overflow-hidden pl-4 pr-6 sm:mt-8 sm:pl-8 sm:pr-10 lg:mt-10 lg:pl-[max(2rem,calc((100vw-1320px)/2+2rem))] lg:pr-12"
        >
          {isReduced ? (
            <div className="grid max-w-[1256px] grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
              {studentMembers.slice(0, 8).map((member) => (
                <Link
                  key={member.id}
                  href="/team"
                  className="group relative block aspect-[4/5] w-full overflow-hidden rounded-none bg-day-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt-500"
                >
                  <div
                    aria-hidden="true"
                    className="absolute top-0 right-0 z-20 h-[5px] w-[36%] bg-gold-500 transition-all duration-300 group-hover:w-full"
                  />
                  <MemberPortrait
                    fullName={member.fullName}
                    roleTitle={member.roleTitle}
                    src={member.colorUrl}
                    className="transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                  <div className="absolute right-3 bottom-3 left-3 z-20 flex items-end justify-between gap-2">
                    <div className="min-w-0 bg-night-950/92 px-3 py-1.5 text-ink-light">
                      <p className="truncate font-mono text-[11px] text-gold-400">
                        {member.committeeCode ? `CAI | ${member.committeeCode}` : "Student Member"}
                      </p>
                      <h3 className="truncate text-sm font-bold leading-snug text-ink-light">
                        {member.fullName}
                      </h3>
                    </div>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-night-950/92 text-ink-light">
                      <CadillacArrow className="h-4 w-4 fill-current transition-transform duration-300 group-hover:scale-110" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div
              ref={trackRef}
              className="flex w-max items-start gap-5 pr-10 will-change-transform sm:gap-7 lg:gap-8 lg:pr-16 xl:gap-10"
            >
              {studentMembers.map((member, idx) => (
                <div
                  key={member.id}
                  className={`shrink-0 ${idx % 2 === 0 ? "mt-8 sm:mt-12 lg:mt-14" : "mt-0"}`}
                >
                  <Link
                    href="/team"
                    className="group relative block aspect-[4/5] w-[215px] overflow-hidden rounded-none bg-day-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt-500 sm:w-[250px] lg:w-[280px] xl:w-[310px]"
                  >
                    {/* Top-right CHRIST Gold accent bar */}
                    <div
                      aria-hidden="true"
                      className="absolute top-0 right-0 z-20 h-[5px] w-[36%] bg-gold-500 transition-all duration-300 group-hover:w-full"
                    />

                    <MemberPortrait
                      fullName={member.fullName}
                      roleTitle={member.roleTitle}
                      src={member.colorUrl}
                      sizes="(max-width: 640px) 215px, (max-width: 1024px) 250px, 310px"
                      className="transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />

                    {/* Bottom editorial badge + Cadillac diagonal arrow */}
                    <div className="absolute right-3 bottom-3 left-3 z-20 flex items-end justify-between gap-2">
                      <div className="min-w-0 bg-night-950/92 px-3 py-1.5 text-ink-light">
                        <p className="truncate font-mono text-[11px] text-gold-400">
                          {member.committeeCode
                            ? `CAI | ${member.committeeCode}`
                            : "Student Member"}
                        </p>
                        <h3 className="truncate text-sm font-bold leading-snug text-ink-light">
                          {member.fullName}
                        </h3>
                      </div>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-night-950/92 text-ink-light">
                        <CadillacArrow className="h-4 w-4 fill-current transition-transform duration-300 group-hover:scale-110" />
                      </span>
                    </div>

                    {/* Cadillac F1 signature stepped black geometric block-shutter reveal */}
                    <div
                      ref={(el) => setShutterRef(idx, 0, el)}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 left-0 z-25 h-[42%] w-[62%] origin-top bg-night-950 will-change-transform"
                    />
                    <div
                      ref={(el) => setShutterRef(idx, 1, el)}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 right-0 z-25 h-[68%] w-[44%] origin-right bg-night-950 will-change-transform"
                    />
                    <div
                      ref={(el) => setShutterRef(idx, 2, el)}
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0 left-0 z-25 h-[34%] w-[48%] origin-bottom bg-night-950 will-change-transform"
                    />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Horizontal scroll progress rail */}
        {mounted && !isReduced && studentMembers.length > 0 && (
          <div className="mx-auto mt-6 w-full max-w-[1320px] px-4 sm:mt-8 sm:px-8">
            <div className="h-[2px] w-full overflow-hidden bg-ink-dark/12">
              <div
                ref={progressBarRef}
                style={{ transform: "scaleX(0)" }}
                className="h-full w-full origin-left bg-gold-500 will-change-transform"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
