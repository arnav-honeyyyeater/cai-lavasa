import { describe, expect, it } from "vitest";
import { normalizeWheelDeltaY, rubberband } from "@/lib/rubberband";

describe("rubberband overscroll physics", () => {
  it("returns 0 when distance or dimension is zero", () => {
    expect(rubberband(0, 100)).toBe(0);
    expect(rubberband(50, 0)).toBe(0);
    expect(rubberband(-50, 0)).toBe(0);
    expect(rubberband(50, -10)).toBe(0);
  });

  it("preserves sign symmetrically for positive and negative pulls", () => {
    expect(rubberband(-80, 100)).toBeCloseTo(-rubberband(80, 100), 10);
    expect(rubberband(-250, 120)).toBeCloseTo(-rubberband(250, 120), 10);
  });

  it("increases monotonically and stays asymptotically bounded below dimension", () => {
    const d1 = rubberband(10, 100);
    const d2 = rubberband(50, 100);
    const d3 = rubberband(200, 100);
    const d4 = rubberband(1000, 100);

    expect(d1).toBeGreaterThan(0);
    expect(d1).toBeLessThan(d2);
    expect(d2).toBeLessThan(d3);
    expect(d3).toBeLessThan(d4);
    expect(Math.abs(d4)).toBeLessThan(100);
    expect(Math.abs(rubberband(-1000, 100))).toBeLessThan(100);
  });

  it("approximates linear slope equal to constant near zero", () => {
    expect(rubberband(1, 1000, 0.55)).toBeCloseTo(0.55, 2);
  });

  it("normalizes wheel deltaY across pixel, line, and page modes", () => {
    expect(normalizeWheelDeltaY(120, 0, 900)).toBe(120);
    expect(normalizeWheelDeltaY(3, 1, 900)).toBe(48);
    expect(normalizeWheelDeltaY(1, 2, 900)).toBe(900);
    expect(normalizeWheelDeltaY(-2, 1, 900)).toBe(-32);
  });
});
