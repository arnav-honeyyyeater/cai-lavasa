"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { KineticText } from "@/components/motion/KineticText";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { MANIFESTO_FACTS, SITE_INFO } from "@/content/site";

gsap.registerPlugin(ScrollTrigger);

/**
 * Daylight Act II Manifesto emerging cleanly from the Hero exit portal:
 * - Architectural coordinate masthead rule + crisp KineticText display thesis
 * - Numbered institutional pillar cards with subtle gold datum ticks
 */
export function KineticManifesto() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const content = contentRef.current;
    if (!wrap || !content) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      content.style.transform = "none";
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        content,
        {
          scale: 0.985,
          y: 16,
        },
        {
          scale: 1,
          y: 0,
          ease: "power2.out",
          scrollTrigger: {
            trigger: wrap,
            start: "top 95%",
            end: "top 60%",
            scrub: 0.22,
            invalidateOnRefresh: true,
          },
        }
      );
    }, wrap);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={wrapRef} className="relative bg-day-50">
      <section
        ref={contentRef}
        data-theme="day"
        className="relative z-10 overflow-hidden bg-day-50 pt-14 pb-16 text-ink-dark will-change-transform sm:pt-20 sm:pb-24"
      >
        <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
          <div className="mb-10 flex flex-wrap items-center justify-between gap-3 border-b border-ink-dark/12 pb-4">
            <span className="font-mono text-xs font-medium text-gold-700">
              {SITE_INFO.inauguratedLabel}
            </span>
            <span className="font-mono text-xs text-ink-dark-muted">
              {SITE_INFO.coordinates}
            </span>
          </div>

          <div className="max-w-5xl">
            <KineticText
              as="h2"
              tone="day"
              text="Built at Block 4 Innovation Centre for hands-on research, outreach, and applied systems."
              italicWords={["hands-on"]}
              className="text-3xl font-bold leading-[1.08] tracking-tight text-ink-dark sm:text-5xl lg:text-[3.5rem]"
              stagger={0.04}
              delay={0.04}
            />
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:mt-14 md:grid-cols-3 md:gap-6">
            {MANIFESTO_FACTS.map((fact, idx) => (
              <ScrollReveal
                key={fact.label}
                variant="rise"
                delay={idx * 0.06}
                className="flex flex-col rounded-[2px] border border-ink-dark/10 bg-day-white/80 p-6 transition-colors duration-300 hover:border-ink-dark/25 sm:p-7"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="h-[2px] w-6 bg-gold-500" aria-hidden="true" />
                  <span className="font-mono text-[11px] font-medium text-ink-dark-muted">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </div>
                <p className="mt-4 font-mono text-xs font-semibold text-gold-700">
                  {fact.label}
                </p>
                <h3 className="mt-2 text-lg font-bold tracking-tight text-ink-dark">
                  {fact.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-dark-muted">
                  {fact.body}
                </p>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
