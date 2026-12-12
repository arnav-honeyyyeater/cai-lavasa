# CAI Lavasa Awwwards Overhaul, Medallion Refinement & Motion Walkthrough

This document records the completed redesign of the Centre for Artificial Intelligence (CHRIST University, Pune Lavasa) website, porting Awwwards SOTD choreography alongside bespoke Nano Banana visuals, reordered editorial narrative, and pervasive motion.

See also:
- [Project Memory](./MEMORY.md)
- [Handoff Runbook](./HANDOFF.md)
- [Product Truth](../PRODUCT.md)

---

## 1. Visual Assets & Refined CAI Medallion (Nano Banana)

- **Midday Sky & Total Corona Textures** (`public/visuals/`): Bespoke [blue-sky.webp](../public/visuals/blue-sky.webp) (26.9 KB azure zenith sky with cumulus clouds) and [eclipse-corona.webp](../public/visuals/eclipse-corona.webp) (18.7 KB pitch-black `#000000` astronomical corona streamers for seamless `mix-blend-screen` + radial CSS masking).
- **Refined Cosmic CAI Medallion** ([cai-eclipse-emblem.webp](../public/brand/cai-eclipse-emblem.webp)): Refined 3-piece CAI icon (faceted midnight sapphire `C` crescent + brushed champagne-gold `A` and `i`, zero text) centered on `#00001c` with feathered perimeter so it merges identically into both the WebGL Moon shader and DOM Hero Eclipse disc.

---

## 2. Seamless 4-Phase Intro -> Totality Hero -> Orbital Pillars Horizon

- **4-Phase Intro Handoff** ([intro-phase.ts](../src/lib/intro-phase.ts), [EclipsePreloader.tsx](../src/components/home/EclipsePreloader.tsx), [SiteHeader.tsx](../src/components/layout/SiteHeader.tsx)): Synchronizes `"sky" -> "ui" -> "handoff" -> "done"`. The circular CHRIST seal is eclipsed by the CAI medallion over daytime clouds; at Totality, the CircularText ring, 6 flanking photo-wipe wings, header, and bottom CTA bloom over the live WebGL corona before cross-dissolving seamlessly (`0px` jump) into the DOM centerpiece. Replays on every refresh and from Footer `"Replay eclipse intro"`.
- **Stage 1 -> Stage 2 Scrubbed Morph** ([HeroOrbGoals.tsx](../src/components/home/HeroOrbGoals.tsx)): Scrolling scrubs the flanking wings and orbital typography outward while gliding the exact same CAI Eclipse Disc down to the lower horizon (`y: 44vh, scale: 2.0`), revealing a `ScrambleText` decoded manifesto and 5 pulsing `+` orbital pillar hotspots (`01 Education` through `05 Partnerships`) with popovers.

### Sky Opening & Mid-Eclipse Totality
![Sky opening with glowing circular CHRIST University seal](./screenshots/intro-sky-opening.png)

![Mid-eclipse WebGL totality showing CHRIST crest eclipsed by Nano Banana CAI medallion](./screenshots/intro-medallion.png)

### Settled Totality Hero, Stage 2 Horizon & Mobile View
![Settled Totality Hero with CircularOrbitText, radial corona, and directional photo-wipe hover](./screenshots/hero-totality-v2.png)

![Stage 2 Lower Orbital Horizon with ScrambleText manifesto and open 03 Ethics popover](./screenshots/stage2-pillars.png)

![Mobile Hero at 390x844 with zero horizontal overflow](./screenshots/mobile-hero-v2.png)

---

## 3. Curved Daylight Horizon Dome & Upgraded Act II Chapters

- **Curved Daylight Dome** ([KineticManifesto.tsx](../src/components/home/KineticManifesto.tsx), [KineticText.tsx](../src/components/motion/KineticText.tsx)): Rises from Midnight Sky with scrubbed `borderTopRadius` flattening into architectural Daylight (`#f7f8fb`).
- **Logical Reordered Act II Sequence** ([HomeClient.tsx](../src/components/home/HomeClient.tsx)): `Committees -> Field Gallery -> News & Instagram -> Faculty Mentors -> People Builders -> Join & Newsletter -> Footer`.
- **Site-Wide Motion Primitives**: [ObservatoryCursor.tsx](../src/components/motion/ObservatoryCursor.tsx) (`mix-blend-mode: difference`), [ScrollProgressRail.tsx](../src/components/motion/ScrollProgressRail.tsx), [ScrollReveal.tsx](../src/components/motion/ScrollReveal.tsx), `.btn-eclipse` liquid sweeps ([Button.tsx](../src/components/ui/Button.tsx)), staggered bento reveals ([CommitteesSection.tsx](../src/components/home/CommitteesSection.tsx)), gallery parallax + animated Lightbox ([EventGallerySection.tsx](../src/components/home/EventGallerySection.tsx)), mentor cross-fades ([FacultySketchSection.tsx](../src/components/home/FacultySketchSection.tsx)), velocity-skewed horizontal roster strip ([TeamPreviewSection.tsx](../src/components/home/TeamPreviewSection.tsx)), and footer parallax + working `"Replay eclipse intro"` ([SiteFooter.tsx](../src/components/layout/SiteFooter.tsx)).

![Curved Daylight Horizon Dome crest with KineticText and 3 editorial columns](./screenshots/daylight-dome.png)

---

## 4. Verification Summary

| Check | Result | Scope |
|---|---|---|
| `npm run lint` | Passed (`0` errors) | Full codebase |
| `npm run typecheck` | Passed (`0` errors) | Strict `tsc --noEmit` |
| `npm test` | Passed (`24 / 24` tests, `7` suites) | `design-tokens`, `constellation`, `intro-phase`, `security`, `registration-mailer`, `rbac`, `instagram-sync` |
| `npm run build` | Passed (`24` routes) | Standalone production bundle + asset sync |
| Browser QA (`1440x900` & `390x844`) | Passed (`0` console errors, `0` broken visible `<img>`, `0` mobile overflow) | Intro opening -> Totality Hero -> Photo-wipe -> Stage 2 `03 Ethics` popover -> Daylight Dome -> Committees -> Gallery + Lightbox -> News Matter.js pile -> Faculty switch -> People strip -> Newsletter + Footer Eclipse Replay -> `/register` -> `/admin` (`root` / `adminpassword`) |
