export interface ConstellationPoint {
  x: number;
  y: number;
  r: number;
}

export interface ConstellationSpec {
  initials: string;
  points: ConstellationPoint[];
  edges: [number, number][];
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function extractInitials(fullName: string): string {
  const words = fullName
    .trim()
    .split(/[\s,]+/)
    .filter((w) => w.length > 0 && !/^(dr\.?|prof\.?)$/i.test(w));

  if (words.length === 0) return "AI";
  if (words.length === 1) {
    const chars = Array.from(words[0]);
    return chars.slice(0, 2).join("").toUpperCase();
  }
  const first = Array.from(words[0])[0] ?? "";
  const last = Array.from(words[words.length - 1])[0] ?? "";
  return `${first}${last}`.toUpperCase() || "AI";
}

/** Deterministic geometric star-constellation generator within 400x500 viewBox. */
export function constellationFromName(fullName: string): ConstellationSpec {
  const clean = fullName.trim() || "CAI Lavasa";
  const rand = mulberry32(hashString(clean.toLowerCase()));
  const count = 6 + Math.floor(rand() * 3); // 6..8 nodes

  const points: ConstellationPoint[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + rand() * 0.45;
    const rx = 56 + rand() * 88;
    const ry = 64 + rand() * 102;
    const x = Math.round(Math.min(344, Math.max(56, 200 + Math.cos(angle) * rx)));
    const y = Math.round(Math.min(352, Math.max(72, 212 + Math.sin(angle) * ry)));
    const r = Number((2.4 + rand() * 2.4).toFixed(1));
    points.push({ x, y, r });
  }

  const edges: [number, number][] = [];
  for (let i = 0; i < count - 1; i += 1) {
    edges.push([i, i + 1]);
  }
  if (count >= 5) {
    edges.push([0, Math.floor(count / 2)]);
  }

  return {
    initials: extractInitials(clean),
    points,
    edges,
  };
}
