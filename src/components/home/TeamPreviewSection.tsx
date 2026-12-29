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
import { registerSnapProvider } from "@/lib/smooth-scroll";

gsap.registerPlugin(ScrollTrigger);

const emptySubscribe = () => () => {};

/**
 * Editorial People Gallery:
 * - Desktop (>= 1024px): crisp pinned horizontal track glide (scrub 0.25) with proximity snaps
 *   and zero obscuring shutter bars.
 * - Mobile & Tablet (< 1024px): natural-flow native horizontal touch swipe track with snap points
 *   and zero dead vertical scroll trap.
 */
export function TeamPreviewSection({ members }: { members: TeamCardMember[] }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const viewportWrapRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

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

    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", () => {
      const getMaxScrollX = () => Math.max(0, track.scrollWidth - viewportWrap.clientWidth);

      const unregisterSnap = registerSnapProvider("team", () => {
        const rect = section.getBoundingClientRect();
        const sectionTop = rect.top + window.scrollY;
        const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
        return [Math.round(sectionTop), Math.round(sectionTop + scrollable)];
      });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.25,
          invalidateOnRefresh: true,
        },
      });

      tl.fromTo(
        track,
        { x: 0 },
        { x: () => -getMaxScrollX(), duration: 0.94, ease: "none" },
        0.02
      );

      if (progressBarRef.current) {
        tl.fromTo(
          progressBarRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.94, ease: "none" },
          0.02
        );
      }

      tl.to({}, { duration: 0.04 }, 0.96);

      return () => {
        unregisterSnap();
        gsap.set(track, { clearProps: "transform" });
      };
    });

    return () => mm.revert();
  }, [isReduced, studentMembers]);

  const renderMemberCard = (member: TeamCardMember, sizes: string) => (
    <Link
      href="/team"
      className="group relative block aspect-[4/5] w-full overflow-hidden rounded-none border border-ink-dark/10 bg-day-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt-500"
    >
      <div
        aria-hidden="true"
        className="absolute top-0 right-0 z-20 h-[4px] w-[36%] bg-gold-500 transition-all duration-300 group-hover:w-full"
      />
      <MemberPortrait
        fullName={member.fullName}
        roleTitle={member.roleTitle}
        src={member.colorUrl}
        sizes={sizes}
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
  );

  return (
    <section
      id="people"
      ref={sectionRef}
      data-theme="day"
      className={`relative border-t border-ink-dark/10 bg-day-white text-ink-dark ${
        isReduced ? "py-16 sm:py-20" : "py-16 sm:py-20 lg:min-h-[210dvh] lg:py-0"
      }`}
    >
      <div
        className={`flex flex-col justify-center ${
          isReduced ? "py-2" : "lg:sticky lg:top-0 lg:h-[100dvh] lg:overflow-hidden"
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

        {isReduced ? (
          <div className="mx-auto mt-8 w-full max-w-[1320px] px-4 sm:px-8">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
              {studentMembers.slice(0, 8).map((member) => (
                <div key={member.id}>
                  {renderMemberCard(member, "(max-width: 640px) 50vw, 25vw")}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Mobile & Tablet (< 1024px): Native horizontal touch swipe track */}
            <div
              data-lenis-prevent-horizontal=""
              className="no-scrollbar mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:px-8 lg:hidden"
            >
              {studentMembers.map((member) => (
                <div key={member.id} className="w-[225px] shrink-0 snap-start sm:w-[255px]">
                  {renderMemberCard(member, "(max-width: 640px) 225px, 255px")}
                </div>
              ))}
            </div>
            <p className="mt-3 px-4 font-mono text-[11px] text-ink-dark-muted sm:px-8 lg:hidden">
              Swipe across {studentMembers.length} student members →
            </p>

            {/* Desktop (>= 1024px): ScrollTrigger-scrubbed horizontal track */}
            <div
              ref={viewportWrapRef}
              className="mt-10 hidden w-full overflow-hidden lg:block lg:pl-[max(2rem,calc((100vw-1320px)/2+2rem))] lg:pr-12"
            >
              <div
                ref={trackRef}
                className="flex w-max items-start gap-7 pr-14 will-change-transform xl:gap-8"
              >
                {studentMembers.map((member, idx) => (
                  <div
                    key={member.id}
                    className={`w-[270px] shrink-0 xl:w-[300px] ${
                      idx % 2 === 0 ? "lg:mt-7" : "mt-0"
                    }`}
                  >
                    {renderMemberCard(member, "(max-width: 1280px) 270px, 300px")}
                  </div>
                ))}
              </div>
            </div>

            {/* Desktop horizontal scroll progress rail */}
            {mounted && studentMembers.length > 0 && (
              <div className="mx-auto mt-7 hidden w-full max-w-[1320px] px-8 lg:block">
                <div className="h-[2px] w-full overflow-hidden bg-ink-dark/12">
                  <div
                    ref={progressBarRef}
                    style={{ transform: "scaleX(0)" }}
                    className="h-full w-full origin-left bg-gold-500 will-change-transform"
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
