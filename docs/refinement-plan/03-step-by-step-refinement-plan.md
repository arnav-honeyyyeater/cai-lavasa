# Step-by-Step Refinement Plan (Milestone M3)

**Branch:** `docs/refinement-plan` (branched from `main` at `05bdb10`)  
**Status:** Plan-only deliverable awaiting user review and sign-off (zero edits to application code, styles, public assets, tests, `data/`, or config files).  
**Input Evidence:**
- Route & Viewport Audit: `docs/refinement-plan/01-route-viewport-audit.md` (desktop `1440x900`, mobile `390x844`, and `prefers-reduced-motion: reduce` across all 9 routes/states, `/admin` RBAC + all 7 tabs, and overlays)
- Benchmark & Scrape Analysis: `docs/refinement-plan/02-benchmark-scrape-analysis.md` (9 project inspirations + 4 net-new award-winning benchmarks)

---

## 0. Non-Negotiable Preservation Guardrails (R5)

Every implementation step in this plan obeys five hard invariants before any code edit begins:

1. **Theme Tokens Untouched (`src/app/globals.css`)**: Do not alter `@theme` color variables (`--color-night-*`, `--color-day-*`, `--color-ink-*`, `--color-gold-*`, `--color-cobalt-500`, `--color-corona`, `--color-ok-*`, `--color-err-*`), typography (`--font-sans`, `--font-display`, `--font-mono`), easings (`--ease-expo`, `--ease-quint`), keyframes, or utility classes (`.btn-eclipse`, `.btn-sweep`, `.ev-thumb`, `.eclipse-corona-motion`, `.eclipse-corona-mask`, `.moon-rim-disk`, `.animate-rotate-ring`, `.animate-node-blink`, `.info-ping`, `.stars-drift`, `.stars-twinkle`). The sole CSS refinement permitted in `globals.css` (in `STEP-2.4`) is calibrating `.esa-cursor` hover/input legibility without changing any theme token.
2. **Existing Motion Primitives Refined, Not Rebuilt**: Keep `src/lib/intro-phase.ts`, `EclipsePreloader.tsx`, `HeroOrbGoals.tsx`, `KineticManifesto.tsx`, `FallingNewsSection.tsx`, `FacultySketchSection.tsx`, `TeamPreviewSection.tsx`, `SiteFooter.tsx`, and `src/components/motion/*` (`KineticText`, `ObservatoryCursor`, `ScrambleText`, `ScrollProgressRail`, `ScrollReveal`, `SmoothScrollProvider`).
3. **Zero Raw Hex Literals in Public `.tsx` (`tests/design-tokens.test.ts`)**: All public components and pages (`src/app/error.tsx`, `src/app/global-error.tsx`, `src/components/{home,layout,team,ui,news,register}/*`, and public routes) must use Tailwind theme tokens (`bg-night-950`, `text-ink-light`, `text-gold-400`, etc.) rather than hex codes.
4. **Homepage Eyebrow Restraint (`<= 3` sections in `tests/design-tokens.test.ts`)**: Currently 3 homepage files match `/font-mono[^\n]*uppercase[^\n]*>/` (`HeroOrbGoals.tsx`, `CommitteesSection.tsx`, `NewsletterSection.tsx`). Do not add `font-mono ... uppercase` elements to `KineticManifesto.tsx`, `EventGallerySection.tsx`, `FallingNewsSection.tsx`, `FacultySketchSection.tsx`, or `TeamPreviewSection.tsx`.
5. **Zero Em-Dashes & Zero Leaked Admin/Dev Strings**: Keep zero em-dashes (`U+2014`), zero `/admin` links, and zero banned demo strings in all public files and proposed copy.

---

## Phase 1: Reduced-Motion, Hydration Safety & Structural Error Boundaries

*Goal: Eliminate the React Hydration Error #418, restore full content visibility under `prefers-reduced-motion: reduce`, and provide observatory-styled App Router error boundaries before touching layout or motion pacing.*

### STEP-1.1: Fix React Hydration Error #418 & Sky-Phase Visibility in `ScrollProgressRail.tsx`
- **Addresses Audit Findings:** `R3-07`, `R2-RM-01`
- **Target File(s):** `src/components/motion/ScrollProgressRail.tsx:10-58`
- **Exact Change Specification:**
  1. Remove the early `if (reduced) return null;` conditional render (`line 41`) during initial SSR/hydration because `useReducedMotion()` returns `null` on the server and `true` on the client when `prefers-reduced-motion: reduce` is active, causing React Hydration Error `#418`.
  2. Track mount state with a `mounted` boolean (`useEffect`) or hide via CSS `@media (prefers-reduced-motion: reduce)` (`motion-reduce:hidden`) so SSR and initial client hydration produce identical DOM markup.
  3. Import `useIntroPhase` from `@/lib/intro-phase` and hide the rail visually (`opacity-0` / `pointer-events-none`) while `phase === "sky"` on `/`, revealing it smoothly once `phase !== "sky"` (and keep it visible immediately on subpages where `introPhase` starts as `"done"` or has no preloader).
  4. Adjust right-edge inset from `right-3` (`12px`) to `right-4` (`16px`) for cleaner breathing room.
- **Benchmark Adaptation Link:** `lusion.co` (`20vh` right-edge progress rail inset cleanly from the edge, never intruding on full-bleed intro totality) and `saursaga.com` (right-edge `8px` progress rail).
- **R5 Preservation Assertion:** Keeps `useScroll` + `useSpring` `night`/`day` adaptive rail and `bg-ink-dark/15` / `bg-night-950` / `bg-gold-400` tokens unchanged; zero raw hex or uppercase mono added.
- **Post-Approval Acceptance Check:** Playwright on `/` at `1440x900` with `prefers-reduced-motion: reduce` reports `0` React hydration errors (`page_errors === []`); during `phase === "sky"`, `.fixed.right-4` rail is hidden until UI reveal.

### STEP-1.2: Fix Reduced-Motion Stage 2 Invisibility in `HeroOrbGoals.tsx`
- **Addresses Audit Findings:** `R3-06` (reduced-motion part), `R2-RM-02`
- **Target File(s):** `src/components/home/HeroOrbGoals.tsx:162-172, 200-284, 300-600`
- **Exact Change Specification:**
  1. In `HeroOrbGoals.tsx:203`, when `reducedMotion` is true on desktop (`>= 768px`), do not simply `return;` leaving `stage2TopRef` (`opacity-0`) and `horizonArcRef` (`opacity-0`) permanently invisible and `stage2Active` permanently `false`.
  2. Instead, add a clean reduced-motion presentation path inside the existing sticky/stacked container: render Stage 1 (`CircularOrbitText`, moon disc, wing links, primary CTA) **followed directly in normal flow** (or as two non-pinned `bg-night-950` blocks inside `#goals` when `reducedMotion === true`) by Stage 2 (`stage2TopRef` at `opacity-100` and `horizonArcRef` at `opacity-100` with `stage2Active = true` / interactive `+` hotspot buttons clickable immediately without requiring ScrollTrigger scrub).
  3. Ensure `uiRevealed` and `discReady` resolve immediately when `reducedMotion` is true (already partially handled by `intro-phase.ts`, verify `HeroOrbGoals` initial/animate states do not hold `opacity: 0` on mount).
- **Benchmark Adaptation Link:** `manulcosta.com` (explicit reduced-motion / `"Pause motion"` accessibility parity keeping all interactive content readable without scroll-scrubbing).
- **R5 Preservation Assertion:** Preserves WebGL-to-DOM disc, `CircularOrbitText`, `ScrambleText`, and 5 `+` hotspots; does not alter `globals.css` or recreate animations.
- **Post-Approval Acceptance Check:** Playwright on `/` at `1440x900` with `prefers-reduced-motion: reduce` confirms `stage2TopRef` heading (`"Transforming university education through responsible AI."`) and all 5 pillar buttons (`01`..`05`) have `opacity: 1` and open their popovers on click.

### STEP-1.3: Fix Reduced-Motion Card Pileup in `FallingNewsSection.tsx`
- **Addresses Audit Findings:** `R3-11` (reduced-motion part), `R2-RM-03`
- **Target File(s):** `src/components/home/FallingNewsSection.tsx:57-70, 254-279`
- **Exact Change Specification:**
  1. In `FallingNewsSection.tsx:66-70`, when `window.matchMedia("(prefers-reduced-motion: reduce)").matches` is true, call `setStaticGrid(true)` inside `useEffect` (or initialize/sync a `prefersReduced` state using `useReducedMotion()` safely post-mount) instead of returning early while leaving the `absolute top-0 left-0` Matter.js DOM stage active.
  2. When `staticGrid` or reduced-motion is active, render the existing 3-column grid (`grid grid-cols-3 gap-5`, `line 256`) so all 6 news cards sit in clean reading order instead of stacking at `(93, 5982)`.
  3. Hide the `"Interactive pile view"` toggle button when `prefers-reduced-motion: reduce` is active so users are not invited into a disabled physics simulation.
