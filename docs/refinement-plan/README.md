# CAI Lavasa UI/UX Refinement Plan (`docs/refinement-plan`)

## 1. Executive Summary

This directory contains the complete, evidence-backed pre-implementation audit, benchmark scrape analysis, and ordered refinement plan for the **Centre for Artificial Intelligence, CHRIST (Deemed to be University), Pune Lavasa** web application.

1. **Full Route & Viewport Audit (`01-route-viewport-audit.md`)**: Every route in `src/app/` (`/`, `/news`, `/newsletter`, `/newsletter/[slug]`, `/register`, `/team` + `?committee=T2I`, `/admin/login`, `/admin` across all 3 RBAC roles and all 7 tabs, plus `not-found.tsx` and interactive Lightbox/Team modals) was inspected statically and via live Playwright Chromium against a production standalone build at `1440x900`, `390x844`, and `prefers-reduced-motion: reduce`.
2. **Benchmark & Scrape Analysis (`02-benchmark-scrape-analysis.md`)**: All 9 project-referenced inspirations (`divulgacion.trioeclipses.es`, `thedigitalthird.com`, `cadillacf1team.com`, `nyphil.org/discover/gustavo`, `manulcosta.com`, `lusion.co`, `leonardo.ai` [403 recorded with exact in-code spec], `saursaga.com`, `stateofaidesign.com`) plus 4 net-new award-winning clean websites (`anthropic.com/research`, `cosmos.so`, `linear.app`, `stripe.com`) were scraped and analyzed across design tokens, HTML structure, CSS layout/typography, and JS/scroll mechanics.
3. **Step-by-Step Refinement Plan (`03-step-by-step-refinement-plan.md`)**: Maps all 18 `R3` floating/misplaced UI items and every `R2` content, flow, motion, and accessibility finding into 19 concrete steps across 5 ordered phases, preserving `src/app/globals.css` theme tokens, existing motion primitives, and `tests/design-tokens.test.ts` invariants (`R5`).

---

## 2. Branch & Isolation Status (`R1`)

- **Branch:** `docs/refinement-plan` (branched directly off `main` at `05bdb10`)
- **Application Code Status:** **Zero edits** to `src/`, `public/`, `tests/`, `data/`, or configuration files. Live Playwright auditing ran exclusively against an isolated scratch copy of `data/pglite` and `data/objects`.
- **Implementation Hold:** No code changes will be made until the user reviews and approves this refinement plan.

---

## 3. Document Index (`docs/refinement-plan/`)

| File | Purpose |
|---|---|
| `README.md` | Executive summary, isolation status, key removals/calibrations, and user review sign-off checklist |
| `01-route-viewport-audit.md` | Complete route/viewport/RBAC telemetry, `R2` diagnoses, and `R3-01`..`R3-18` floating element catalog |
| `02-benchmark-scrape-analysis.md` | Static + Playwright scrape findings for 9 project inspirations and 4 net-new benchmarks + adaptation matrix |
| `03-step-by-step-refinement-plan.md` | 5-phase, 19-step refinement blueprint with exact file/line targets, `R5` assertions, checks, and traceability matrix |

---

## 4. Summary of Weird Floating Text & Buttons to Remove / Re-Anchor (`R3`)

