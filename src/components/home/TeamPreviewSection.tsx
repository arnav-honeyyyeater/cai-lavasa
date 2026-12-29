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
import { rubberband } from "@/lib/rubberband";
import {
  getLenis,
  isScrollLocked,
  registerScrollInterceptor,
} from "@/lib/smooth-scroll";

gsap.registerPlugin(ScrollTrigger);

const emptySubscribe = () => () => {};

/**
 * Editorial People Gallery:
 * - Desktop (>= 1024px): crisp pinned horizontal track glide (scrub 0.25) with
 *   horizontal end-of-track scroll rubberbanding detent.
 * - Mobile & Tablet (< 1024px): natural-flow native horizontal touch swipe track
 *   with snap points and zero dead vertical scroll trap.
 */
export function TeamPreviewSection({ members }: { members: TeamCardMember[] }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const viewportWrapRef = useRef<HTMLDivElement | null>(null);
  const trackRubberRef = useRef<HTMLDivElement | null>(null);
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

      const TEAM_DETENT_PR = 0.94;
      const DETENT_MAX_X = 28;
      const DETENT_COOLDOWN_MS = 220;
      const DETENT_BREAKTHROUGH = 75;
      const RELEASE_DAMP_MS = 220;

      let detentState: "armed" | "engaged" | "released" = "armed";
      let detentPull = 0;
      let detentStretchX = 0;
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
          detentY: Math.round(sectionTop + TEAM_DETENT_PR * scrollable),
        };
      };

      const applyTrackStretch = (x: number) => {
        detentStretchX = x;
        const el = trackRubberRef.current;
        if (!el) return;
        if (Math.abs(x) < 0.25) {
          detentStretchX = 0;
          el.style.transform = "";
        } else {
          el.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
        }
      };

      const springTrackBack = (delayMs = 90, resetPull = true, duration = 0.46) => {
        window.clearTimeout(detentSpringTimer);
        detentSpringTimer = window.setTimeout(() => {
          detentSpringTimer = undefined;
          detentTween?.kill();
          if (Math.abs(detentStretchX) < 0.25) {
            if (resetPull) detentPull = 0;
            applyTrackStretch(0);
            return;
          }
          const proxy = { x: detentStretchX };
          detentTween = gsap.to(proxy, {
            x: 0,
            duration,
            ease: "elastic.out(0.88, 0.76)",
            onUpdate: () => applyTrackStretch(proxy.x),
            onComplete: () => {
              detentTween = null;
              if (resetPull) detentPull = 0;
              applyTrackStretch(0);
            },
          });
        }, delayMs);
      };

      const cancelTrackStretchImmediate = () => {
        window.clearTimeout(detentSpringTimer);
        detentSpringTimer = undefined;
        detentTween?.kill();
        detentTween = null;
        detentPull = 0;
        applyTrackStretch(0);
      };

      const bypassDetent = () => {
        bypassDetentUntil = performance.now() + 1400;
        detentState = "released";
        cancelTrackStretchImmediate();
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

      const unregisterInterceptor = registerScrollInterceptor("team-rubberband-detent", (data) => {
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
            lenis.scroll >= sectionTop + 0.78 * scrollable &&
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
            applyTrackStretch(-rubberband(impulse, DETENT_MAX_X, 0.55));
            springTrackBack(70, true);
            return false;
          }
          return true;
        }

        if (detentState === "engaged") {
          if (data.deltaY < -2) {
            detentState = "armed";
            detentPull = 0;
            springTrackBack(0, true, 0.35);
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
              applyTrackStretch(-rubberband(cushion, DETENT_MAX_X, 0.55));
              springTrackBack(90, true);
              return false;
            }

            detentPull += data.deltaY;
            if (detentPull >= DETENT_BREAKTHROUGH) {
              detentState = "released";
              detentPull = 0;
              releasedUntil = now + RELEASE_DAMP_MS;
              springTrackBack(0, true, 0.4);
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

            applyTrackStretch(-rubberband(detentPull, DETENT_MAX_X, 0.55));
            springTrackBack(90, true);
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

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.25,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const pr = self.progress;
            if (
              pr < 0.72 ||
              (pr > 0.99 && performance.now() >= bypassDetentUntil)
            ) {
              if (detentState !== "armed") {
                detentState = "armed";
                cancelTrackStretchImmediate();
              }
            } else if (
              detentState === "armed" &&
              performance.now() >= bypassDetentUntil &&
              prevPr < TEAM_DETENT_PR &&
              pr >= TEAM_DETENT_PR &&
              pr < 0.985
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
                applyTrackStretch(-rubberband(impulse, DETENT_MAX_X, 0.55));
                springTrackBack(60, true);
              }
            }
            prevPr = pr;
          },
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
        unregisterInterceptor();
        cancelTrackStretchImmediate();
        document.removeEventListener("click", onAnchorClick, true);
        window.removeEventListener("cai-scroll-top", bypassDetent);
        window.removeEventListener("cai-scroll-to", bypassDetent);
        window.removeEventListener("hashchange", bypassDetent);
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

            {/* Desktop (>= 1024px): ScrollTrigger-scrubbed horizontal track with rubberband wrapper */}
            <div
              ref={viewportWrapRef}
              className="mt-10 hidden w-full overflow-hidden lg:block lg:pl-[max(2rem,calc((100vw-1320px)/2+2rem))] lg:pr-12"
            >
              <div ref={trackRubberRef} className="w-max will-change-transform">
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
