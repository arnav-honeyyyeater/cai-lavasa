"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import Snap from "lenis/snap";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { applyDeviceProfileToDocument } from "@/lib/device-profile";
import { normalizeWheelDeltaY, rubberband } from "@/lib/rubberband";
import {
  getLenis,
  isScrollLocked,
  refreshSnapPoints,
  runScrollInterceptors,
  setSmoothScrollInstances,
} from "@/lib/smooth-scroll";

gsap.registerPlugin(ScrollTrigger);

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = Boolean(pathname?.startsWith("/admin"));

  useEffect(() => {
    const onVisibility = () => {
      document.body.dataset.tabHidden = document.hidden ? "true" : "false";
    };
    document.addEventListener("visibilitychange", onVisibility);

    if (isAdmin) {
      return () => {
        document.removeEventListener("visibilitychange", onVisibility);
      };
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      return () => {
        document.removeEventListener("visibilitychange", onVisibility);
      };
    }

    ScrollTrigger.config({ ignoreMobileResize: true });
    let currentTier = applyDeviceProfileToDocument().tier;

    const lenis = new Lenis({
      lerp: 0.145,
      wheelMultiplier: 1.0,
      smoothWheel: true,
      allowNestedScroll: true,
      stopInertiaOnNavigate: true,
      virtualScroll: (data) => runScrollInterceptors(data),
    });

    const snap = new Snap(lenis, {
      type: "proximity",
      distanceThreshold: "10%",
      debounce: 240,
      duration: 0.65,
      easing: (t) => 1 - Math.pow(1 - t, 4),
    });

    setSmoothScrollInstances(lenis, snap);

    let pullAcc = 0;
    let currentY = 0;
    let bounceBackTimer: number | undefined;
    let bounceTween: gsap.core.Tween | null = null;
    let prevScroll = lenis.scroll;

    const getTarget = () => document.querySelector<HTMLElement>("[data-rubberband]");
    const maxDimension = () => Math.min(110, Math.round(window.innerHeight * 0.14));

    const applyY = (y: number) => {
      currentY = y;
      const target = getTarget();
      if (!target) return;
      if (Math.abs(y) < 0.25) {
        currentY = 0;
        target.style.transform = "";
      } else {
        target.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
      }
    };

    const cancelBounceImmediate = () => {
      window.clearTimeout(bounceBackTimer);
      bounceBackTimer = undefined;
      bounceTween?.kill();
      bounceTween = null;
      pullAcc = 0;
      applyY(0);
      if (!isScrollLocked()) {
        snap.start();
      }
    };

    const scheduleSpringBack = (delayMs = 85) => {
      window.clearTimeout(bounceBackTimer);
      bounceBackTimer = window.setTimeout(() => {
        bounceBackTimer = undefined;
        bounceTween?.kill();
        if (Math.abs(currentY) < 0.25) {
          pullAcc = 0;
          applyY(0);
          if (!isScrollLocked()) snap.start();
          return;
        }
        const proxy = { y: currentY };
        bounceTween = gsap.to(proxy, {
          y: 0,
          duration: 0.5,
          ease: "elastic.out(0.85, 0.78)",
          onUpdate: () => applyY(proxy.y),
          onComplete: () => {
            bounceTween = null;
            pullAcc = 0;
            applyY(0);
            if (!isScrollLocked()) snap.start();
          },
        });
      }, delayMs);
    };

    const onWheel = (e: WheelEvent) => {
      if (isScrollLocked() || lenis.isStopped || e.ctrlKey || document.hidden) return;
      const eventTarget = e.target as Element | null;
      if (
        eventTarget?.closest?.("[data-lenis-prevent]") ||
        eventTarget?.closest?.("[data-lenis-prevent-wheel]")
      ) {
        return;
      }

      const dy = normalizeWheelDeltaY(e.deltaY, e.deltaMode, window.innerHeight);
      if (dy === 0) return;

      const atTop = lenis.scroll <= 1 && dy < 0;
      const atBottom = lenis.limit > 0 && lenis.scroll >= lenis.limit - 1 && dy > 0;

      if (atTop || atBottom) {
        bounceTween?.kill();
        bounceTween = null;
        snap.stop();
        pullAcc = Math.max(-1200, Math.min(1200, pullAcc + -dy * 0.85));
        applyY(rubberband(pullAcc, maxDimension(), 0.55));
        scheduleSpringBack(85);
      } else if (Math.abs(currentY) > 0.25 || pullAcc !== 0) {
        cancelBounceImmediate();
      }
    };

    lenis.on("scroll", () => {
      ScrollTrigger.update();

      if (!isScrollLocked() && lenis.limit > 0) {
        if (prevScroll > 1 && lenis.scroll <= 0.5 && lenis.velocity < -5) {
          bounceTween?.kill();
          bounceTween = null;
          pullAcc = Math.min(260, Math.abs(lenis.velocity) * 7);
          applyY(rubberband(pullAcc, maxDimension(), 0.55));
          scheduleSpringBack(24);
        } else if (
          prevScroll < lenis.limit - 1 &&
          lenis.scroll >= lenis.limit - 0.5 &&
          lenis.velocity > 5
        ) {
          bounceTween?.kill();
          bounceTween = null;
          pullAcc = -Math.min(260, Math.abs(lenis.velocity) * 7);
          applyY(rubberband(pullAcc, maxDimension(), 0.55));
          scheduleSpringBack(24);
        }
      }

      prevScroll = lenis.scroll;
    });

    const tick = (time: number) => {
      if (!document.hidden) {
        lenis.raf(time * 1000);
      }
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    ScrollTrigger.addEventListener("refresh", refreshSnapPoints);

    const onScrollTop = () => {
      cancelBounceImmediate();
      lenis.scrollTo(0, { immediate: true });
      ScrollTrigger.refresh();
    };
    const onScrollTo = (e: Event) => {
      const detail = (e as CustomEvent<{ top?: number; duration?: number; immediate?: boolean }>)
        .detail;
      if (typeof detail?.top !== "number" || Number.isNaN(detail.top)) return;
      cancelBounceImmediate();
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

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("cai-scroll-top", onScrollTop);
    window.addEventListener("cai-scroll-to", onScrollTo);
    window.addEventListener("resize", syncDeviceTier, { passive: true });
    window.addEventListener("orientationchange", onOrientationChange);

    return () => {
      window.clearTimeout(orientationTimer);
      window.clearTimeout(bounceBackTimer);
      bounceTween?.kill();
      applyY(0);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("cai-scroll-top", onScrollTop);
      window.removeEventListener("cai-scroll-to", onScrollTo);
      window.removeEventListener("resize", syncDeviceTier);
      window.removeEventListener("orientationchange", onOrientationChange);
      document.removeEventListener("visibilitychange", onVisibility);
      ScrollTrigger.removeEventListener("refresh", refreshSnapPoints);
      gsap.ticker.remove(tick);
      setSmoothScrollInstances(null, null);
      snap.destroy();
      lenis.destroy();
    };
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) return;
    const target = document.querySelector<HTMLElement>("[data-rubberband]");
    if (target) {
      target.style.transform = "";
    }
    const id = window.requestAnimationFrame(() => {
      getLenis()?.resize();
      ScrollTrigger.refresh();
      refreshSnapPoints();
    });
    return () => window.cancelAnimationFrame(id);
  }, [pathname, isAdmin]);

  return <>{children}</>;
}
