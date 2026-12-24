"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { KineticText } from "@/components/motion/KineticText";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { MANIFESTO_FACTS } from "@/content/site";

gsap.registerPlugin(ScrollTrigger);

/**
 * Daylight Act II Manifesto section emerging seamlessly from inside the "MANY MORE" portal:
 * - Matches bg-day-50 outer canvas for a zero-seam handoff out of Slide 3
 * - Subtle scrubbed scale-up and rise into the high-contrast KineticText thesis grid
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
          scale: 0.96,
          y: 24,
        },
        {
          scale: 1,
          y: 0,
          ease: "power2.out",
          scrollTrigger: {
            trigger: wrap,
            start: "top 95%",
            end: "top 45%",
            scrub: 0.6,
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
        className="relative z-10 overflow-hidden bg-day-50 pt-20 pb-16 text-ink-dark will-change-transform sm:pt-24 sm:pb-20"
      >
        <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
          <div className="max-w-5xl">
            <KineticText
              as="h2"
              tone="day"
              text="Built at Block 4 Innovation Centre for hands-on research, outreach, and applied systems."
              italicWords={["hands-on"]}
              className="text-3xl font-bold leading-[1.08] tracking-tight text-ink-dark sm:text-5xl lg:text-[3.5rem]"
              stagger={0.05}
              delay={0.06}
            />
          </div>

          <div className="mt-14 grid grid-cols-1 gap-8 pt-2 md:grid-cols-3 md:gap-10">
            {MANIFESTO_FACTS.map((fact, idx) => (
              <ScrollReveal
                key={fact.label}
                variant="rise"
                delay={idx * 0.08}
                className="border-t border-ink-dark/14 pt-6"
              >
                <p className="font-mono text-xs text-gold-700">{fact.label}</p>
                <h3 className="mt-2 text-lg font-semibold text-ink-dark">{fact.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-dark-muted">{fact.body}</p>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
