"use client";

import { useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from "motion/react";
import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import {
  CadillacArrow,
  CadillacTeamGrid,
  type TeamCardMember,
} from "@/components/team/CadillacTeamGrid";
import { KineticText } from "@/components/motion/KineticText";
import { Button } from "@/components/ui/Button";
import { MemberPortrait } from "@/components/ui/MemberPortrait";
import { EASE_OUT } from "@/lib/intro-phase";

const emptySubscribe = () => () => {};

/**
 * Cadillac Formula 1 Team-inspired Horizontal Gallery with smooth native scroll-snap + arrow controls:
 * - Zero scroll-hijack pin trapping; live horizontal progress bar + subtle velocity skew tilt
 * - Sharp 0px frames, top-right CHRIST Gold accent bar sweep, diagonal arrow, and constellation monograms
 */
export function TeamPreviewSection({ members }: { members: TeamCardMember[] }) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const isReduced = mounted && Boolean(reduced);

  const previewMembers = members.filter((m) => m.department !== "Faculty").slice(0, 8);

  const { scrollXProgress } = useScroll({ container: scrollerRef });
  const smoothX = useSpring(scrollXProgress, { stiffness: 180, damping: 28 });
  const scrollVelocity = useVelocity(scrollXProgress);
  const smoothVelocity = useSpring(scrollVelocity, { stiffness: 260, damping: 30 });
  const skewX = useTransform(smoothVelocity, [-1.5, 0, 1.5], isReduced ? [0, 0, 0] : [2.4, 0, -2.4]);

  const scrollTrack = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 360, behavior: isReduced ? "auto" : "smooth" });
  };

  return (
    <section
      id="people"
      data-theme="day"
      className="relative border-t border-ink-dark/10 bg-day-50 py-20 text-ink-dark sm:py-24"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <KineticText
              as="h2"
              tone="day"
              text="People and student members"
              className="text-4xl font-bold tracking-tight text-ink-dark sm:text-5xl"
            />
            <p className="mt-2 max-w-[56ch] text-base text-ink-dark-muted">
              Twelve student builders and coordinators alongside faculty mentors at CHRIST Pune
              Lavasa.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 lg:flex">
              <button
                type="button"
                onClick={() => scrollTrack(-1)}
                aria-label="Scroll team cards left"
                className="btn-sweep inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[2px] border border-ink-dark/20 bg-day-white text-ink-dark transition-colors hover:border-night-950"
              >
                <ArrowLeft size={16} weight="bold" className="relative z-10" />
              </button>
              <button
                type="button"
                onClick={() => scrollTrack(1)}
                aria-label="Scroll team cards right"
                className="btn-sweep inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[2px] border border-ink-dark/20 bg-day-white text-ink-dark transition-colors hover:border-night-950"
              >
                <ArrowRight size={16} weight="bold" className="relative z-10" />
              </button>
            </div>
            <Button href="/team" variant="primary" tone="day">
              Explore full directory
              <CadillacArrow className="h-3.5 w-3.5 fill-current" />
            </Button>
          </div>
        </div>

        {/* DESKTOP SMOOTH HORIZONTAL SCROLL-SNAP STRIP + VELOCITY SKEW + PROGRESS RAIL */}
        <div
          ref={scrollerRef}
          className="mt-12 hidden snap-x snap-mandatory gap-8 overflow-x-auto pb-4 lg:flex"
        >
          {previewMembers.map((member, idx) => (
            <motion.div
              key={member.id}
              initial={isReduced ? false : { opacity: 0, y: 28 }}
              animate={isReduced ? { opacity: 1, y: 0 } : undefined}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.65, delay: Math.min(idx, 4) * 0.07, ease: EASE_OUT }}
              style={isReduced ? undefined : { skewX }}
              className="flex h-[372px] shrink-0 snap-start items-center"
            >
              <Link
                href="/team"
                className="group relative block aspect-[4/5] h-[356px] overflow-hidden rounded-none bg-night-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt-500"
              >
                <div
                  aria-hidden="true"
                  className="absolute top-0 right-0 z-20 h-[6px] w-[36%] bg-gold-500 transition-all duration-300 group-hover:w-full"
                />

                <MemberPortrait
                  fullName={member.fullName}
                  roleTitle={member.roleTitle}
                  src={member.colorUrl}
                  className="ev-thumb"
                />

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1/2 bg-gradient-to-t from-night-950/92 via-night-950/45 to-transparent"
                />

                <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-3 p-4 text-ink-light">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-gold-400">
                      {member.committeeCode
                        ? `CAI | ${member.committeeCode}`
                        : member.department === "Faculty"
                          ? "Faculty Mentor"
                          : "Student Member"}
                    </p>
                    <h3 className="mt-1 truncate text-base font-bold leading-snug text-ink-light">
                      {member.fullName}
                    </h3>
                  </div>
                  <CadillacArrow className="h-6 w-6 shrink-0 fill-ink-light transition-transform duration-300 group-hover:scale-110" />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Live horizontal progress indicator on desktop */}
        {mounted && !isReduced && previewMembers.length > 0 && (
          <div className="mt-4 hidden h-[2px] w-full overflow-hidden bg-ink-dark/12 lg:block">
            <motion.div
              style={{ scaleX: smoothX }}
              className="h-full w-full origin-left bg-gold-500"
            />
          </div>
        )}

        {/* MOBILE / TABLET (< 1024px) */}
        <div className="mt-10 lg:hidden">
          <CadillacTeamGrid members={previewMembers.slice(0, 4)} />
        </div>
      </div>
    </section>
  );
}