- **Benchmark Adaptation Link:** `manulcosta.com` (clean fallback from Matter.js physics container to crisp static typographic grid).
- **R5 Preservation Assertion:** Preserves Matter.js physics pile on standard desktop while ensuring reduced-motion renders the existing 3-column grid with zero hex literals or new motion libraries.
- **Post-Approval Acceptance Check:** Playwright on `/` at `1440x900` with `prefers-reduced-motion: reduce` confirms all 6 `#news` cards have distinct bounding boxes in a 3x2 grid (zero overlapping `(x, y)` coordinates).

### STEP-1.4: Add Observatory App Router Error Boundaries (`error.tsx` & `global-error.tsx`)
- **Addresses Audit Findings:** `R3-18`, `R2-ERR-01`
- **Target File(s):** New files `src/app/error.tsx` and `src/app/global-error.tsx` (matching `src/app/not-found.tsx`)
- **Exact Change Specification:**
  1. Create `src/app/error.tsx` (`"use client"`) matching `src/app/not-found.tsx` observatory surface (`bg-night-950 text-ink-light`), `SiteHeader defaultTheme="night"`, `SiteFooter`, clear error recovery message (`"Something interrupted the observatory feed."`), `"Try again"` button (`reset()`), and `"Return home"` `Button`.
  2. Create `src/app/global-error.tsx` (`"use client"`) wrapping `<html>` and `<body>` with `bg-night-950 font-sans text-ink-light antialiased` and recovery controls (`reset()` + link to `/`), using only `globals.css` theme tokens (`bg-night-950`, `text-ink-light`, `text-gold-400`, `border-ink-light/20`) so `tests/design-tokens.test.ts` invariants hold even if checked globally.
- **Benchmark Adaptation Link:** `linear.app` (calm, high-contrast `#08090a` / `night-950` error/status framing with hairline border and single clear action).
- **R5 Preservation Assertion:** Reuses `SiteHeader`, `SiteFooter`, `Button`, and `night-950` / `gold-400` / `ink-light` tokens; zero raw hex values or em-dashes.
- **Post-Approval Acceptance Check:** `npm run typecheck` and `npm test` pass; simulating a thrown error in a dev route renders the styled observatory boundary with working `Try again` and `Return home` actions.

---

## Phase 2: Weird Floating Text & Button Removals / Re-Anchoring (R3)

*Goal: Eliminate every misplaced, contrast-broken, overlapping, or redundant floating text element, badge, and button across `/` and overlays.*

### STEP-2.1: Harden `EclipsePreloader.tsx` `sky` Phase Contrast & Mobile `Skip intro` Wrapping
- **Addresses Audit Findings:** `R3-01`, `R2-HOME-01`
- **Target File(s):** `src/components/home/EclipsePreloader.tsx:584-597`
- **Exact Change Specification:**
  1. Replace the unbacked `bottom-6` bar (`line 585`) over bright white clouds in `blue-sky.webp` with a subtle bottom gradient scrim (`inset-x-0 bottom-0 pb-6 pt-12 bg-gradient-to-t from-night-950/75 via-night-950/35 to-transparent`) so `CHRIST University · Centre for AI Lavasa` meets WCAG AA contrast across both `1440x900` and `390x844`.
  2. Upgrade the left label from `text-ink-light-muted` to `text-ink-light/90` and shorten/adapt cleanly on `< 400px` viewports (`CHRIST University` on mobile or `truncate` with `gap-3`) so it fits cleanly on a single line next to the button.
  3. Add `whitespace-nowrap shrink-0` to the `"Skip intro"` button (`line 592`) so on `390x844` it renders as a crisp single-line pill (`SKIP INTRO`) instead of wrapping into two lines (`97x50px`).
- **Benchmark Adaptation Link:** `divulgacion.trioeclipses.es` (clean, uncrowded sky canvas with high-contrast compact chrome toggle).
- **R5 Preservation Assertion:** Preserves the WebGL solar eclipse shader, 4-phase `intro-phase.ts` timing, and `bg-night-950` / `text-ink-light` / `border-gold-400` tokens.
- **Post-Approval Acceptance Check:** Playwright during `phase === "sky"` at `1440x900` and `390x844` confirms `"Skip intro"` height is `<= 38px` (single line) and bottom label has dark scrim backing with `>= 4.5:1` contrast.

### STEP-2.2: De-Clutter Stage 1 Floating Hero Text, `[ ORBIT_COORDS ]`, Wing Hairlines & Duplicate CTA
- **Addresses Audit Findings:** `R3-02`, `R3-03`, `R3-04`, `R3-05`, `R2-HOME-02`, `R2-FLOW-01`, `R2-FLOW-02`
- **Target File(s):** `src/components/home/HeroOrbGoals.tsx:44-113, 164, 174-182, 325-475, 602-676`
- **Exact Change Specification:**
  1. **Remove floating `top-20` `p` + `h1` collision (`R3-02`, `lines 326-338`)**: In `trioeclipses.es`, the Stage 1 sky holds the centered eclipse + `CircularOrbitText` (`CENTRE FOR ARTIFICIAL INTELLIGENCE · CHRIST LAVASA`) without an `18px` floating `h1` drifting under the fixed `h-16` header. Either:
     - Anchor the institutional lockup (`h1` at `text-xl sm:text-2xl font-semibold tracking-tight` or `sr-only` semantic `h1` paired with a crisp Stage 1 sub-ring title inside a structured flex column), **or** keep Stage 1 vertically composed as a 3-band `flex flex-col justify-between h-full pt-20 pb-8` container so the title, `430px` orbit ring, and bottom dock never rely on fragile `top-20` / `bottom-8` absolute overlaps on `900px` or `768px` laptop screens. Recommended clean fix: convert Stage 1 desktop inside `h-[100dvh]` into an intentional centered composition where `h1` (`text-xl sm:text-2xl font-semibold tracking-tight`) sits cleanly anchored inside the upper flex slot (`pt-20`) with a balanced visual scale, or integrates into the bottom lockup if `CircularOrbitText` carries the primary display arc, eliminating the `18px` scale inversion vs `h2` (`36px`). Wait: let's preserve visible `<h1>` clarity AND match `trioeclipses.es` breathing room: keep `<h1>` at `text-2xl lg:text-[1.75rem] font-bold tracking-tight` cleanly integrated with a compact `CHRIST (Deemed to be University), Pune Lavasa` subtitle inside the upper safe area (`pt-20`), while reducing the corona container visual clutter or scaling the orbit ring gently (`h-[380px] w-[380px] lg:h-[420px] lg:w-[420px]`) so vertical clearance between `h1`, ring, and `bottomDockRef` is `>= 28px` even at `1280x768`.
  2. **Remove cycling `[ ORBIT_COORDS ]` floating timer (`R3-03`, `lines 61, 164, 174-182, 390-392, 642-644`)**: Remove the `setInterval` 3-string rotation (`ORBIT_COORDS`) and its `-bottom-8` absolute overhang below `430px` ring; replace with a single static, anchored observatory tag (`CHRIST LAVASA · BLOCK 4`) placed cleanly inside the bottom dock header (desktop) and above the CTA (mobile), eliminating mid-air floating drift and unpredictable text swaps.
  3. **Tighten Stage 1 Flanking Wing Hairlines & Remove Duplicate `"Join CAI Lavasa"` Wing (`R3-04`, `lines 44-59, 72-113, 397-439`)**:
     - Change `HeroWingLink` container width from fixed `w-[215px] lg:w-[240px]` to `w-[180px] lg:w-[210px]` with tighter `border-ink-light/14` hairlines aligned with the label text, preventing long floating horizontal bars extending far past short labels.
     - Replace the duplicate `"Join CAI Lavasa"` (`href="/register"`) item in `RIGHT_WINGS[2]` (`lines 53-58`) with `"Dispatches & Issues"` (`href="/newsletter"`, `image: "/news/ig-launch-vision.webp"`), eliminating the triple `"Join CAI Lavasa"` duplication in Stage 1 desktop (Header + Right Wing + Bottom Dock).
  4. **De-duplicate Bottom Dock & Mobile Quick Links (`R3-05`, `lines 442-475, 646-675`)**:
     - In desktop `bottomDockRef` (`lines 442-475`), remove the inline `mailto:ai.lavasa@christuniversity.in` anchor (`lines 458-464`) from the Stage 1 dock (keeping `Join CAI Lavasa` primary `Button` + `"Scroll to explore"` cue cleanly centered; `mailto:` remains in `/register` and `SiteFooter`).
     - On mobile (`lines 660-675`), remove `"Join CAI Lavasa"` from the quick-link grid (now 5 distinct section links + `"Dispatches"` = 6 non-duplicate links, or 5 clean horizontal hairline-separated links matching `trioeclipses.es` borderless mobile links instead of heavy `bg-night-900/60 border` boxes), ensuring `"Join CAI Lavasa"` appears only once above the fold on `390x844`.