- **Hero Stage 1 Clutter (`HeroOrbGoals.tsx`)**: Remove the cycling `[ ORBIT_COORDS ]` `-bottom-8` floating timer, narrow wide `border-t` wing hairlines, remove the duplicate `"Join CAI Lavasa"` wing link and inline `mailto:` dock link, eliminate the duplicate mobile `"Join CAI Lavasa"` quick-link tile, add `overflow-hidden` on the mobile Hero wrapper to contain the `420x420` corona (`bodyOverflowX: true`), and integrate `h1` cleanly without colliding with the `h-16` header (`R3-02`, `R3-03`, `R3-04`, `R3-05`).
- **Preloader `sky` Bar (`EclipsePreloader.tsx`)**: Add dark gradient scrim backing for contrast over bright white clouds and `whitespace-nowrap shrink-0` so `"Skip intro"` never wraps onto two lines on `390x844` (`R3-01`).
- **Faculty Portrait Badge (`FacultySketchSection.tsx`)**: Remove the floating `"Move cursor to reveal"` pill stamped over the portrait corner and move a pointer-aware caption cleanly below the portrait frame (`R3-12`).
- **Redundant News CTA (`FallingNewsSection.tsx`)**: Remove the trailing mobile-only `"All dispatches"` button that duplicates `"View full archive"` at the top of the section (`R3-11`).
- **Duplicate Newsletter Archive & Self-Link (`/newsletter` + `NewsletterSection.tsx`)**: Stop rendering `<NewsletterSection />` with full issues and `"Browse all issues ->"` beneath the `/newsletter` archive grid (`R3-14`).
- **Over-Scaled Difference Cursor (`ObservatoryCursor.tsx` + `globals.css`)**: Disable on `/admin` and `/admin/login`, and soften hover expansion over modals and inputs so labels stay legible (`R3-08`).

---

## 5. Top Architectural & Motion Calibrations (`R2` & `R5`)

1. **Fix 3 `prefers-reduced-motion: reduce` Failures on `/`**: Eliminate React Hydration Error `#418` in `ScrollProgressRail.tsx`, render `HeroOrbGoals` Stage 2 + 5 pillars visibly when `reducedMotion` is true, and force the static 3-col grid in `FallingNewsSection.tsx` so the 6 news cards never stack at `(82, 5982)`.
2. **Synchronize Stage 2 Scrub & Header-Band Theme Detection**: Align `HeroOrbGoals` Stage 2 fade-in offsets (`0.38..0.68`) with `stage2Active` (`0.48`), clamp `01`/`05` edge popovers, and update `SiteHeader` to sample the actual `y = 0..64` header band (`rect.top <= 48 && rect.bottom > 48`) so theme switches match whichever section sits directly behind the bar without observer lag.
3. **Unblock `#news` Scroll & Fix Gallery Overflow**: Remove `pin: true` and fix negative `spawnY` top clipping in `FallingNewsSection.tsx`; fix `EventGallerySection` mobile pill bar overflow (`631 > 358px`), add `ResizeObserver`, and remove `centerParallaxY` vertical caption drift.
4. **Restore `/team?committee=T2I` & Tighten Vertical Pacing**: Support all 7 canonical committees in `CadillacTeamGrid` filter chips, remove jagged `md:mt-10/14` staggers, switch mobile `/team` to 2-col cards (cutting `8109px` height by more than half), add `Esc` + scroll lock to the team modal, and tighten `Section.tsx` padding (`py-16 sm:py-24`).
5. **Harden `/admin` Mobile & Add Error Boundaries**: Fix mobile sticky header vertical clipping (`h-16` -> `min-h-16`) and `SecurityPanel` horizontal table clipping (`overflow-x-auto`), fix `AttendancePanel` double-fetch `(0)` race, and add `src/app/error.tsx` and `src/app/global-error.tsx`.

---

## 6. User Review & Sign-Off Checklist (Before Phase 1 Code Edits)

- [ ] **R1 Confirmed:** Review `01-route-viewport-audit.md`, `02-benchmark-scrape-analysis.md`, and `03-step-by-step-refinement-plan.md` on branch `docs/refinement-plan`.
- [ ] **R3 Removals Approved:** Confirm all 18 floating text/button removals and re-anchorings (`R3-01`..`R3-18`).
- [ ] **R4 Adaptations Approved:** Confirm benchmark patterns adapted from `trioeclipses.es`, `thedigitalthird.com`, `cadillacf1team.com`, `manulcosta.com`, `saursaga.com`, `anthropic.com/research`, `cosmos.so`, `linear.app`, and `stripe.com`.
- [ ] **R5 Preservation Approved:** Confirm `globals.css` theme tokens remain untouched and existing motion primitives are refined rather than replaced.
- [ ] **Authorize Phase 1–5 Execution:** Give the go-ahead to begin implementing `STEP-1.1` through `STEP-5.4` (followed by `npm run lint`, `npm run typecheck`, `npm test`, and full Playwright verification).
