"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { useIntroPhase } from "@/lib/intro-phase";

const emptySubscribe = () => () => {};

/**
 * Minimal Lusion-style right-edge scroll progress indicator.
 * Automatically switches contrast between Night and Daylight sections.
 */
export function ScrollProgressRail() {
  const reduced = useReducedMotion();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const phase = useIntroPhase();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });
  const [tone, setTone] = useState<"night" | "day">("night");

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-theme]"));
    if (sections.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          const t = visible[0].target.getAttribute("data-theme");
          if (t === "night" || t === "day") setTone(t);
        }
      },
      { rootMargin: "-40% 0px -40% 0px", threshold: [0, 0.25, 0.6] }
    );

    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  if (mounted && reduced) return null;

  const isSky = phase === "sky";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed top-[40vh] right-4 z-30 hidden h-[20vh] w-[3px] overflow-hidden rounded-full transition-[opacity,background-color] duration-500 motion-reduce:hidden md:block ${
        isSky ? "opacity-0" : "opacity-100"
      } ${tone === "day" ? "bg-ink-dark/15" : "bg-ink-light/18"}`}
    >
      <motion.div
        style={{ scaleY: smoothProgress }}
        className={`h-full w-full origin-top rounded-full ${
          tone === "day" ? "bg-night-950" : "bg-gold-400"
        }`}
      />
    </div>
  );
}
