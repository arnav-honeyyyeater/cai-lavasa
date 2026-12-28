"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useReducedMotion } from "motion/react";
import { gsap } from "gsap";

const emptySubscribe = () => () => {};

/**
 * Unique Dual-Blade Observatory Aperture Transition for /tools:
 * Two architectural blades part horizontally from the center reticle to unveil the AI Tools Index.
 */
export function ToolsPageTransition() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const leftBladeRef = useRef<HTMLDivElement | null>(null);
  const rightBladeRef = useRef<HTMLDivElement | null>(null);
  const reticleRef = useRef<HTMLDivElement | null>(null);

  const reduced = useReducedMotion();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const isReduced = mounted && Boolean(reduced);

  const [done, setDone] = useState(false);

  useEffect(() => {
    if (isReduced) return;
    const left = leftBladeRef.current;
    const right = rightBladeRef.current;
    const reticle = reticleRef.current;
    if (!left || !right) return;

    const tl = gsap.timeline({
      onComplete: () => setDone(true),
    });

    if (reticle) {
      tl.fromTo(
        reticle,
        { scale: 0.88, opacity: 0, rotate: -16 },
        { scale: 1, opacity: 1, rotate: 0, duration: 0.28, ease: "power2.out" },
        0
      );
      tl.to(
        reticle,
        { scale: 1.25, opacity: 0, rotate: 18, duration: 0.34, ease: "power2.in" },
        0.24
      );
    }

    tl.to(
      left,
      { xPercent: -100, duration: 0.75, ease: "power3.inOut" },
      0.24
    );
    tl.to(
      right,
      { xPercent: 100, duration: 0.75, ease: "power3.inOut" },
      0.24
    );

    return () => {
      tl.kill();
    };
  }, [isReduced]);

  if (isReduced || done) return null;

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden select-none"
    >
      <div
        ref={leftBladeRef}
        className="absolute inset-y-0 left-0 w-1/2 border-r border-gold-400/25 bg-night-950 will-change-transform"
      />
      <div
        ref={rightBladeRef}
        className="absolute inset-y-0 right-0 w-1/2 border-l border-gold-400/25 bg-night-950 will-change-transform"
      />

      <div className="absolute inset-0 flex items-center justify-center">
        <div
          ref={reticleRef}
          className="flex h-36 w-36 flex-col items-center justify-center rounded-full border border-gold-400/45 bg-night-950/90 text-center shadow-2xl will-change-transform"
        >
          <span className="font-mono text-[10px] tracking-[0.22em] text-gold-400 uppercase">
            CAI Index
          </span>
          <p className="mt-1 text-sm font-bold tracking-tight text-ink-light">
            AI Tools
          </p>
        </div>
      </div>
    </div>
  );
}
