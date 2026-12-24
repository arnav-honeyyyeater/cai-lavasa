export interface TunnelSlot {
  index: number;
  wave: number;
  formation: "corners" | "cardinals";
  start: number;
  end: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export interface LoopSlot {
  index: number;
  wave: number;
  formation: "corners" | "cardinals";
  start: number;
  duration: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export interface PhotoFrameState {
  visible: boolean;
  opacity: number;
  x: number;
  y: number;
  scale: number;
  rotate: number;
  zIndex: number;
  localT: number;
}

type LaneSpec = readonly [startX: number, startY: number, endX: number, endY: number];

const CORNER_SLOTS: readonly LaneSpec[] = [
  [-0.23, -0.24, -0.5, -0.47],
  [0.23, -0.24, 0.5, -0.47],
  [-0.23, 0.24, -0.5, 0.47],
  [0.23, 0.24, 0.5, 0.47],
];

const CARDINAL_SLOTS: readonly LaneSpec[] = [
  [-0.3, 0.0, -0.58, 0.0],
  [0.3, 0.0, 0.58, 0.0],
  [0.0, -0.29, 0.0, -0.53],
  [0.0, 0.29, 0.0, 0.53],
];

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const denom = edge1 - edge0;
  if (denom === 0) return x >= edge1 ? 1 : 0;
  const t = Math.max(0, Math.min(1, (x - edge0) / denom));
  return t * t * (3 - 2 * t);
}

function frameFromLocalT(
  slot: { startX: number; startY: number; endX: number; endY: number },
  rawT: number,
  viewportWidth: number,
  viewportHeight: number
): PhotoFrameState {
  if (rawT <= 0 || rawT >= 1) {
    return {
      visible: false,
      opacity: 0,
      x: 0,
      y: 0,
      scale: 0.42,
      rotate: 0,
      zIndex: 1,
      localT: Math.max(0, Math.min(1, rawT)),
    };
  }

  const scale = 0.42 + Math.pow(rawT, 1.55) * 0.9;
  const posEase = Math.pow(rawT, 1.35);
  const x = (slot.startX + (slot.endX - slot.startX) * posEase) * viewportWidth;
  const y = (slot.startY + (slot.endY - slot.startY) * posEase) * viewportHeight;
  const opacity = smoothstep(0.0, 0.22, rawT) * (1 - smoothstep(0.74, 1.0, rawT));
  const zIndex = 10 + Math.round(rawT * 60);

  return {
    visible: opacity > 0.004,
    opacity,
    x,
    y,
    scale,
    rotate: 0,
    zIndex,
    localT: rawT,
  };
}

export function buildTunnelSlots(total: number): TunnelSlot[] {
  if (total <= 0) return [];
  if (total === 1) {
    const [startX, startY, endX, endY] = CORNER_SLOTS[0];
    return [
      {
        index: 0,
        wave: 0,
        formation: "corners",
        start: 0,
        end: 1,
        startX,
        startY,
        endX,
        endY,
      },
    ];
  }

  const totalWaves = Math.ceil(total / 4);
  const microStagger = 0.012;
  const rawSlots: TunnelSlot[] = [];

  if (totalWaves === 1) {
    const waveDuration = 1 - (total - 1) * microStagger;
    for (let i = 0; i < total; i += 1) {
      const [startX, startY, endX, endY] = CORNER_SLOTS[i];
      const start = i * microStagger;
      rawSlots.push({
        index: i,
        wave: 0,
        formation: "corners",
        start,
        end: start + waveDuration,
        startX,
        startY,
        endX,
        endY,
      });
    }
    return rawSlots;
  }

  const waveDuration = Math.min(0.42, Math.max(0.24, 1.5 / totalWaves));
  const rawStep = waveDuration * 0.54;

  let maxEnd = 0;
  for (let i = 0; i < total; i += 1) {
    const wave = Math.floor(i / 4);
    const slotInWave = i % 4;
    const formation: "corners" | "cardinals" = wave % 2 === 0 ? "corners" : "cardinals";
    const lanes = formation === "corners" ? CORNER_SLOTS : CARDINAL_SLOTS;
    const [startX, startY, endX, endY] = lanes[slotInWave];
    const start = wave * rawStep + slotInWave * microStagger;
    const end = start + waveDuration;
    if (end > maxEnd) maxEnd = end;
    rawSlots.push({
      index: i,
      wave,
      formation,
      start,
      end,
      startX,
      startY,
      endX,
      endY,
    });
  }

  const norm = maxEnd > 0 ? maxEnd : 1;
  return rawSlots.map((slot) => ({
    ...slot,
    start: slot.start / norm,
    end: slot.end / norm,
  }));
}

export function buildLoopSlots(total: number): LoopSlot[] {
  if (total <= 0) return [];
  const totalWaves = Math.ceil(total / 4);
  const microStagger = 0.012;
  const duration =
    totalWaves <= 1 ? 0.88 : Math.min(0.44, 1.82 / Math.max(totalWaves, 2));
  const slots: LoopSlot[] = [];

  for (let i = 0; i < total; i += 1) {
    const wave = Math.floor(i / 4);
    const slotInWave = i % 4;
    const formation: "corners" | "cardinals" = wave % 2 === 0 ? "corners" : "cardinals";
    const lanes = formation === "corners" ? CORNER_SLOTS : CARDINAL_SLOTS;
    const [startX, startY, endX, endY] = lanes[slotInWave];
    const start = (((wave / totalWaves) + slotInWave * microStagger) % 1 + 1) % 1;
    slots.push({
      index: i,
      wave,
      formation,
      start,
      duration,
      startX,
      startY,
      endX,
      endY,
    });
  }

  return slots;
}

export function computePhotoFrame(
  slot: TunnelSlot,
  tunnelProgress: number,
  viewportWidth: number,
  viewportHeight: number
): PhotoFrameState {
  const duration = Math.max(slot.end - slot.start, 0.0001);
  const rawT = (tunnelProgress - slot.start) / duration;
  return frameFromLocalT(slot, rawT, viewportWidth, viewportHeight);
}

export function computeLoopPhotoFrame(
  slot: LoopSlot,
  loopPhase: number,
  viewportWidth: number,
  viewportHeight: number
): PhotoFrameState {
  const wrappedDelta = (((loopPhase - slot.start) % 1) + 1) % 1;
  const rawT = wrappedDelta / Math.max(slot.duration, 0.0001);
  return frameFromLocalT(slot, rawT, viewportWidth, viewportHeight);
}

export type DepthLayer = "back" | "mid" | "front";

export interface DepthLoopSlot extends LoopSlot {
  depthLayer: DepthLayer;
  startScale: number;
  endScale: number;
  zOffset: number;
  radialScale: number;
}

function seededUnit(seed: number): number {
  const x = Math.sin((seed + 1) * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

const DEPTH_PRESETS: Record<
  DepthLayer,
  { startScale: number; endScale: number; zOffset: number; radialScale: number }
> = {
  back: { startScale: 0.14, endScale: 0.86, zOffset: 0, radialScale: 0.62 },
  mid: { startScale: 0.34, endScale: 1.16, zOffset: 18, radialScale: 0.96 },
  front: { startScale: 0.62, endScale: 1.48, zOffset: 36, radialScale: 1.15 },
};

const DEPTH_ORDER: readonly DepthLayer[] = ["back", "mid", "front"];

export function buildDepthLoopSlots(total: number): DepthLoopSlot[] {
  const base = buildLoopSlots(total);
  return base.map((slot) => {
    const rDepth = seededUnit(slot.index * 7 + 3);
    const rPhase = (seededUnit(slot.index * 13 + 5) - 0.5) * 0.06;
    const rRadial = 0.92 + seededUnit(slot.index * 19 + 11) * 0.16;
    const depthLayer = DEPTH_ORDER[Math.floor(rDepth * 3) % 3];
    const preset = DEPTH_PRESETS[depthLayer];

    return {
      ...slot,
      start: (((slot.start + rPhase) % 1) + 1) % 1,
      depthLayer,
      startScale: preset.startScale,
      endScale: preset.endScale,
      zOffset: preset.zOffset,
      radialScale: preset.radialScale * rRadial,
    };
  });
}

export function computeDepthLoopPhotoFrame(
  slot: DepthLoopSlot,
  loopPhase: number,
  viewportWidth: number,
  viewportHeight: number
): PhotoFrameState {
  const wrappedDelta = (((loopPhase - slot.start) % 1) + 1) % 1;
  const rawT = wrappedDelta / Math.max(slot.duration, 0.0001);

  if (rawT <= 0 || rawT >= 1) {
    return {
      visible: false,
      opacity: 0,
      x: 0,
      y: 0,
      scale: slot.startScale,
      rotate: 0,
      zIndex: 1,
      localT: Math.max(0, Math.min(1, rawT)),
    };
  }

  const scale = slot.startScale + Math.pow(rawT, 1.45) * (slot.endScale - slot.startScale);
  const posEase = Math.pow(rawT, 1.3);
  const x = (slot.startX + (slot.endX - slot.startX) * posEase) * slot.radialScale * viewportWidth;
  const y = (slot.startY + (slot.endY - slot.startY) * posEase) * slot.radialScale * viewportHeight;
  const opacity = smoothstep(0.0, 0.2, rawT) * (1 - smoothstep(0.75, 1.0, rawT));
  const zIndex = 10 + slot.zOffset + Math.round(rawT * 24);

  return {
    visible: opacity > 0.004,
    opacity,
    x,
    y,
    scale,
    rotate: 0,
    zIndex,
    localT: rawT,
  };
}

export function computeTunnelHeightDvh(photoCount: number): number {
  if (photoCount <= 0) return 210;
  return Math.max(540, Math.min(760, 340 + photoCount * 14));
}

export function computeActivePhotoIndex(total: number, tunnelProgress: number): number {
  if (total <= 0) return 0;
  if (total === 1) return 1;
  const clamped = (((tunnelProgress % 1) + 1) % 1);
  return Math.min(total, Math.max(1, Math.round(clamped * (total - 1)) + 1));
}
