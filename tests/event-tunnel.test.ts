import { describe, expect, it } from "vitest";
import {
  buildLoopSlots,
  buildTunnelSlots,
  computeActivePhotoIndex,
  computeLoopPhotoFrame,
  computePhotoFrame,
  computeTunnelHeightDvh,
  smoothstep,
} from "@/lib/event-tunnel";

describe("Event tunnel architectural quartet math", () => {
  it("computes smoothstep clamped to [0, 1]", () => {
    expect(smoothstep(0.2, 0.8, 0.0)).toBe(0);
    expect(smoothstep(0.2, 0.8, 0.5)).toBeCloseTo(0.5, 5);
    expect(smoothstep(0.2, 0.8, 1.0)).toBe(1);
    expect(smoothstep(0.5, 0.5, 0.4)).toBe(0);
    expect(smoothstep(0.5, 0.5, 0.5)).toBe(1);
  });

  it("arranges 20 photos into 5 alternating corners and cardinals quartet waves", () => {
    const slots = buildTunnelSlots(20);
    expect(slots).toHaveLength(20);
    expect(slots[0].start).toBeCloseTo(0, 6);
    expect(slots[19].end).toBeCloseTo(1, 6);

    for (let i = 0; i < slots.length; i += 1) {
      const expectedWave = Math.floor(i / 4);
      const expectedFormation = expectedWave % 2 === 0 ? "corners" : "cardinals";
      expect(slots[i].wave).toBe(expectedWave);
      expect(slots[i].formation).toBe(expectedFormation);
      expect(slots[i].start).toBeLessThan(slots[i].end);
      const mid = (slots[i].start + slots[i].end) / 2;
      const frame = computePhotoFrame(slots[i], mid, 1440, 900);
      expect(frame.visible).toBe(true);
      expect(frame.opacity).toBeGreaterThanOrEqual(0.99);
      expect(frame.rotate).toBe(0);
    }
  });

  it("prevents same-orientation waves (wave and wave+2) from overlapping", () => {
    const slots = buildTunnelSlots(20);
    for (let i = 0; i + 8 < slots.length; i += 1) {
      expect(slots[i].end).toBeLessThanOrEqual(slots[i + 8].start + 0.005);
    }
  });

  it("keeps visible photos clear of the center title safe-zone", () => {
    const slots = buildTunnelSlots(20);
    const vw = 1440;
    const vh = 900;

    for (const slot of slots) {
      for (let step = 1; step < 20; step += 1) {
        const localT = step / 20;
        const progress = slot.start + localT * (slot.end - slot.start);
        const frame = computePhotoFrame(slot, progress, vw, vh);
        if (frame.opacity > 0.1) {
          const clearX = Math.abs(frame.x) >= 0.2 * vw;
          const clearY = Math.abs(frame.y) >= 0.22 * vh;
          expect(clearX || clearY).toBe(true);
        }
      }
    }
  });

  it("keeps all photos hidden at tunnel boundaries (0 and 1)", () => {
    const slots = buildTunnelSlots(20);
    for (const slot of slots) {
      const startFrame = computePhotoFrame(slot, 0, 1440, 900);
      const endFrame = computePhotoFrame(slot, 1, 1440, 900);
      expect(startFrame.opacity).toBe(0);
      expect(startFrame.visible).toBe(false);
      expect(endFrame.opacity).toBe(0);
      expect(endFrame.visible).toBe(false);
    }
  });

  it("supports seamless modular looping across the 0.0 / 1.0 wrap boundary", () => {
    const loopSlots = buildLoopSlots(20);
    expect(loopSlots).toHaveLength(20);

    for (const slot of loopSlots) {
      const a = computeLoopPhotoFrame(slot, 0.02, 1440, 900);
      const b = computeLoopPhotoFrame(slot, 1.02, 1440, 900);
      expect(a).toEqual(b);

      const midPhase = (slot.start + slot.duration * 0.5) % 1;
      const midFrame = computeLoopPhotoFrame(slot, midPhase, 1440, 900);
      expect(midFrame.visible).toBe(true);
      expect(midFrame.opacity).toBeGreaterThanOrEqual(0.99);
      const clearX = Math.abs(midFrame.x) >= 0.2 * 1440;
      const clearY = Math.abs(midFrame.y) >= 0.22 * 900;
      expect(clearX || clearY).toBe(true);
    }

    // Same-orientation waves never collide even across the circular wrap boundary
    for (let i = 0; i < loopSlots.length; i += 1) {
      const waveA = loopSlots[i];
      const waveB = loopSlots[(i + 8) % loopSlots.length];
      if (waveA.formation === waveB.formation && waveA.wave !== waveB.wave) {
        const gap = (((waveB.start - waveA.start) % 1) + 1) % 1;
        expect(gap).toBeGreaterThanOrEqual(waveA.duration - 0.005);
      }
    }
  });

  it("grows scale monotonically and expands radial distance outward", () => {
    const [slot] = buildTunnelSlots(20);
    const samples = [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95];
    let prevScale = -1;
    let prevDist = -1;

    for (const localT of samples) {
      const progress = slot.start + localT * (slot.end - slot.start);
      const frame = computePhotoFrame(slot, progress, 1440, 900);
      const dist = Math.hypot(frame.x, frame.y);
      expect(frame.scale).toBeGreaterThan(prevScale);
      expect(dist).toBeGreaterThan(prevDist);
      prevScale = frame.scale;
      prevDist = dist;
    }
  });

  it("handles edge counts and height bounds cleanly", () => {
    expect(buildTunnelSlots(0)).toEqual([]);
    expect(buildLoopSlots(0)).toEqual([]);
    const single = buildTunnelSlots(1);
    expect(single).toHaveLength(1);
    expect(single[0].start).toBe(0);
    expect(single[0].end).toBe(1);

    const many = buildTunnelSlots(35);
    expect(many).toHaveLength(35);
    expect(many[0].start).toBeCloseTo(0, 6);
    expect(many[34].end).toBeCloseTo(1, 6);

    expect(computeTunnelHeightDvh(0)).toBe(210);
    expect(computeTunnelHeightDvh(2)).toBe(540);
    expect(computeTunnelHeightDvh(20)).toBe(620);
    expect(computeTunnelHeightDvh(50)).toBe(760);

    expect(computeActivePhotoIndex(0, 0.5)).toBe(0);
    expect(computeActivePhotoIndex(1, 0.5)).toBe(1);
    expect(computeActivePhotoIndex(20, 0)).toBe(1);
    expect(computeActivePhotoIndex(20, 0.9999)).toBe(20);
  });
});
