import type Lenis from "lenis";
import type { VirtualScrollData } from "lenis";
import type Snap from "lenis/snap";

let lenisInstance: Lenis | null = null;
let snapInstance: Snap | null = null;
const activeLocks = new Set<string>();
const snapProviders = new Map<string, () => number[]>();
const scrollInterceptors = new Map<string, (data: VirtualScrollData) => boolean>();
let snapUnsubs: Array<() => void> = [];
const readyListeners = new Set<(lenis: Lenis | null) => void>();
let prevDocOverflow = "";
let prevBodyOverflow = "";

function canScrollWithinLock(target: EventTarget | null, deltaY: number): boolean {
  if (!(target instanceof Element)) return false;
  let node: Element | null = target;
  while (node && node !== document.body && node !== document.documentElement) {
    if (node instanceof HTMLElement) {
      const style = window.getComputedStyle(node);
      const isScrollableY = style.overflowY === "auto" || style.overflowY === "scroll";
      if (isScrollableY && node.scrollHeight > node.clientHeight + 1) {
        if (deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) {
          return true;
        }
        if (deltaY < 0 && node.scrollTop > 1) {
          return true;
        }
      }
    }
    node = node.parentElement;
  }
  return false;
}

function handleLockedWheel(e: WheelEvent): void {
  if (activeLocks.size === 0) return;
  if (!canScrollWithinLock(e.target, e.deltaY) && e.cancelable) {
    e.preventDefault();
  }
  e.stopPropagation();
}

function handleLockedTouchMove(e: TouchEvent): void {
  if (activeLocks.size === 0) return;
  if (!canScrollWithinLock(e.target, 1) && !canScrollWithinLock(e.target, -1) && e.cancelable) {
    e.preventDefault();
  }
}

export function refreshSnapPoints(): void {
  for (const unsub of snapUnsubs) {
    unsub();
  }
  snapUnsubs = [];

  if (!snapInstance) return;

  const rawPoints: number[] = [];
  for (const getPoints of snapProviders.values()) {
    const pts = getPoints();
    for (const pt of pts) {
      if (Number.isFinite(pt) && pt >= 0) {
        rawPoints.push(pt);
      }
    }
  }

  rawPoints.sort((a, b) => a - b);

  const deduped: number[] = [];
  for (const pt of rawPoints) {
    if (deduped.length === 0 || Math.abs(pt - deduped[deduped.length - 1]) > 4) {
      deduped.push(pt);
    }
  }

  for (const pt of deduped) {
    snapUnsubs.push(snapInstance.add(pt));
  }
}

export function setSmoothScrollInstances(lenis: Lenis | null, snap: Snap | null): void {
  for (const unsub of snapUnsubs) {
    unsub();
  }
  snapUnsubs = [];

  lenisInstance = lenis;
  snapInstance = snap;

  if (activeLocks.size > 0) {
    lenisInstance?.stop();
    snapInstance?.stop();
  }

  refreshSnapPoints();

  for (const listener of readyListeners) {
    listener(lenisInstance);
  }
}

export function getLenis(): Lenis | null {
  return lenisInstance;
}

export function isScrollLocked(): boolean {
  return activeLocks.size > 0;
}

export function acquireScrollLock(id: string): () => void {
  const wasUnlocked = activeLocks.size === 0;
  activeLocks.add(id);

  if (wasUnlocked && typeof document !== "undefined") {
    prevDocOverflow = document.documentElement.style.overflow;
    prevBodyOverflow = document.body.style.overflow;
    lenisInstance?.stop();
    snapInstance?.stop();
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    window.addEventListener("wheel", handleLockedWheel, { capture: true, passive: false });
    window.addEventListener("touchmove", handleLockedTouchMove, { capture: true, passive: false });
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeLocks.delete(id);
    if (activeLocks.size === 0 && typeof document !== "undefined") {
      window.removeEventListener("wheel", handleLockedWheel, { capture: true });
      window.removeEventListener("touchmove", handleLockedTouchMove, { capture: true });
      document.documentElement.style.overflow = prevDocOverflow;
      document.body.style.overflow = prevBodyOverflow;
      lenisInstance?.start();
      snapInstance?.start();
    }
  };
}

export function registerSnapProvider(id: string, getPoints: () => number[]): () => void {
  snapProviders.set(id, getPoints);
  refreshSnapPoints();

  return () => {
    if (snapProviders.delete(id)) {
      refreshSnapPoints();
    }
  };
}

export function onLenisReady(cb: (lenis: Lenis | null) => void): () => void {
  if (lenisInstance) {
    cb(lenisInstance);
  }
  readyListeners.add(cb);
  return () => {
    readyListeners.delete(cb);
  };
}

export function registerScrollInterceptor(
  id: string,
  fn: (data: VirtualScrollData) => boolean
): () => void {
  scrollInterceptors.set(id, fn);
  return () => {
    scrollInterceptors.delete(id);
  };
}

export function runScrollInterceptors(data: VirtualScrollData): boolean {
  for (const fn of scrollInterceptors.values()) {
    if (fn(data) === false) {
      return false;
    }
  }
  return true;
}