- **Benchmark Adaptation Link:** `divulgacion.trioeclipses.es` (clean 3+3 hairline wings, zero floating `-bottom-8` timer clutter, borderless mobile link grid) and `linear.app` (clean single-CTA hero discipline).
- **R5 Preservation Assertion:** Keeps `CircularOrbitText`, photo-wipe `HeroWingLink` clip-path hover (`duration-[900ms]`), `Button` `.btn-eclipse`, and `EASE_OUT` reveal; preserves `HeroOrbGoals.tsx` `font-mono ... uppercase` count at `1` (`Scroll to explore`, keeping total homepage eyebrow count `<= 3`).
- **Post-Approval Acceptance Check:** Playwright on `/` at `1440x900`, `1280x768`, and `390x844` confirms: zero vertical overlap between `h1`, orbit ring, and `bottomDockRef`; `"Join CAI Lavasa"` appears once in Stage 1 desktop and once in mobile above-the-fold hero; zero cycling `[ ORBIT_COORDS ]` interval mutations.

### STEP-2.3: Remove Floating `"Move cursor to reveal"` Portrait Badge in `FacultySketchSection.tsx`
- **Addresses Audit Findings:** `R3-12`, `R2-HOME-08`, `R2-A11Y-01`
- **Target File(s):** `src/components/home/FacultySketchSection.tsx:150-230`
- **Exact Change Specification:**
  1. Remove the `<span className="pointer-events-none absolute bottom-3 left-3 ...">` overlay (`lines 216-218`) stamped inside the portrait `<div ref={stackRef}>` so the graphite sketch and colour portrait render edge-to-edge without floating text covering the artwork.
  2. Move the interactive status/instruction into a clean caption bar **below** the portrait frame (`mt-2.5 flex items-center justify-between font-mono text-xs text-ink-dark-muted`):
     - On desktop (`hidden md:inline`): `"Move cursor over portrait · Click to lock colour"` / `"Colour locked · Click to sketch"`.
     - On touch/mobile (`md:hidden`): `"Tap portrait to reveal colour"` / `"Colour portrait locked · Tap for sketch"`.
  3. Keep tap-to-toggle `setLockedColor((v) => !v)` working cleanly on mobile touchscreens (`390x844`) where pointer hover is absent.
- **Benchmark Adaptation Link:** `saursaga.com` (Image 2 Author Sketch section pairs an un-badged monochrome graphite portrait cleanly with generous margin and no overlaid pill badge) and `cosmos.so` (zero text overlays stamped over photography).
- **R5 Preservation Assertion:** Preserves the RAF organic SVG `<clipPath id="cai-faculty-aperture">` brush reveal, brushed gold halo (`--color-gold-500`), and `AnimatePresence` mentor switcher; zero raw hex or `font-mono uppercase` added.
- **Post-Approval Acceptance Check:** Playwright at `390x844` (`hasTouch: true`) and `1440x900` verifies zero floating badge inside the portrait bounding box, mobile caption reads `"Tap portrait to reveal colour"`, and tapping toggles `lockedColor` cleanly.

### STEP-2.4: Calibrate `ObservatoryCursor.tsx` Z-Index, Form/Admin Exclusion & Hover Scale
- **Addresses Audit Findings:** `R3-08`, `R2-ADMIN-01`
- **Target File(s):** `src/components/motion/ObservatoryCursor.tsx:10-70`, `src/app/globals.css:331-392`
- **Exact Change Specification:**
  1. In `ObservatoryCursor.tsx`, use `usePathname()` from `next/navigation` and return `null` (and skip event listeners) when `pathname.startsWith("/admin")` so administrative forms, tables, and tabs on `/admin` and `/admin/login` use a crisp native cursor without a `70px` inverted disc covering controls.
  2. In `onOver` (`lines 50-54`), exclude form inputs/textareas/selects and modal dialog controls (`el?.closest("input, textarea, select, [role='dialog'] button")`) or set `wrap.dataset.hover = "false"` over `[role="dialog"]` and form fields so the cursor remains a precise `6px` dot + `38px` hollow ring rather than expanding into a solid white disc over Lightbox buttons or registration inputs.
  3. In `src/app/globals.css:378-382` (the only non-token style polish permitted in `globals.css`, with zero `@theme` token changes), refine `.esa-cursor[data-hover="true"] .esa-cursor__ring > span` from opaque `background: #ffffff; transform: scale(1.85);` to a translucent hollow ring (`background: rgba(255, 255, 255, 0.14); border-color: #ffffff; transform: scale(1.45);`) while keeping the center dot subtle (`opacity: 0.35`), so hovered card titles and button labels stay 100% readable.
- **Benchmark Adaptation Link:** `divulgacion.trioeclipses.es` (subtle `.esa-cursor` observatory precision) and `linear.app` (native pointer precision inside form/dashboard interfaces).
- **R5 Preservation Assertion:** Keeps `mix-blend-mode: difference` dual-layer RAF-lerped `.esa-cursor` architecture intact; zero `@theme` color/font/easing tokens modified in `globals.css`.
- **Post-Approval Acceptance Check:** Playwright on `/admin`, `/admin/login`, `/register`, and `/` Lightbox confirms `.esa-cursor` is not mounted on `/admin*` routes and hovered button/card text (`CAI | FIN`, Lightbox close button) remains legible at `1440x900`.

### STEP-2.5: Remove Duplicate `"All dispatches"` Mobile Button & Unify Archive CTA in `FallingNewsSection.tsx`
- **Addresses Audit Findings:** `R3-11` (CTA duplication), `R2-FLOW-02`
- **Target File(s):** `src/components/home/FallingNewsSection.tsx:212-243, 291-296`
- **Exact Change Specification:**
  1. Remove the redundant mobile-only bottom block `<div className="mt-10 flex justify-end lg:hidden">` (`lines 291-296`, `"All dispatches"`) because `"View full archive"` (`line 225`) already sits in the top toolbar across all viewports.
  2. Keep the single top toolbar (`lines 213-242`) consistent on both desktop and mobile (`Follow @cai.christlavasa` + `View full archive` + desktop-only `Switch to static grid` toggle).
- **Benchmark Adaptation Link:** `anthropic.com/research` and `manulcosta.com` (single canonical archive/action link per section header without trailing mobile-only duplicates).
- **R5 Preservation Assertion:** Preserves `Button`, `Section`, and existing `FallingNewsSection` typography/tokens.
- **Post-Approval Acceptance Check:** Playwright on `/` at `390x844` confirms `#news` has exactly one archive link (`"View full archive"`) and zero `"All dispatches"` duplicate button at section bottom.

---

## Phase 3: Hero Stage 2, Header Theme Sync & Motion Calibration

*Goal: Fix scroll-scrub timing collisions in Hero Stage 2, eliminate the footer header contrast mismatch, tighten the Act I -> Act II transition pacing, and remove blocking `pin: true` scroll hijacking in `#news`.*

