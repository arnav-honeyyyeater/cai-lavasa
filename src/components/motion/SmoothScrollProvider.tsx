"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { applyDeviceProfileToDocument } from "@/lib/device-profile";

gsap.registerPlugin(ScrollTrigger);

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const onVisibility = () => {
      document.body.dataset.tabHidden = document.hidden ? "true" : "false";
    };
    document.addEventListener("visibilitychange", onVisibility);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      return () => {
        document.removeEventListener("visibilitychange", onVisibility);
      };
    }

    ScrollTrigger.config({ ignoreMobileResize: true });
    let currentTier = applyDeviceProfileToDocument().tier;

    const lenis = new Lenis({
      lerp: 0.12,
      wheelMultiplier: 1.0,
      smoothWheel: true,
    });

    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => {
      if (!document.hidden) {
        lenis.raf(time * 1000);
      }
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const onScrollTop = () => {
      lenis.scrollTo(0, { immediate: true });
      ScrollTrigger.refresh();
    };
    const onScrollTo = (e: Event) => {
      const detail = (e as CustomEvent<{ top?: number; duration?: number; immediate?: boolean }>)
        .detail;
      if (typeof detail?.top !== "number" || Number.isNaN(detail.top)) return;
      lenis.scrollTo(detail.top, {
        duration: detail.duration ?? 0.95,
        immediate: Boolean(detail.immediate),
        easing: (t) => 1 - Math.pow(1 - t, 3),
        lock: false,
        force: true,
      });
    };
    let orientationTimer: number | undefined;
    const syncDeviceTier = () => {
      const nextTier = applyDeviceProfileToDocument().tier;
      if (nextTier !== currentTier) {
        currentTier = nextTier;
        ScrollTrigger.refresh();
      }
    };
    const onOrientationChange = () => {
      window.clearTimeout(orientationTimer);
      orientationTimer = window.setTimeout(() => {
        applyDeviceProfileToDocument();
        ScrollTrigger.refresh();
      }, 180);
    };
    window.addEventListener("cai-scroll-top", onScrollTop);
    window.addEventListener("cai-scroll-to", onScrollTo);
    window.addEventListener("resize", syncDeviceTier, { passive: true });
    window.addEventListener("orientationchange", onOrientationChange);

    return () => {
      window.clearTimeout(orientationTimer);
      window.removeEventListener("cai-scroll-top", onScrollTop);
      window.removeEventListener("cai-scroll-to", onScrollTo);
      window.removeEventListener("resize", syncDeviceTier);
      window.removeEventListener("orientationchange", onOrientationChange);
      document.removeEventListener("visibilitychange", onVisibility);
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
