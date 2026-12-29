"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * 1:1 ported dual-layer difference observatory cursor (divulgacion.trioeclipses.es):
 * - Mounted globally on desktop fine-pointer devices only (disabled on /admin routes)
 * - Smooth 0.18 lerp outer ring + instant inner 6px dot, mixed in difference mode
 */
export function ObservatoryCursor() {
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith("/admin");
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLSpanElement | null>(null);
  const ringRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (isAdminRoute) return;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wrap = wrapRef.current;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!finePointer || reduced || !wrap || !dot || !ring) return;

    const target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const ringPos = { ...target };
    let rafId = 0;

    const tick = () => {
      ringPos.x += (target.x - ringPos.x) * 0.18;
      ringPos.y += (target.y - ringPos.y) * 0.18;
      ring.style.transform = `translate3d(${ringPos.x.toFixed(2)}px, ${ringPos.y.toFixed(2)}px, 0)`;

      if (Math.abs(target.x - ringPos.x) + Math.abs(target.y - ringPos.y) > 0.3) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      target.x = e.clientX;
      target.y = e.clientY;
      dot.style.transform = `translate3d(${target.x}px, ${target.y}px, 0)`;
      wrap.dataset.ready = "true";
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onOver = (e: PointerEvent) => {
      const el = e.target as HTMLElement | null;
      const interactive =
        Boolean(el?.closest('a, button, [role="button"], [data-cursor]')) &&
        !el?.closest('input, textarea, select, [role="dialog"] button');
      wrap.dataset.hover = interactive ? "true" : "false";
    };

    const onLeave = () => {
      wrap.dataset.ready = "false";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [isAdminRoute]);

  if (isAdminRoute) return null;

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="esa-cursor"
      data-ready="false"
      data-hover="false"
    >
      <span ref={dotRef} className="esa-cursor__dot" />
      <span ref={ringRef} className="esa-cursor__ring">
        <span />
      </span>
    </div>
  );
}