### STEP-3.1: Synchronize `HeroOrbGoals.tsx` Stage 2 Timeline, Edge Popover Clamping & Header Clearance
- **Addresses Audit Findings:** `R3-06`, `R2-HOME-03`
- **Target File(s):** `src/components/home/HeroOrbGoals.tsx:63-70, 200-284, 477-599`
- **Exact Change Specification:**
  1. **Align `stage2Active` & animation completion (`lines 215-277`)**: Currently `stage2Active` flips at `progress > 0.45` while `stage2TopRef` (`0.52`) and `horizonArcRef` (`0.56`) finish near `1.0`, leaving hotspots dim at mid-scroll. Adjust the timeline offsets so Stage 1 exits during `0.05..0.38`, `discWrapRef` glides down during `0.10..0.52`, and `stage2TopRef` (`0.38..0.64`) + `horizonArcRef` (`0.42..0.68`) reach full `opacity: 1` and settled `y: 0` well before the section unpins (`progress 0.68..1.0` gives a stable resting dwell window!). Sync `stage2Active` threshold to `self.progress > 0.48`.
  2. **Fix `stage2TopRef` header collision (`line 480`)**: Change `top-20` (`80px`) to `top-24` (`96px`, giving `32px` clearance below the `64px` `SiteHeader`) so scrolling into Stage 2 never clips the `ScrambleText` headline against the header.
  3. **Prevent `01` / `05` Popover Margin Clipping & Stage 2 Collision (`lines 528-595`)**:
     - Reduce popover bottom gap from `mb-9` to `mb-5` and clamp horizontal alignment per hotspot index (`idx === 0`: `left-0 translate-x-0 origin-bottom-left`, `idx === 4`: `right-0 translate-x-0 origin-bottom-right`, `idx === 1..3`: centered) so `01 Education` and `05 Partnerships` popovers never clip off-screen at `1024px–1280px` and `03 Ethics` sits cleanly below `stage2TopRef`.
- **Benchmark Adaptation Link:** `divulgacion.trioeclipses.es` (clean orbital arc dwell zone without headline/popover overlap) and `nyphil.org/discover/gustavo` (generous sticky chapter dwell before exit).
- **R5 Preservation Assertion:** Keeps GSAP `ScrollTrigger` scrub, `ScrambleText`, dashed `800x800` SVG ring, `info-ping`, and `animate-node-blink` intact.
- **Post-Approval Acceptance Check:** Playwright scroll capture on `/` at `1440x900` and `1024x768` at `65%`–`85%` of `#goals` confirms `stage2TopRef` (`y >= 96px`) has `>= 32px` gap below `SiteHeader`, `horizonArcRef` is at `opacity: 1`, and clicking `01` and `05` opens popovers fully inside `[16px, viewportWidth - 16px]`.

### STEP-3.2: Fix `SiteHeader.tsx` Footer Dark-Theme Reset, Scroll-Aware `atTop` & Active Route State
- **Addresses Audit Findings:** `R3-09`, `R2-HOME-09`
- **Target File(s):** `src/components/layout/SiteHeader.tsx:15-73, 128-141, 198-216`
- **Exact Change Specification:**
  1. **Fix footer `day` theme mismatch (`lines 27-73`)**: `SiteHeader` uses `rootMargin: "-10% 0px -75% 0px"` (`y = 90..225px`), so at full scroll bottom (`scrollY + innerHeight >= scrollHeight - footerHeight`) on `1440x900`, the `550px`-tall `SiteFooter` (`y=350..900`) never reaches the top `90..225px` band and `SiteHeader` stays light `day` over the dark footer! Add a RAF-throttled `scroll` listener that compares `section.getBoundingClientRect()` (`rect.top <= 48 && rect.bottom > 48`) **and** switches `theme` to `"night"` when `window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 240`. Sampling `rect` positions on `scroll` is deterministic, handles `HeroOrbGoals` `210dvh` cleanly, and keeps `atTop = transparentOnTop && window.scrollY < 40` reliable (eliminating the `threshold: [0.65]` `IntersectionObserver` delay on `210dvh` `#goals`).
  2. **Add active route indicator (`lines 128-141, 198-216`)**: Read `usePathname()` and mark the active route link (`/team`, `/news`, `/newsletter`, `/register`) with `aria-current="page"` and an active underline/gold accent (`text-gold-400` on night, `text-cobalt-500 underline underline-offset-4` on day).
- **Benchmark Adaptation Link:** `linear.app` (`backdrop-filter: blur(20px)` + crisp `1px` bottom hairline once scrolled past top `40px`) and `anthropic.com/research` (clear active nav clarity without extra chrome).
- **R5 Preservation Assertion:** Keeps `h-16` header height, `data-tone` `.btn-eclipse` CTA, `syncWithIntro` sky-phase hide, and `night`/`day` tokens (`bg-day-50/95`, `bg-night-950/92`, `text-ink-dark`, `text-ink-light`).
- **Post-Approval Acceptance Check:** Playwright on `/` scrolled to `100%` bottom at `1440x900` verifies `header` switches to `night` (`bg-night-950/92 text-ink-light`); scrolling to `y = 200px` inside Stage 1 activates backdrop blur; `/team` and `/news` highlight their active nav link with `aria-current="page"`.

