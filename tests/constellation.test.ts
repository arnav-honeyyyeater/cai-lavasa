import { describe, expect, it } from "vitest";
import { constellationFromName, extractInitials } from "@/components/ui/constellation";

describe("Constellation monogram generator", () => {
  it("is deterministic for the same name", () => {
    const a = constellationFromName("Arnav Sharma");
    const b = constellationFromName("Arnav Sharma");
    expect(a).toEqual(b);
  });

  it("keeps all generated points inside the 400x500 viewBox bounds", () => {
    const names = [
      "Arnav Sharma",
      "Vedant Singh",
      "Salindra Sapam",
      "Soham Ghosh",
      "Avika",
      "Devarsh",
      "Shreyansh Patel",
      "",
      "José Álvarez",
    ];
    for (const name of names) {
      const spec = constellationFromName(name);
      expect(spec.points.length).toBeGreaterThanOrEqual(6);
      expect(spec.points.length).toBeLessThanOrEqual(8);
      for (const pt of spec.points) {
        expect(pt.x).toBeGreaterThanOrEqual(0);
        expect(pt.x).toBeLessThanOrEqual(400);
        expect(pt.y).toBeGreaterThanOrEqual(0);
        expect(pt.y).toBeLessThanOrEqual(500);
      }
    }
  });

  it("extracts initials cleanly across single, multi-word, and titled names", () => {
    expect(extractInitials("Dr. Vandana Yadav")).toBe("VY");
    expect(extractInitials("Avika")).toBe("AV");
    expect(extractInitials("Arnav Sharma")).toBe("AS");
    expect(extractInitials("")).toBe("AI");
  });
});
