"use client";

import { useSyncExternalStore } from "react";

export type DeviceTier = "mobile" | "tablet" | "desktop";

export interface DeviceProfile {
  tier: DeviceTier;
  width: number;
  height: number;
}

const DESKTOP_SNAPSHOT: DeviceProfile = {
  tier: "desktop",
  width: 1440,
  height: 900,
};

export function detectDeviceTier(width: number): DeviceTier {
  if (width < 768) return "mobile";
  if (width < 1024) return "tablet";
  return "desktop";
}

export function detectDeviceProfile(): DeviceProfile {
  if (typeof window === "undefined") return DESKTOP_SNAPSHOT;
  const width = window.innerWidth;
  const height = window.innerHeight;
  return {
    tier: detectDeviceTier(width),
    width,
    height,
  };
}

export function applyDeviceProfileToDocument(): DeviceProfile {
  const profile = detectDeviceProfile();
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.dataset.device = profile.tier;
    root.style.setProperty("--cai-vw", `${profile.width}px`);
    root.style.setProperty("--cai-vh", `${profile.height}px`);
  }
  return profile;
}

let cachedProfile: DeviceProfile = DESKTOP_SNAPSHOT;

function subscribeDevice(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const update = () => {
    const next = applyDeviceProfileToDocument();
    if (
      next.tier !== cachedProfile.tier ||
      next.width !== cachedProfile.width ||
      next.height !== cachedProfile.height
    ) {
      cachedProfile = next;
      onChange();
    }
  };

  update();
  window.addEventListener("resize", update, { passive: true });
  window.addEventListener("orientationchange", update, { passive: true });
  return () => {
    window.removeEventListener("resize", update);
    window.removeEventListener("orientationchange", update);
  };
}

function getDeviceSnapshot(): DeviceProfile {
  if (typeof window === "undefined") return DESKTOP_SNAPSHOT;
  const next = detectDeviceProfile();
  if (
    next.tier !== cachedProfile.tier ||
    next.width !== cachedProfile.width ||
    next.height !== cachedProfile.height
  ) {
    cachedProfile = next;
  }
  return cachedProfile;
}

function getServerDeviceSnapshot(): DeviceProfile {
  return DESKTOP_SNAPSHOT;
}

export function useDeviceProfile(): DeviceProfile {
  return useSyncExternalStore(subscribeDevice, getDeviceSnapshot, getServerDeviceSnapshot);
}
