"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useReducedMotion } from "motion/react";
import { gsap } from "gsap";

const emptySubscribe = () => () => {};

/**
 * Clean page-slide curtain transition into the People & Committee Directory:
 * Slides smoothly upward to reveal the directory grid rising into place.
 */
export function DirectoryLaptopIntro() {
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);

  const reduced = useReducedMotion();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const isReduced = mounted && Boolean(reduced);

  const [done, setDone] = useState(false);

  useEffect(() => {
    if (isReduced) return;
    const curtain = curtainRef.current;
    const label = labelRef.current;
    if (!curtain) return;

    const tl = gsap.timeline({
      onComplete: () => setDone(true),
    });

    if (label) {
      tl.fromTo(
        label,
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.25, ease: "power2.out" },
        0
      );
    }

    tl.to(
      curtain,
      { yPercent: -100, duration: 0.72, ease: "power3.inOut" },
      0.18
    );

    return () => {
      tl.kill();
    };
  }, [isReduced]);

  if (isReduced || done) return null;

  return (
    <div
      ref={curtainRef}
      aria-hidden="true"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-night-950 will-change-transform select-none"
    >
      <div ref={labelRef} className="flex flex-col items-center gap-3 px-6 text-center">
        <span className="font-mono text-xs tracking-[0.22em] text-gold-400 uppercase">
          CAI Lavasa
        </span>
        <p className="text-2xl font-bold tracking-tight text-ink-light sm:text-3xl">
          People &amp; Committees
        </p>
        <div className="mt-1 h-[2px] w-16 bg-gold-500/70" />
      </div>
    </div>
  );
}
