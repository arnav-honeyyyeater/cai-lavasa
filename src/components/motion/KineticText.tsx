"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface KineticTextProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "p";
  className?: string;
  italicWords?: string[];
  tone?: "night" | "day";
  stagger?: number;
  delay?: number;
}

/**
 * Masked upward clip reveal with expo.out easing and generous descender clearance
 * so glyphs never slice mid-reveal or remain hidden on anchor jumps.
 */
export function KineticText({
  text,
  as: Tag = "h2",
  className = "",
  italicWords = [],
  tone = "night",
  stagger = 0.055,
  delay = 0.1,
}: KineticTextProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      const words = el.querySelectorAll<HTMLElement>("[data-kinetic-word]");
      const rect = el.getBoundingClientRect();

      if (rect.bottom < 0) {
        gsap.set(words, { yPercent: 0, opacity: 1 });
        return;
      }

      const tween = gsap.fromTo(
        words,
        { yPercent: 95, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.5,
          delay: Math.min(delay, 0.04),
          ease: "expo.out",
          stagger: Math.min(stagger, 0.025),
          scrollTrigger: {
            trigger: el,
            start: "top 96%",
            once: true,
            fastScrollEnd: true,
            onLeave: () => gsap.set(words, { yPercent: 0, opacity: 1 }),
            onEnterBack: () => gsap.set(words, { yPercent: 0, opacity: 1 }),
          },
        }
      );

      if (rect.top < window.innerHeight * 0.96) {
        tween.play();
      }
    }, el);

    return () => ctx.revert();
  }, [delay, stagger, text]);

  const words = text.split(/\s+/);
  const italicSet = new Set(italicWords.map((w) => w.toLowerCase()));
  const wrapperClass = `${/\bleading-/.test(className) ? "" : "leading-[1.12] "}${className}`.trim();

  return (
    <Tag ref={ref as never} aria-label={text} className={wrapperClass}>
      {words.map((word, idx) => {
        const bare = word.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
        const isItalic = italicSet.has(bare);
        return (
          <span
            key={`${word}-${idx}`}
            aria-hidden="true"
            className="inline-block overflow-hidden align-bottom -my-[0.15em] py-[0.15em]"
          >
            <span
              data-kinetic-word=""
              className={`inline-block will-change-transform ${
                isItalic
                  ? `italic pr-[0.06em] ${tone === "day" ? "text-gold-700" : "text-gold-400"}`
                  : ""
              }`}
            >
              {word}
            </span>
            {idx < words.length - 1 ? "\u00A0" : ""}
          </span>
        );
      })}
    </Tag>
  );
}
