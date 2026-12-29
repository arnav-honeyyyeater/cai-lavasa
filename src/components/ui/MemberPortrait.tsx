import Image from "next/image";
import { constellationFromName } from "./constellation";

interface MemberPortraitProps {
  fullName: string;
  roleTitle: string;
  src: string | null;
  sizes?: string;
  className?: string;
}

export function MemberPortrait({
  fullName,
  roleTitle,
  src,
  sizes = "(max-width: 768px) 80vw, 320px",
  className = "",
}: MemberPortraitProps) {
  if (src) {
    const isMediaApi = src.startsWith("/api/media/");
    return (
      <Image
        src={src}
        alt={`${fullName}, ${roleTitle}`}
        fill
        sizes={sizes}
        unoptimized={isMediaApi}
        className={`object-cover object-top ${className}`.trim()}
      />
    );
  }

  const spec = constellationFromName(fullName);
  const nameTokens = fullName
    .trim()
    .split(/[\s,]+/)
    .filter((w) => w.length > 0 && !/^(dr\.?|prof\.?)$/i.test(w));
  const disambiguator = nameTokens.length > 1 ? nameTokens[nameTokens.length - 1] : nameTokens[0] ?? "";

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-night-950 ${className}`.trim()}
    >
      <svg
        viewBox="0 0 400 500"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="cai-constellation-glow" cx="50%" cy="42%" r="52%">
            <stop offset="0%" stopColor="var(--color-cobalt-500)" stopOpacity="0.24" />
            <stop offset="65%" stopColor="var(--color-night-900)" stopOpacity="0.08" />
            <stop offset="100%" stopColor="var(--color-night-950)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="400" height="500" fill="url(#cai-constellation-glow)" />

        <circle
          cx="200"
          cy="212"
          r="124"
          fill="none"
          stroke="var(--color-gold-400)"
          strokeOpacity="0.16"
          strokeWidth="1"
          strokeDasharray="3 6"
        />
        <circle
          cx="200"
          cy="212"
          r="82"
          fill="none"
          stroke="var(--color-ink-light)"
          strokeOpacity="0.1"
          strokeWidth="1"
        />

        {spec.edges.map(([a, b], idx) => {
          const pa = spec.points[a];
          const pb = spec.points[b];
          if (!pa || !pb) return null;
          return (
            <line
              key={idx}
              x1={pa.x}
              y1={pa.y}
              x2={pb.x}
              y2={pb.y}
              stroke="var(--color-gold-400)"
              strokeOpacity="0.34"
              strokeWidth="1.2"
            />
          );
        })}

        {spec.points.map((pt, idx) => (
          <g key={idx}>
            <circle cx={pt.x} cy={pt.y} r={pt.r * 2.2} fill="var(--color-gold-400)" fillOpacity="0.12" />
            <circle cx={pt.x} cy={pt.y} r={pt.r} fill={idx === 0 ? "var(--color-corona)" : "var(--color-gold-400)"} />
          </g>
        ))}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-14">
        <span className="font-sans text-4xl font-bold tracking-[0.12em] text-ink-light/90 select-none">
          {spec.initials}
        </span>
        {disambiguator && (
          <span className="mt-1 font-mono text-[10px] tracking-[0.14em] text-ink-light-muted/85 uppercase select-none">
            {disambiguator}
          </span>
        )}
      </div>
    </div>
  );
}