### STEP-3.3: Calibrate `KineticManifesto.tsx` & `Section.tsx` Vertical Pacing, Rule Grid & `KineticText` Timing
- **Addresses Audit Findings:** `R2-HOME-04`, `R2-FLOW-04`
- **Target File(s):** `src/components/home/KineticManifesto.tsx:62-94`, `src/components/ui/Section.tsx:29-35`, `src/components/motion/KineticText.tsx:40-58, 72-88`
- **Exact Change Specification:**
  1. **Tighten inter-section vertical pacing (`R2-FLOW-04`)**: `Section.tsx:33` applies `py-24 sm:py-32` (`96px–128px` top and bottom), which stacks with `KineticManifesto.tsx:67` (`pb-20 sm:pb-24`) and neighboring `Section`s to produce `192px–256px` dead whitespace bands (`10,004px` desktop / `16,837px` mobile). Refine `Section.tsx:33` default vertical rhythm to `py-16 sm:py-24` (`64px–96px`, saving ~`384px` desktop / ~`600px` mobile without cramping) and tighten `KineticManifesto.tsx:67` to `pt-20 pb-16 sm:pt-24 sm:pb-20`.
  2. **Add `stateofaidesign`-style per-column top hairlines (`KineticManifesto.tsx:82-90`)**: Replace the single outer `border-t` above the 3-column grid with individual `border-t border-ink-dark/14 pt-6` per column (`MANIFESTO_FACTS.map`), giving clean asymmetric separation on both desktop (`3-col`) and mobile (`1-col` stacked).
  3. **Refine `KineticText.tsx` word baseline spacing (`lines 47-51, 72-88`)**: Keep the NY Phil upward clip reveal (`yPercent: 105 -> 0`, `expo.out`), remove `pb-[0.1em]` baseline drift on single-line/multi-line spans (use `leading-[1.12]` and `-my-[0.04em] py-[0.04em]` so descenders aren't clipped without expanding line boxes unevenly around `italicWords`), and verify trigger `start: "top 92%"` fires cleanly.
- **Benchmark Adaptation Link:** `stateofaidesign.com` (`1px` horizontal hairline rules above every chapter/column item) and `stripe.com` (disciplined section padding rhythm across long multi-band pages).
- **R5 Preservation Assertion:** Keeps GSAP `ScrollTrigger` curved dome (`48% 120px -> 0px 0px`), NY Phil `KineticText` upward clip reveal, and `bg-day-50` / `bg-day-100` / `text-gold-700` tokens. Zero `font-mono uppercase` added to `KineticManifesto.tsx`.
- **Post-Approval Acceptance Check:** Playwright on `/` measures zero `> 192px` empty gaps between consecutive Act II headings/sections and clean baseline alignment on `"hands-on"` inside `KineticManifesto`.

### STEP-3.4: Refine `FallingNewsSection.tsx` ScrollTrigger Morph (Remove Blocking `pin: true` & Fix `spawnY` Clipping)
- **Addresses Audit Findings:** `R3-11` (Matter.js pile clipping & `pin: true` stall), `R2-HOME-07`
- **Target File(s):** `src/components/home/FallingNewsSection.tsx:72-194, 262-278`
- **Exact Change Specification:**
  1. **Remove scroll-blocking `pin: true` (`line 147`)**: Replace `pin: true, start: "top 88px", end: "+=340"` with a non-blocking scroll-linked scrub (`trigger: stage, start: "top 75%", end: "center 35%", pin: false, scrub: 0.45`) so vertical scrolling never stalls or creates an artificial pin spacer when jumping via `#news`, while cards still visibly drop into the playground and morph smoothly into the 3x2 reading grid as the user scrolls past `#news`.
  2. **Eliminate top-edge card clipping (`lines 98-110`)**: Currently `spawnY = -40 - (i % 2) * 140` spawns cards above the `overflow-hidden` stage top (`y = -180`), visibly slicing card borders at rest (`desktop-home-news-pile-early.png`). Clamp initial spawn inside the upper playable area (`spawnY = 16 + (i % 2) * 32`) or start the physics drop immediately when `isIntersecting` becomes `true` with `spawnY` bounded inside `[12, 80]` and a slightly taller `h-[620px]` stage (`padY = 28`, `cardH = 256`), so all 6 dropped cards sit cleanly inside the stage frame before morphing.
  3. **Reset `morph` cleanly on `#news` hash navigation**: Ensure if `stage` enters already past `end` (e.g. clicking `#news` from Stage 1 wings), `morph` immediately equals `1` so cards land neatly in the 3x2 grid with zero pileup.
- **Benchmark Adaptation Link:** `manulcosta.com` (non-blocking Matter.js physics container above/inside section without `ScrollTrigger` `pin: true` hijacking vertical scroll).
- **R5 Preservation Assertion:** Keeps Matter.js `Engine`, `MouseConstraint` drag-and-throw interactivity, chamfered card transforms, and `"Switch to static grid"` accessibility toggle.
- **Post-Approval Acceptance Check:** Playwright on `/` at `1440x900` verifies `#news` has zero GSAP `pin-spacer` scroll freeze, zero clipped card borders inside `stageRef`, and smooth `morph = 0 -> 1` transition into 3x2 grid.

---

## Phase 4: Act II Sections, Subpage Cohesion & Content Flow

*Goal: Fix broken `?committee=` routing, remove `/newsletter` duplicate rendering, align gallery/team/news grids, and unify subpage flow across desktop and mobile.*

### STEP-4.1: Fix `EventGallerySection.tsx` Mobile Pill Bar Overflow, Resize Recalculation & `centerParallaxY` Alignment
- **Addresses Audit Findings:** `R3-10`, `R2-HOME-06`
- **Target File(s):** `src/components/home/EventGallerySection.tsx:58-63, 102-112, 169-210, 224-260, 264-270`
- **Exact Change Specification:**
  1. **Fix mobile pill bar overflow (`lines 169-210`, `631 > 358px` on `390x844`)**:
     - On mobile (`< 640px`), allow the dark pill track (`bg-night-950`) to render clean wrapping chips (`flex flex-wrap gap-1.5 rounded-[4px] p-1.5 sm:rounded-full sm:flex-nowrap`) **or** compact padding (`px-3 py-2 text-[11px] sm:px-5 sm:py-2.5 sm:text-xs`) with a `ResizeObserver` updating `pillStyle` (`left`, `top`, `width`, `height`) whenever viewport width or wrapping changes. Making `< 640px` wrap cleanly into 2 balanced rows inside `bg-night-950 rounded-[4px] p-1.5` (switching to the horizontal sliding gold pill track on `sm:rounded-full sm:flex-nowrap`) guarantees zero cut-off tabs (`Audience`, `Field`, `Team`, `Venue`) on `390x844` while preserving the full `leonardo.ai` sliding pill bar on tablet/desktop!
     - Attach a `ResizeObserver` on `tabRefs.current[idx]` / `tablist` so `pillStyle` never goes stale on window resize.
  2. **Remove ragged `centerParallaxY` offset (`lines 58-62, 224-229`)**: Remove `style={isCenterCol ? { y: centerParallaxY } : undefined}` from the grid wrapper so columns 1, 2, and 3 share crisp, level horizontal caption baselines across all rows (while keeping `.ev-thumb` hover zoom and `ScrollReveal variant="clip-up"`).
  3. **Tighten `"View all 20 photographs"` spacing (`line 265`)**: Change `mt-12` to `mt-8` so combined with updated `Section.tsx` `py-16 sm:py-24` padding, `#events` -> `#news` has disciplined editorial breathing room rather than a `256px` dead gap.
- **Benchmark Adaptation Link:** `cosmos.so` (even, un-staggered gallery frame baselines + crisp below-frame captions) and `stripe.com` (consistent multi-column spacing).
- **R5 Preservation Assertion:** Keeps `leonardo.ai`-style sliding gold pill track on `>= 640px`, `.ev-thumb` CSS transition, and keyboard-accessible Lightbox (`Esc`, `Left`/`Right`, focus return).
- **Post-Approval Acceptance Check:** Playwright at `390x844` confirms gallery filter bar `scrollWidth <= clientWidth` (zero overflow/clipped tabs); at `1440x900` row 1 and row 2 `<figcaption>` baselines align within `0px` across all 3 columns.

### STEP-4.2: Refine `CommitteesSection.tsx` Footer Labels & `NewsletterSection.tsx` CTA Restraint
- **Addresses Audit Findings:** `R2-HOME-05`, `R2-FLOW-02`, `R2-FLOW-03`, `R3-14`
- **Target File(s):** `src/components/home/CommitteesSection.tsx:133-159`, `src/components/home/NewsletterSection.tsx:25-90, 175-186`
- **Exact Change Specification:**
  1. **`CommitteesSection.tsx:133-143`**: Instead of repeating `"Roster assignment open"` on all 7 cards when `memberCount === 0`, display `"View committee & tracks"` (or `"Explore CAI | <code>"`), and show `"N members"` when `memberCount > 0`. This avoids signaling an empty/unfinished roster 7 times in a row while keeping the link purposeful.
  2. **`CommitteesSection.tsx:150-159` & `NewsletterSection.tsx:62-89`**: Reduce repeated `"Join CAI Lavasa"` CTA fatigue on `/`:
     - Add optional props to `NewsletterSection`: `showIssues?: boolean` (default `true`), `showMembershipCard?: boolean` (default `true`), and `showBrowseLink?: boolean` (default `true`).
     - On `/` (`NewsletterSection`), streamline the left column so the dark `Join the Centre for AI` card is more concise (or only present on `/` while `CommitteesSection`'s bottom bar focuses on `"Apply to join a committee"` -> `/register`), and keep `NewsletterSection`'s primary focus on `"Subscribe to dispatches"` + latest issues.
- **Benchmark Adaptation Link:** `anthropic.com/research` (clean capability cards showing concise track links rather than empty-roster notices) and `thedigitalthird.com` (single focused newsletter split band).
- **R5 Preservation Assertion:** Preserves the 5+4+3 / 3+3+3+3 12-column bento (`night-950`, `cobalt-500`, `day-white`, `day-100`), `.btn-sweep`, and `<= 3` homepage eyebrow count (do not add any `font-mono uppercase` tag).
- **Post-Approval Acceptance Check:** Playwright on `/` confirms zero `"Roster assignment open"` repetitions across the 7 committee cards and clean balance in `#newsletter`.

### STEP-4.3: Fix `/newsletter` Duplicate Issue List, Self-Link & Below-Fold `ScrollReveal` Opacity
- **Addresses Audit Findings:** `R3-14`, `R2-NL-01`
- **Target File(s):** `src/app/newsletter/page.tsx:39-87`, `src/components/home/NewsletterSection.tsx:25, 58-242`
- **Exact Change Specification:**
  1. In `src/components/home/NewsletterSection.tsx`, support `showIssues = true`, `showMembershipCard = true`, and `showBrowseLink = true` props. When `showIssues` is `false`, render the subscribe band cleanly in a balanced 2-column horizontal split (`thedigitalthird.com`-style: `"Subscribe to dispatches"` heading & description on the left `lg:col-span-5`, email form + status feedback on the right `lg:col-span-7`) without re-rendering the issues array or `"Browse all issues ->"`.
  2. In `src/app/newsletter/page.tsx:87`, pass `<NewsletterSection issues={[]} showIssues={false} showMembershipCard={false} showBrowseLink={false} />` (or embed a clean non-animated subscribe band) below the 2-column issue archive grid (`lines 39-84`).
  3. On `/newsletter`, disable or bypass `whileInView` `opacity: 0` hiding (`immediate` prop on `ScrollReveal` or plain container on the subpage subscribe band) so `"Subscribe to dispatches"` is immediately visible when scrolled/captured without waiting for deep intersection thresholds.
- **Benchmark Adaptation Link:** `thedigitalthird.com` (single split `NEWSLETTER` subscribe band with zero redundant nested promo cards or duplicated issue cards) and `anthropic.com/research` (clean archive grid with zero self-links).
- **R5 Preservation Assertion:** Preserves `NewsletterSection` subscribe endpoint (`/api/newsletter/subscribe`), honeypot, `AnimatePresence` feedback, and `day-50` / `day-100` palette.
- **Post-Approval Acceptance Check:** Playwright on `/newsletter` at `1440x900` and `390x844` confirms: each issue (`Issue 02`, `Issue 01`) appears **once** (not twice), `"Browse all issues"` link is absent on `/newsletter`, `"Join the Centre for AI"` card is not duplicated there, and `"Subscribe to dispatches"` renders at `opacity: 1`.

### STEP-4.4: Fix `/team` & `TeamPreviewSection` Broken `?committee=` Deep-Link, Jagged Stagger, Modal A11y & Mobile Length
- **Addresses Audit Findings:** `R3-13`, `R2-TEAM-01`, `R2-HOME-08b`, `R2-A11Y-02`
- **Target File(s):** `src/app/team/page.tsx:16-55`, `src/components/team/CadillacTeamGrid.tsx:20-196`, `src/components/home/TeamPreviewSection.tsx:39, 88-140`, `src/components/ui/MemberPortrait.tsx:100-104`
- **Exact Change Specification:**
  1. **Fix `?committee=T2I` deep-linking (`TeamPage` + `CadillacTeamGrid.tsx`)**:
     - Pass `committees={committees}` (from `getPublicTeamData()`) into `<CadillacTeamGrid />` in `src/app/team/page.tsx:46`.
     - Build filter tabs from canonical groups: `"All"`, `"Faculty"`, each canonical committee (`NPU`, `T2I`, `AGI`, `NLG`, `FIN`, `RAG`, `EVT`, displaying `CAI | <code>` or `c.name` with member count badge), plus `"General / Unassigned"` only if unassigned members exist.
     - Match `initialFilter` against `committeeCode` (case-insensitive, e.g., `?committee=T2I`), `committeeName`, or `"Faculty"`. When a valid committee code like `T2I` has `0` assigned members yet, **keep `T2I` selected** as the active filter chip and display a clean contextual card explaining the committee's mandate + `"Apply to join this committee"` button linking to `/register` (instead of silently falling back to `"All"` and hiding `T2I`!).
  2. **Remove jagged vertical stagger (`CadillacTeamGrid.tsx:67, 100` & `TeamPreviewSection.tsx:39, 101`)**:
     - In `CadillacTeamGrid.tsx`, remove `staggerClasses = ["md:mt-10", "md:mt-0", "md:mt-14", "md:mt-4"]` so filtered rows and final rows (like the 2-card 4th row) align on clean horizontal baselines (`gap-6 lg:gap-8`).
     - On mobile (`< 640px`), switch `CadillacTeamGrid` from `grid-cols-1` (`aspect-[4/5]` = `8109px` tall!) to `grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-4` so 14 cards stack cleanly in ~7 compact rows (~`2600px` total height instead of `8109px`!), matching `PhotosPanel` mobile density.
     - In `TeamPreviewSection.tsx`, remove `verticalAligns = ["self-end", "self-start", "self-center", "self-end"]` and `h-[400px]` wrapper variance; align all horizontal strip cards cleanly at `items-center` inside `h-[372px]`, preserving the native horizontal scroll-snap, `useVelocity` `skewX`, and gold progress bar.
  3. **Fix badge copy & monogram clarity (`CadillacTeamGrid.tsx:125`, `TeamPreviewSection.tsx:128`)**: Show `member.committeeCode ? "CAI | " + member.committeeCode : member.department === "Faculty" ? "Faculty Mentor" : "Student Member"` (replacing ambiguous `"Member"` with `"Student Member"` or `"Committee"` once assigned), and in `MemberPortrait.tsx`, render `fullName` initials + subtle 2-word surname disambiguator (`font-mono text-[10px] text-ink-light-muted`) when `src === null` so two `"AV"` cards (`Aditya Verma`, `Avika`) look distinct at a glance.
  4. **Harden Team Member Modal Accessibility (`CadillacTeamGrid.tsx:140-194`)**: Add `useEffect` for `Escape` key closing, `document.body.style.overflow = "hidden"` scroll lock while open, initial focus on the close button, and focus return to the clicked card button on close (matching `EventGallerySection` Lightbox and `SiteHeader` drawer).
- **Benchmark Adaptation Link:** `cadillacf1team.com` (clean aligned grid without orphan stagger collisions) and `cosmos.so` (balanced 2-col mobile gallery grid + clean modal controls).
- **R5 Preservation Assertion:** Keeps sharp `0px` frames (`rounded-none`), `CadillacArrow`, top-right gold bar sweep, `MemberPortrait` constellation SVG, and `useVelocity` `skewX` progress strip.
- **Post-Approval Acceptance Check:** Playwright on `/team?committee=T2I` confirms `T2I` filter chip is active (`aria-pressed="true"` / dark active state) with contextual committee header + `/register` CTA; `/team` on `390x844` has `scrollHeight < 3600px` (down from `8109px`) and `overflowX: false`; opening a modal and pressing `Escape` closes it and restores focus.

### STEP-4.5: Unify `/news` & `FallingNewsSection` Cover Framing & Text-Only Card Header
- **Addresses Audit Findings:** `R3-16` (`/news` card #6), `R2-NEWS-01`, `R2-HOME-07b`
- **Target File(s):** `src/components/news/NewsArchiveGrid.tsx:76-87`, `src/components/home/FallingNewsSection.tsx:309-320`
- **Exact Change Specification:**
  1. When `item.coverUrl` is `null` (such as card #6: `CHRIST Pune Lavasa Declares 2025-26 Theme: AI Integration in Education`), render a styled editorial header slot matching the exact height/aspect of sibling cards (`aspect-[16/10]` in `NewsArchiveGrid.tsx`, `h-28` in `FallingNewsSection.tsx`) with `bg-night-950 text-ink-light` displaying the category tag (`text-gold-400`) and subtle circular orbital SVG hairline motif, so row alignment in both 3-column grids stays 100% uniform.
  2. Adjust thumbnail framing from tight `h-24` (`96px`) in `FallingNewsSection.tsx:310` to `h-28` (`112px`, increasing `cardH` from `248` to `268` and `stageRef` height to `h-[620px]`) and change `object-[50%_25%]` to `object-center` (or `object-[50%_35%]`) on `NewsArchiveGrid.tsx:84` and `FallingNewsSection.tsx:317` so Instagram poster headlines (`BEYOND`, `HERMES AGENT`) are not severely clipped at the top edge.
- **Benchmark Adaptation Link:** `anthropic.com/research` (consistent card header proportions across text-only and illustrated dispatches) and `cadillacf1team.com` (uniform `16:10` dispatch framing).
- **R5 Preservation Assertion:** Keeps `bg-day-white`, `bg-night-950`, `text-gold-400`, `ev-thumb` hover zoom, and zero raw hex literals.
- **Post-Approval Acceptance Check:** Playwright on `/news` and `/` `#news` at `1440x900` confirms all 6 cards in the 3x2 grid have identical header slot heights and card #6 matches its row height cleanly.

### STEP-4.6: Refine `/register` Mobile Form-First Ordering & Field Validation, `/newsletter/[slug]` Flow, Subpage Breadcrumb Rhythm & `SiteFooter.tsx`
- **Addresses Audit Findings:** `R3-15`, `R3-16`, `R2-REG-01`, `R2-SLUG-01`, `R2-404-01`
- **Target File(s):** `src/app/register/page.tsx:32-79`, `src/components/register/RegistrationForm.tsx:43-79, 130-265`, `src/app/newsletter/[slug]/page.tsx:38-91`, `src/app/news/page.tsx:27-33`, `src/app/newsletter/page.tsx:24-30`, `src/app/team/page.tsx:29-35`, `src/components/layout/SiteFooter.tsx:125-157`
- **Exact Change Specification:**
  1. **`/register` Mobile Fold & Validation (`register/page.tsx` + `RegistrationForm.tsx`)**:
     - On `390x844`, move the `Available Committees` list + correspondence card below the `RegistrationForm` on mobile using CSS grid ordering (`order-2 lg:order-1` for the committee list/email sidebar inside a split header/sidebar structure, keeping `Join CAI Lavasa` `<h1>` + intro at the top `order-1`, followed immediately by `RegistrationForm` above the fold on mobile!).
     - In `RegistrationForm.tsx`, track simple client-side field errors (`fieldErrors` for `fullName`, `email`, `registerNumber`, `program`) before/alongside the API `400` response so failed inputs receive `border-err-dark` + `aria-invalid="true"` + inline error text right under the field, rather than only a single bottom `[role="alert"]` message.
  2. **`/newsletter/[slug]` Richer Paragraph/Heading Rendering & Bottom Navigation (`newsletter/[slug]/page.tsx`)**:
     - Parse `## ` headings and `- ` bullet lists in `bodyMarkdown` cleanly inside `<article>` (no external markdown package needed; simple 15-line block parser for headings, bullet lists, and paragraphs) so future issues render structured typography cleanly.
     - Add a compact `"Subscribe to future dispatches"` link/CTA alongside `"Back to archive"` in the issue footer (`line 79`).
  3. **Standardize Subpage Top Breadcrumb & Heading Scale (`news/page.tsx`, `newsletter/page.tsx`, `register/page.tsx`, `team/page.tsx`)**:
     - Align all 4 subpages to a uniform breadcrumb/back link (`inline-flex items-center gap-1.5 font-mono text-xs text-ink-dark-muted hover:text-cobalt-500`) and consistent `h1` scale (`text-4xl font-bold leading-[1.06] tracking-tight text-ink-dark sm:text-5xl`), matching `stripe.com` (`48px` H1) and `anthropic.com` (`42px` H1) cohesion.
  4. **`SiteFooter.tsx` Subpage Replay Consistency & Mobile Watermark (`lines 125-150`)**:
     - When `onReplayEclipse` is undefined (on subpages `/news`, `/team`, `/register`, `/newsletter`, `not-found`), render `"Replay eclipse intro"` as a `<Link href="/?replay=1">` (and read `?replay=1` in `HomeClient.tsx` via `useEffect` -> `resetIntroPhase()` or keep footer Connect column consistent across all routes without dead state).
     - Clamp `CAI LAVASA` watermark scale from `text-[14vw] sm:text-[10.5vw]` to `text-[12vw] sm:text-[10vw]` so mobile footer height stays compact and clean.
- **Benchmark Adaptation Link:** `stripe.com` (uniform subpage container margins, `48px` H1 scale, clean form-first mobile flow) and `saursaga.com` (restrained footer chrome).
- **R5 Preservation Assertion:** Keeps `SiteFooter` `wordmarkY` parallax, `night-950` surface, `RegistrationForm` API contract (`/api/register`), and zero raw hex literals or em-dashes.
- **Post-Approval Acceptance Check:** Playwright on `/register` at `390x844` confirms `input#reg-name` top `y < 600px` (visible above the fold); submitting empty highlights failing inputs with `aria-invalid="true"`; `/news`, `/team`, `/newsletter`, `/register` share `48px` desktop `h1` scale and consistent footer Connect links.

---

## Phase 5: Internal `/admin` & `/admin/login` Polish, RBAC Verification & Final Gates

*Goal: Fix mobile header clipping and table overflow in `/admin`, resolve the `AttendancePanel` double-fetch flicker, align `/admin` and `/admin/login` to `linear.app`-grade dark-surface ergonomics, and verify all 7 tabs across all 3 RBAC roles.*

### STEP-5.1: Fix `AdminDashboard.tsx` Mobile Sticky Header Clipping & Align Internal Surface Ergonomics
- **Addresses Audit Findings:** `R3-17` (header clipping & hex drift), `R2-ADMIN-02`, `R2-ADMIN-LOGIN-01`
- **Target File(s):** `src/components/admin/AdminDashboard.tsx:212-290`, `src/components/admin/AdminLoginForm.tsx:39-136`
- **Exact Change Specification:**
  1. **Fix mobile sticky header vertical clipping (`AdminDashboard.tsx:216`)**: Change `<div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-4 sm:px-8">` to `min-h-16 flex-wrap gap-3 py-3 sm:flex-nowrap sm:py-0` (`AdminDashboard.tsx:216`), and shorten mobile role subtitle wrapping (`truncate` or compact `gap-2` on `"Public Site"` and `"Sign Out"` buttons with `whitespace-nowrap`) so `"CAI ADMIN CONSOLE"` never clips above the top viewport edge on `390x844`.
  2. **Fix mobile tab bar horizontal ergonomics (`AdminDashboard.tsx:271-290`)**: Keep `flex-wrap gap-2` or clean `overflow-x-auto pb-3` with consistent `h-9` height and crisp `1px` `border-white/10` hairline styling (`linear.app` precision).
  3. **Align internal `/admin` & `/admin/login` surfaces to `globals.css` palette equivalents**: While `/admin` and `/admin/login` are excluded from `tests/design-tokens.test.ts`, replace arbitrary drifted hex values (`#040712`, `#0a1024`, `#070c1b`, `#b69143`, `#dfc078`, `#98a3b8`) with the exact project theme tokens (`bg-night-950`, `bg-night-900`, `bg-night-800`, `text-gold-400`, `bg-gold-500`, `text-ink-light-muted`, `border-ink-light/12`) so internal and public surfaces share a unified visual identity.
- **Benchmark Adaptation Link:** `linear.app` (`#08090a` / `night-950` obsidian surface, `1px` `rgba(255,255,255,0.08)` hairline panel borders, compact `36px` button/tab heights).
- **R5 Preservation Assertion:** Preserves RBAC role gating (`root`, `documentation`, `newsletter`), `showDevHint={process.env.NODE_ENV !== "production"}` production guard in `src/app/admin/login/page.tsx:11`, and existing API routes.
- **Post-Approval Acceptance Check:** Playwright on `/admin` and `/admin/login` at `390x844` and `1440x900` verifies header `getBoundingClientRect().top >= 0` (zero vertical clipping of `"CAI ADMIN CONSOLE"`), `overflowX: false`, and `showDevHint` hidden in production build.

### STEP-5.2: Fix `AttendancePanel` Initial `(0)` Double-Fetch Race & Mobile Quick-Status Table
- **Addresses Audit Findings:** `R3-17` (`AttendancePanel`), `R2-ADMIN-ATT-01`
- **Target File(s):** `src/components/admin/AdminDashboard.tsx:324-363, 595-660`
- **Exact Change Specification:**
  1. **Eliminate double-fetch `(0)` flicker (`lines 335-350`)**: Remove `activeId` from the dependency array of the initial sessions `useEffect` (`line 350`, changing `[activeId]` -> `[]`), using functional state updater `setActiveId((prev) => prev ?? data.sessions?.[0]?.id ?? null)` so `/api/admin/attendance/sessions` is fetched once on mount instead of re-fetching when `activeId` is initialized.
  2. **Improve mobile attendance table ergonomics (`lines 595-635, 647-680`)**: On `< 640px` (`390x844`), render a compact card-row view (`md:hidden`) for each attendance record showing `Member Name`, `Reg. No`, and a `2x2` grid of `Present / Late / Absent / Excused` quick-status buttons (`hidden md:block` for the wide desktop table), so `ABSENT` and `EXCUSED` buttons are never clipped off-screen horizontally.
- **Benchmark Adaptation Link:** `linear.app` (responsive status pill ergonomics without horizontal table clipping on mobile).
- **R5 Preservation Assertion:** Preserves `/api/admin/attendance/sessions` and `/records` endpoints and CSV export link.
- **Post-Approval Acceptance Check:** Playwright on `/admin` (`attendance` tab) at `1440x900` confirms single `/api/admin/attendance/sessions` fetch on load and immediate `SESSION ATTENDANCE SHEET (4)` render; at `390x844`, all 4 quick-status buttons (`PRESENT`, `LATE`, `ABSENT`, `EXCUSED`) are visible inside the viewport without horizontal scrolling.

### STEP-5.3: Fix `SecurityPanel` Horizontal Table Clipping & Refine `TeamPanel` / `PhotosPanel` Controls
- **Addresses Audit Findings:** `R3-17` (`SecurityPanel`), `R2-ADMIN-SEC-01`, `R2-ADMIN-TEAM-01`, `R2-ADMIN-PHOTO-01`
- **Target File(s):** `src/components/admin/AdminDashboard.tsx:1431-1441, 1534-1540, 1894-1917`
- **Exact Change Specification:**
  1. **`SecurityPanel` horizontal overflow fix (`line 1894`)**: Change `<div className="max-h-[420px] overflow-y-auto">` to `<div className="max-h-[420px] overflow-x-auto overflow-y-auto">` and add `whitespace-nowrap` on table cells so the `574px` audit log table scrolls cleanly inside its panel without clipping the `Entity` and `Time` columns at `356px` on `390x844`.
  2. **`TeamPanel` Role input width (`line 1440`)**: Change `w-44` on the inline `Role` `<input>` to `w-full sm:w-56 lg:w-64` so titles like `"Assistant Professor, School of Sciences"` do not truncate severely on desktop.
  3. **`PhotosPanel` & `TeamPanel` delete safety (`lines 1289, 1534`)**: Add a lightweight inline two-step confirm (`"Confirm?"` state or `window.confirm` guard) before firing destructive `DELETE` calls on photos and team profiles, preventing accidental one-click deletion.
- **Benchmark Adaptation Link:** `linear.app` (safe destructive actions and cleanly scrollable tabular containers).
- **R5 Preservation Assertion:** Preserves all 7 admin tabs (`attendance`, `registrations`, `news`, `newsletter`, `team`, `photos`, `security`) and RBAC enforcement.
- **Post-Approval Acceptance Check:** Playwright on `/admin` (`security` tab) at `390x844` confirms table container `overflow-x: auto` exposes all 4 columns (`Action`, `Role`, `Entity`, `Time`) with `document.documentElement.scrollWidth <= 390`; `team` Role input width accommodates full titles; `photos` delete prompts before `DELETE`.

### STEP-5.4: Post-Approval Regression & Acceptance Verification Suite
- **Addresses Audit Findings:** All R2 + R3 findings across all routes & viewports
- **Verification Sequence (Run only after user approves plan and Phases 1–5 are implemented):**
  1. **Automated Static & Unit Checks**:
     - `npm run lint` (`0` errors)
     - `npm run typecheck` (`0` errors)
     - `npm test` (including `tests/design-tokens.test.ts` verifying zero raw hex in public `.tsx`, `<= 3` homepage eyebrows, zero em-dashes, zero leaked `/admin` links)
     - `npm run build` (standalone production build)
  2. **Isolated Live Playwright Sweep (`1440x900`, `390x844`, `prefers-reduced-motion: reduce`)**:
     - Re-run full telemetry across `/`, `/news`, `/newsletter`, `/newsletter/centre-launch-oct-2025`, `/newsletter/vidyalai-coimbatore-outreach`, `/register` (initial, error, valid submit on scratch DB), `/team`, `/team?committee=T2I`, `/nonexistent-route`, `/admin/login`, and `/admin` (`root` all 7 tabs + `documentation` + `newsletter` RBAC checks).
     - Assert `0` console errors, `0` page errors (including zero React `#418` under reduced motion), `0` broken images (`complete && naturalWidth > 0`), `document.documentElement.scrollWidth <= window.innerWidth` on every route/viewport, and `git diff -- AGENTS.md next-env.d.ts` clean.

---

## Complete Traceability Matrix (Zero Findings Dropped)

Every R3 item and every R2 diagnosis in `01-route-viewport-audit.md` maps directly to ordered implementation steps:

| Audit Finding ID | Route / Component | Defect Summary | Mapped Refinement Step(s) |
|---|---|---|---|
| **R3-01** (`R2-HOME-01`) | `/` `EclipsePreloader.tsx` | Low-contrast `sky` bottom label over white clouds; mobile `"Skip intro"` wraps to 2 lines | `STEP-2.1` |
| **R3-02** (`R2-HOME-02`) | `/` `HeroOrbGoals.tsx` | Stage 1 `top-20` `18px` `h1` floats below `64px` header and is smaller than `h2` (`36px`) / subpages (`60px`) | `STEP-2.2` |
| **R3-03** (`R2-HOME-02`) | `/` `HeroOrbGoals.tsx` | Cycling `-bottom-8` `[ ORBIT_COORDS ]` floats in mid-air and crowds bottom dock on shorter viewports | `STEP-2.2` |
| **R3-04** (`R2-HOME-02`) | `/` `HeroOrbGoals.tsx` | Wide `border-t` wing hairlines extend past labels; `RIGHT_WINGS` duplicates `"Join CAI Lavasa"` | `STEP-2.2` |
| **R3-05** (`R2-FLOW-01/02`) | `/` `HeroOrbGoals.tsx` | Bottom dock `mailto:` crowding; mobile duplicates `"Join CAI Lavasa"` in CTA + 2x3 grid | `STEP-2.2` |
| **R3-06** (`R2-HOME-03`, `R2-RM-02`) | `/` `HeroOrbGoals.tsx` | Stage 2 `stage2Active` (`0.45`) vs `0.52`/`0.56` mismatch; `stage2TopRef` header overlap; `01`/`05` margin popovers; reduced-motion Stage 2 stuck at `opacity: 0` | `STEP-1.2`, `STEP-3.1` |
| **R3-07** (`R2-RM-01`) | `/` `ScrollProgressRail.tsx` | React Hydration Error `#418` under `prefers-reduced-motion`; visible during `sky` preloader | `STEP-1.1` |
| **R3-08** (`R2-ADMIN-01`) | Global `ObservatoryCursor.tsx` | `z-index: 100000` expanded `70px` difference disc obscures Lightbox/Modal buttons, inputs, and `/admin` UI | `STEP-2.4` |
| **R3-09** (`R2-HOME-09`) | Global `SiteHeader.tsx` | Stays in `day` mode over `night-950` footer at scroll bottom on desktop; `atTop` IO delay; missing active nav link highlight | `STEP-3.2` |
| **R3-10** (`R2-HOME-06`) | `/` `EventGallerySection.tsx` | Mobile pill bar overflow (`631 > 358px`); `centerParallaxY` misaligned captions; `"View all"` + `256px` dead whitespace | `STEP-4.1` |
| **R3-11** (`R2-HOME-07`, `R2-RM-03`) | `/` `FallingNewsSection.tsx` | Reduced-motion cards pile at `(93, 5982)`; `pin: true` scroll freeze; `spawnY` top clipping; duplicate mobile `"All dispatches"` button; `h-24` crop & missing 6th cover | `STEP-1.3`, `STEP-2.5`, `STEP-3.4`, `STEP-4.5` |
| **R3-12** (`R2-HOME-08`, `R2-A11Y-01`) | `/` `FacultySketchSection.tsx` | Floating `bottom-3 left-3` badge covers portrait corner and says `"Move cursor to reveal"` on mobile touchscreens | `STEP-2.3` |
| **R3-13** (`R2-TEAM-01`, `R2-HOME-08b`, `R2-A11Y-02`) | `/team` & `TeamPreviewSection.tsx` | Jagged 4-col stagger + orphan row; `8109px` mobile height; broken `?committee=T2I` filter; `"Member"` labels + duplicate `"AV"`; modal lacks `Esc`/scroll lock | `STEP-4.4` |
| **R3-14** (`R2-NL-01`, `R2-FLOW-02/03`) | `/newsletter` & `NewsletterSection.tsx` | Duplicates full issue list; self-link `"Browse all issues"`; hidden `ScrollReveal` before scroll; repeated `"Join CAI"` dark card | `STEP-4.2`, `STEP-4.3` |
| **R3-15** (`R2-404-01`) | `SiteFooter.tsx` | `"Replay eclipse intro"` absent on subpages; mobile `14vw` watermark scale | `STEP-4.6` |
| **R3-16** (`R2-NEWS-01`) | Subpages & `/news` | Standalone `"← Back to home"` links; inconsistent `h1` scale; `/news` card #6 missing cover header slot + tight poster crop | `STEP-4.5`, `STEP-4.6` |
| **R3-17** (`R2-ADMIN-02`, `R2-ADMIN-ATT-01`, `R2-ADMIN-SEC-01`, `R2-ADMIN-TEAM-01`, `R2-ADMIN-PHOTO-01`) | `/admin` & `/admin/login` | Mobile header `h-16` vertical clipping; raw hex drift; `AttendancePanel` `(0)` double-fetch & mobile table overflow; `SecurityPanel` missing `overflow-x-auto`; `TeamPanel` narrow `w-44` input; `PhotosPanel` delete confirm | `STEP-5.1`, `STEP-5.2`, `STEP-5.3` |
| **R3-18** (`R2-ERR-01`) | `src/app/` | Missing `src/app/error.tsx` and `src/app/global-error.tsx` fallback boundaries | `STEP-1.4` |
| **R2-HOME-04** (`R2-FLOW-04`) | `/` `KineticManifesto.tsx` & `Section.tsx` | Stacked `py-24 sm:py-32` (`~224px`–`256px`) vertical gaps; missing per-column top hairlines in `MANIFESTO_FACTS`; `KineticText` baseline padding | `STEP-3.3` |
| **R2-HOME-05** | `/` `CommitteesSection.tsx` | `"Roster assignment open"` repeated 7 times on every card | `STEP-4.2` |
| **R2-REG-01** | `/register` `RegistrationForm.tsx` | Mobile sidebar pushes `Full Name` input below fold (`y ≈ 920px`); `noValidate` omits field-level error highlights | `STEP-4.6` |
| **R2-SLUG-01** | `/newsletter/[slug]` | Plain `split(/\n\n+/)` ignores markdown headings/lists; lacks subscribe CTA in issue footer | `STEP-4.6` |
| **R2-ADMIN-LOGIN-01** | `/admin/login` `AdminLoginForm.tsx` | Hex token drift vs `globals.css`; `showDevHint={false}` verified in production | `STEP-5.1`, `STEP-5.4` |
| **R2-VERIFY-ALL** | All routes & RBAC roles | End-to-end static + Vitest + live Playwright verification (`1440x900`, `390x844`, `prefers-reduced-motion`) | `STEP-5.4` |
