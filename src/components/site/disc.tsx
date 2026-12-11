"use client";

const TICKS = Array.from({ length: 48 }, (_, i) => i);

export function CaiMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 154 84" className={className} aria-hidden="true">
      <path d="M 42 4 A 38 38 0 0 0 42 80 Z" fill="#347ec6" />
      <polygon points="85.5,4 50.5,80 120.5,80" fill="#c39d4b" />
      <rect x="131.5" y="4" width="16" height="15" fill="#c39d4b" />
      <rect x="131.5" y="27.5" width="16" height="52.5" fill="#c39d4b" />
    </svg>
  );
}

export function HeroDisc() {
  return (
    <div className="hero-disc">
      <svg className="hero-disc-svg" viewBox="0 0 400 400" role="img" aria-label="Centre for Artificial Intelligence, Lavasa">
        <defs>
          <linearGradient id="cai-bezel" x1="14%" y1="12%" x2="86%" y2="88%">
            <stop offset="0%" stopColor="#10183a" />
            <stop offset="46%" stopColor="#070d22" />
            <stop offset="100%" stopColor="#03060f" />
          </linearGradient>
          <linearGradient id="cai-channel" x1="14%" y1="12%" x2="86%" y2="88%">
            <stop offset="0%" stopColor="#1a3278" />
            <stop offset="48%" stopColor="#0c1844" />
            <stop offset="100%" stopColor="#060c22" />
          </linearGradient>
          <radialGradient id="cai-core" cx="32%" cy="26%" r="74%">
            <stop offset="0%" stopColor="#2a4eae" />
            <stop offset="42%" stopColor="#12265f" />
            <stop offset="78%" stopColor="#07122e" />
            <stop offset="100%" stopColor="#040814" />
          </radialGradient>
          <linearGradient id="cai-rim" x1="14%" y1="12%" x2="86%" y2="88%">
            <stop offset="0%" stopColor="#d5e4ff" stopOpacity="0.55" />
            <stop offset="38%" stopColor="#d9b45b" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.45" />
          </linearGradient>
          <path id="cai-ring" d="M200 200 m-132 0 a132 132 0 1 1 264 0 a132 132 0 1 1 -264 0" fill="none" />
        </defs>
        <circle cx="200" cy="200" r="198" fill="url(#cai-bezel)" />
        <circle cx="200" cy="200" r="164" fill="url(#cai-channel)" />
        <circle cx="200" cy="200" r="165.2" fill="none" stroke="#00040c" strokeWidth="2.4" />
        <circle cx="200" cy="200" r="163" fill="none" stroke="#d9b45b" strokeOpacity="0.8" strokeWidth="1.35" />
        <circle cx="200" cy="200" r="104" fill="url(#cai-core)" />
        <circle cx="200" cy="200" r="105.2" fill="none" stroke="#00040c" strokeWidth="2.2" />
        <circle cx="200" cy="200" r="102.8" fill="none" stroke="#d9b45b" strokeOpacity="0.72" strokeWidth="1.25" />
        <circle cx="200" cy="200" r="197" fill="none" stroke="url(#cai-rim)" strokeWidth="1.6" />
        <g>
          {TICKS.map((i) => (
            <rect
              key={i}
              x="197.2"
              y="8"
              width="5.6"
              height="16"
              rx="0.6"
              fill="#d9b45b"
              transform={`rotate(${i * 7.5} 200 200)`}
            />
          ))}
        </g>
        <g className="hero-ring-spin">
          <text>
            <textPath href="#cai-ring" startOffset="0%" textLength="808" lengthAdjust="spacing">
              CENTRE FOR AI · LAVASA · CENTRE FOR AI · LAVASA ·
            </textPath>
          </text>
        </g>
        <g>
          <path d="M169 162 A38 38 0 0 0 169 238 Z" fill="#347ec6" />
          <polygon points="210,162 176,238 244,238" fill="#c39d4b" />
          <rect x="253" y="162" width="16" height="16" fill="#c39d4b" />
          <rect x="253" y="186" width="16" height="52" fill="#c39d4b" />
        </g>
      </svg>
    </div>
  );
}
