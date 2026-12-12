# CAI Lavasa Project Memory (`c:\Code-projects\cei-lavasa`)

## Architectural Truth & Design System

1. **Dual-Polar Visual System (Midnight Sky vs. Daylight Campus)**:
   - **Act I (Midnight Sky `#00001c`)**: 4-phase seamless WebGL-to-DOM Eclipse Intro (`EclipsePreloader`) transitioning directly into a centered Totality Observatory Hero (`HeroOrbGoals` Stage 1) and ScrollTrigger-scrubbed Orbital Pillars Horizon (`HeroOrbGoals` Stage 2).
   - **Act I -> Act II Horizon Dome (`KineticManifesto`)**: Curved Planetary Daylight Dome (`borderTopLeftRadius` / `borderTopRightRadius` scrubbing flat into `#f7f8fb`) with `KineticText` lead statement and 3-column Lavasa observatory facts.
   - **Act II (Daylight `#f7f8fb` / `#ffffff`)**: Reordered narrative sequence: Seven Committees Asymmetric Bento (`CommitteesSection`), Field Notes Documentary Photography (`EventGallerySection`), News & `@cai.christlavasa` Instagram Physics (`FallingNewsSection`), Faculty Sketch-to-Colour Reveal (`FacultySketchSection`), People & Student Builders Horizontal Strip (`TeamPreviewSection`), and Membership & Newsletter Hub (`NewsletterSection`), closing on `SiteFooter` with watermark parallax and Eclipse Replay.
   - **Tokens & Rules**: `Schibsted Grotesk` + `IBM Plex Mono` via `next/font/google`, tokens in `src/app/globals.css`. Zero em-dashes in UI copy, zero raw hex color literals in public `.tsx` files (`tests/design-tokens.test.ts`), max `<= 3` eyebrows across homepage sections (`2` currently used), and zero `/admin` links in public UI (`tests/security.test.ts`).

2. **Scraped Awwwards Mechanics & Motion Architecture**:
   - **4-Phase Intro Handoff (`src/lib/intro-phase.ts`)**: `sky -> ui -> handoff -> done` external store (`useSyncExternalStore`) synchronizing header reveal (`SiteHeader syncWithIntro`), circular orbital ring (`CircularOrbitText`), directional photo-wipe wings (`HeroWingLink`), and pixel-locked DOM eclipse centerpiece (`220px` desktop / `180px` mobile, exact match with `getEclipseDiscRadius()`). Replays on every full reload and via footer `"Replay eclipse intro"` (`resetIntroPhase()` + `"cai-scroll-top"` event for Lenis reset).
   - **Nano Banana Brand Medallion & Bespoke Textures**:
     - `public/brand/cai-eclipse-emblem.webp` (`1024x1024` refined 3-piece sapphire-obsidian + champagne gold CAI mark on `#00001c`, zero text). Used identically in WebGL Moon shader and DOM Hero Eclipse disc so zero jump occurs across `"handoff"`.
     - `public/visuals/blue-sky.webp` (midday azure sky with perimeter cumulus clouds) and `public/visuals/eclipse-corona.webp` (pure black background + radial white-gold streamers paired with CSS `.eclipse-corona-mask` and `mix-blend-screen`).
   - **Pervasive Motivated Motion (`src/components/motion/*`)**:
     - `ObservatoryCursor`: Dual-layer `mix-blend-mode: difference` desktop cursor (`6px` dot + `38px` RAF-lerped ring), automatically disabled on touch and reduced motion.
     - `ScrambleText`: Observatory glyph decoder on Stage 2 manifesto.
     - `ScrollReveal`: `rise` and `clip-up` viewport entrances across Act II chapters.
     - `ScrollProgressRail`: Right-edge adaptive scroll progress bar (`motion/react` `useScroll` + `useSpring`).
     - `.btn-eclipse` & `.btn-sweep`: Liquid fill/sheen hover sweeps in `globals.css`.
     - Horizontal `TeamPreviewSection`: `useScroll({ container })` progress bar + velocity `skewX` tilt without trapping vertical scroll.

---

## Institutional Roster, Committees, Registration & Auto-Sync

- **Seven Committees**: `T2I`, `NPU`, `AGI`, `NLG`, `FIN`, `RAG`, `EVT`.
- **Verified Faculty**: `Dr. Vandana Yadav` (`E10578.jpg`) and `Dr. Alwin Joseph` (`E5478.jpg`).
- **Real Student Roster (12 Members, seeded `committee = 'Unassigned'`)**: `Arnav Sharma`, `Vedant Singh`, `Aditya Verma`, `Avika`, `Devarsh`, `Shreyansh Patel`, `Salindra Sapam`, `Soham Ghosh`, `Catherine Alan`, `Durgesh Singh`, `Madhav`, `Sambhrant Thapak`.
- **Member Registration (`/register`, `member_registrations`) & CHRIST Mailer (`src/lib/mailer.ts`)**: Generates `CAI-YYYY-XXXX` reference IDs, stores extensible `answers` JSONB, and dispatches confirmation/welcome/broadcast emails from `ai.lavasa@christuniversity.in` (`queued` cleanly while `SMTP_PASS` is unset).
- **Instagram Auto-Sync (`src/lib/instagram-sync.ts`)**: Deduplicates `@cai.christlavasa` posts by `instagram_shortcode`, with 3-tier fetch and manual/cron triggers.

---

## Verified Baseline (`2026-12-12`)

- **Lint & Types**: `npm run lint` (`0` errors) and `npm run typecheck` (`0` errors).
- **Automated Tests**: `npm test` passed `24 / 24` tests across 7 suites (`design-tokens`, `constellation`, `intro-phase`, `security`, `registration-mailer`, `rbac`, `instagram-sync`).
- **Build & Live QA**: `npm run build` compiled all 24 routes cleanly; standalone server verified at `1440x900` and `390x844` with `0` console errors, `0` broken visible images, and `0` horizontal overflow on `/` and `/register`.
