"use client";

import { useSyncExternalStore } from "react";

export type IntroPhase = "sky" | "ui" | "handoff" | "done";

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;

const PHASE_ORDER: IntroPhase[] = ["sky", "ui", "handoff", "done"];

let currentPhase: IntroPhase = "sky";
const listeners = new Set<() => void>();

export function getIntroPhase(): IntroPhase {
  return currentPhase;
}

function subscribeIntroPhase(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setIntroPhase(next: IntroPhase): void {
  if (currentPhase === next) return;
  if (PHASE_ORDER.indexOf(next) < PHASE_ORDER.indexOf(currentPhase)) return;
  currentPhase = next;
  listeners.forEach((fn) => fn());
}

export function resetIntroPhase(): void {
  if (currentPhase === "sky") return;
  currentPhase = "sky";
  listeners.forEach((fn) => fn());
}

export function requestIntroSkip(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("cai-eclipse-skip"));
  }
}

export function useIntroPhase(): IntroPhase {
  return useSyncExternalStore(subscribeIntroPhase, getIntroPhase, () => "sky");
}
