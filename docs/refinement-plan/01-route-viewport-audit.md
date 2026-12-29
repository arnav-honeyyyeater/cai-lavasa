# Route & Viewport Audit (M1)

**Branch:** `docs/refinement-plan` (from `main` `05bdb10`)  
**Audit Method:** Static TSX/CSS code inspection + live Playwright Chromium (`1252`) execution against a production standalone build (`node .next\standalone\server.js`, `127.0.0.1:3000`) backed by an isolated scratch copy of `data/pglite` and `data/objects` (no repository `data/`, `src/`, `public/`, `tests/`, or config files modified).  
**Viewports Audited:**
- Desktop: `1440x900` (`deviceScaleFactor: 1`, fine pointer)
- Mobile: `390x844` (`isMobile: true`, `hasTouch: true`)
- Reduced Motion: `1440x900` with `prefers-reduced-motion: reduce` on `/`

---

## 1. Executive Telemetry Summary

| Route / State | Desktop `1440x900` (`scrollW/H`, `overflowX`) | Mobile `390x844` (`scrollW/H`, `overflowX`) | Console / Page Errors | Key Measured Defects |
|---|---|---|---|---|
| `/` (Stage 1 & Full Page) | `1440 / 10004`, `false` | `390 / 16837`, `false` (`bodyOverflowX: true`) | `0` runtime errors (`matter-js` dt warning on desktop) | Sky-phase contrast failure; tiny `18px` hero `h1`; floating `[ ORBIT_COORDS ]`; Stage 2 `horizonArcRef` fades in after `stage2Active`; `SiteHeader` header-band lag over `NewsletterSection`/`SiteFooter` (`top: 350`); mobile `420x420` corona `bodyOverflowX: true` (`HeroOrbGoals.tsx:617`); mobile pill-bar overflow (`631 > 358`); mobile `"Move cursor to reveal"` badge |
| `/` (`prefers-reduced-motion: reduce`) | `1440 / 9646`, `false` | — | **React Hydration Error #418** | `ScrollProgressRail` causes SSR/client mismatch (`#418`); `HeroOrbGoals` Stage 2 stuck at `opacity: 0`; **all 6 `FallingNewsSection` cards stack on top of each other (`x: 82.1..93, y: 5981.6..5982`, i.e., `(82, 5982)`)** |
| `/news` | `1440 / 2070`, `false` | `390 / 4290`, `false` | `0` | 6th card lacks cover image while 5 siblings have `aspect-[16/10]`; image crops cut text (`BEYOND`, `HERMES AGENT`) |
| `/newsletter` | `1440 / 1983`, `false` | `390 / 3361`, `false` | `0` | Renders 2-col issue grid AND embeds `<NewsletterSection />` below it, duplicating issues, rendering self-link `"Browse all issues"`, and leaving `ScrollReveal` blocks at `opacity: 0` until scrolled |
| `/newsletter/[slug]` (`centre-launch-oct-2025`, `vidyalai-coimbatore-outreach`) | `1440 / 1514`, `false` | `390 / 2082`, `false` | `0` | Clean reader measure (`max-w-[780px]`); invalid slug returns HTTP `404` via `notFound()` |
| `/register` (initial, error, submitted) | `1440 / 1387`, `false` | `390 / 2613`, `false` | `0` (400 on empty submit) | Inline `[role="alert"]` works (`"Enter your full name."`); valid submit creates ref `CAI-2026-EAA5` in scratch DB; standalone back link + sidebar redundant on narrow viewports |
| `/team` & `/team?committee=T2I` | `1440 / 2825`, `false` | `390 / 8109`, `false` | `0` | `?committee=T2I` silently falls back to `"All"` (14 cards) because empty committees are omitted from filter chips (`All`, `Faculty`, `Unassigned`); jagged 4-col stagger orphans final row; 12 student cards show generic `"Member"` |
| `/admin/login` | `1440 / 900`, `false` | `390 / 844`, `false` | `0` | `showDevHint={false}` under `NODE_ENV=production`; raw hex palette diverges from `globals.css` tokens; `ObservatoryCursor` renders over inputs/buttons |
| `/admin` (all 7 tabs + RBAC) | `1440x900`, `false` | `390x844`, `false` | `0` | Mobile sticky header (`h-16`) clips `"CAI ADMIN CONSOLE"` vertically; `SecurityPanel` table (`574px`) lacks `overflow-x-auto` and clips on mobile (`356px`); `AttendancePanel` double-fetch race shows `(0)` briefly on desktop; `ObservatoryCursor` covers tabs |
| `/nonexistent-route` (`not-found.tsx`) | `1440 / 1066`, `false` | `390 / 1426`, `false` | `404` expected | Missing `Replay eclipse intro` (same as other subpages); no `src/app/error.tsx` or `src/app/global-error.tsx` error boundaries exist in repo |

*Note on `ObservatoryCursor` & `.be-sweep` bounding boxes*: DOM sweep telemetry recorded `span.be-sweep` (`left: -346..-72`) and `.esa-cursor__ring > span` (`left: -19, right: 19`) outside `0..vw`; both are inside `overflow: hidden` buttons or `pointer-events: none` offscreen cursor at `(0,0)` and do not cause horizontal document scroll (`documentElement.scrollWidth === innerWidth` on all routes).

---

## 2. Per-Route & Per-Viewport Diagnosis (R2)

### 2.1 `/` — Home Page (`src/app/page.tsx`, `src/components/home/HomeClient.tsx`)
**Structure:** Dual-polar narrative (`night-950` Act I -> `KineticManifesto` dome -> `day-50`/`day-100` Act II -> `night-950` `SiteFooter`).

#### Desktop (`1440x900`)
- **Intro & Stage 1 (`EclipsePreloader.tsx`, `HeroOrbGoals.tsx`)**:
  - WebGL eclipse shader renders cleanly on `1440x900`. However, during `phase === "sky"`, the bottom-left label `CHRIST University · Centre for AI Lavasa` (`text-ink-light-muted`, `src/components/home/EclipsePreloader.tsx:586`) sits directly over bright white clouds in `blue-sky.webp` with very low contrast, while `ScrollProgressRail` (`z-30`) is already visible along the right edge before the UI reveals.
  - Once `phase !== "sky"`, `h1` (`Centre for Artificial Intelligence`, `src/components/home/HeroOrbGoals.tsx:335`) renders at `18px` (`text-base sm:text-lg`) near `top-20` (`y=100.5px`), making the homepage `h1` smaller than Stage 2's `h2` (`36px`) and every subpage `h1` (`48px–60px`).
  - The center ring + `cai-eclipse-emblem.webp` (`220px`) leaves large empty dark margins horizontally while thin `border-t` wing strips (`LEFT_WINGS`, `RIGHT_WINGS`, `src/components/home/HeroOrbGoals.tsx:72-113`) and floating `[ BLOCK 4 · 18.40°N ]` text (`line 390`) drift unanchored.
- **Stage 2 Scroll Scrub (`HeroOrbGoals.tsx:201-284, 477-599`)**:
  - `stage2Active` flips at `scrollTrigger` `progress > 0.45` (`line 216`), whereas `stage2TopRef` only starts entering at timeline offset `0.52` (`line 267`) and `horizonArcRef` at `0.56` (`line 275`, completing around `1.0`). At `55%` of `#goals` height (`y ≈ 1040px`), the 5 `+` hotspots are visibly faint (`~30-50%` opacity) and `stage2TopRef` sits at `y=31px` overlapping the `64px` fixed header band while scrolling.
  - Clicking `03 Ethics` opens a `288x146.5px` popover (`y=285..432`), cleanly below `stage2TopRef` (`y=31..226`) at rest, though `01 Education` (`left: 11%`, popover `x=322..610`) and `05 Partnerships` (`left: 89%`) shift close to the horizontal viewport margins on narrower desktop widths (`1024px–1280px`).
- **Act I -> Act II Dome (`KineticManifesto.tsx`)**:
  - Smooth border-radius flattening (`48% 120px` -> `0px 0px`). Wait: `KineticText` italicizes `"hands-on"` (`text-gold-700`) and reveals cleanly; `MANIFESTO_FACTS` 3-column rule grid is well-proportioned. However, combined padding between `KineticManifesto` (`pb-20 sm:pb-24`) and `CommitteesSection` (`py-24 sm:py-32`) creates a `~224px` vertical gap before the next section heading.
- **Committees (`CommitteesSection.tsx`)**:
  - 5+4+3 / 3+3+3+3 bento grid fits 12 columns cleanly (`NPU` 5 cols, `T2I` 4 cols, `AGI` 3 cols; row 2: `NLG`, `FIN`, `RAG`, `EVT` 3 cols each). Every single card footer displays `"Roster assignment open"` because all 12 seeded students have `committeeId: null`, making the 7 cards feel unpopulated, and clicking any card routes to `/team?committee=<code>` which breaks (see §2.6).
- **Event Gallery (`EventGallerySection.tsx`)**:
  - `centerParallaxY` (`[18, -18]`, `line 62`) shifts column 2 cards (`02`, `05`) vertically relative to columns 1 & 3, misaligning caption baselines (`firstRowBottoms: [571, 573, 571]` in screenshot capture, shifting up to `±18px` during scroll).
  - Lightbox (`lines 272-347`) opens cleanly (`Esc`, `ArrowLeft`/`ArrowRight`, prev/next buttons, `X` close with focus return). `ObservatoryCursor` (`z-index: 100000`) sits above the lightbox (`z-50`) and enlarges to a `~70px` inverted disc over the close/arrow buttons.
  - `"View all 20 photographs"` button (`mt-12`) sits isolated above `128px` section `pb-32` + `128px` `pt-32` of `#news` (`~256px` dead whitespace visible in `desktop-home-news-pile-early.png`).
- **Falling News (`FallingNewsSection.tsx`)**:
  - Pinned ScrollTrigger (`start: "top 88px", end: "+=340", pin: true`, `lines 143-153`): Before the scroll morph completes, dropped cards spawn at `spawnY = -40 - (i%2)*140` inside `overflow-hidden h-[600px]`, clipping card tops and overlapping text (`desktop-home-news-pile-early.png`). Jumping via `#news` nav link lands mid/post-morph with extra pin spacer height.
  - Card thumbnails (`h-24`, `96px`) crop tall Instagram graphics severely (`"BEYOND"`, `"HERMES AGENT"`), and the 6th card (`CHRIST Pune Lavasa Declares 2025-26 Theme`) has `coverUrl: null`, creating a shorter/empty visual card in the 3x2 grid.
- **Faculty Sketch (`FacultySketchSection.tsx`)**:
  - RAF `<clipPath>` spotlight (`lines 87-137`) + mentor switch (`Dr. Vandana Yadav` / `Dr. Alwin Joseph`) works smoothly on desktop hover/click. Clicking locks colour (`Colour locked · Click to sketch`).
- **Team Preview (`TeamPreviewSection.tsx`)**:
  - Native horizontal scroll-snap strip (`h-[400px]`, `gap-8`, `useVelocity` `skewX`) works without scroll-hijacking. However, `verticalAligns` (`self-end`, `self-start`, `self-center`, `self-end`) introduces vertical jitter without matching heights, all 8 visible cards show `"Member"`, and cards 3 & 4 share identical `"AV"` initials.
- **Newsletter & Footer (`NewsletterSection.tsx`, `SiteFooter.tsx`)**:
  - Two-column layout (`Join the Centre for AI` dark card + `Subscribe to dispatches` form on left, 2 issue cards on right) is balanced on `/`.
  - **Header Theme Band Diagnosis (`SiteHeader.tsx:43`)**: At full scroll bottom on `1440x900` (`height = 900`), `footerRect.top = 349.98px` (`~350px`), so `SiteHeader` (`y = 0..64`) sits over light `NewsletterSection` (`y = 0..350`) while the `550px` `SiteFooter` occupies `y = 350..900`. On mobile (`390x844`), `footerRect.top = -39.5px` and `SiteHeader` switches to `night`. Because `IntersectionObserver` uses `rootMargin: "-10% 0px -75% 0px"` (sampling `y = 90..225` rather than the actual `y = 0..64` header band), transitions lag near section seams; checking the actual header band (`rect.top <= 48 && rect.bottom > 48`) ensures the bar matches whichever section sits directly behind `y = 0..64` rather than blindly forcing `"night"` over `NewsletterSection`.

#### Mobile (`390x844`)
- **`EclipsePreloader` (`sky` phase)**: Bottom bar wraps `CHRIST University · Centre for AI Lavasa` across two lines against white clouds and wraps `"Skip intro"` into two lines (`SKIP / INTRO`, `97x50px`) due to missing `whitespace-nowrap shrink-0`.
- **`HeroOrbGoals` Mobile Stack & `bodyOverflowX` (`lines 603-719`)**: Although `documentElement.scrollWidth === 390` (`overflowX: false` via `html { overflow-x: clip }`), `telemetry.json` records `bodyOverflowX: true` on `390x844` because the `420x420` corona wrapper (`HeroOrbGoals.tsx:617`) extends `left: -15, right: 405` (with rotated `img` `left: -47, right: 437`) inside `px-4 pt-24 pb-16 md:hidden` (`HeroOrbGoals.tsx:603`), which lacks `overflow-hidden`. Below the `180px` emblem, `"Join CAI Lavasa"` is duplicated verbatim in both the full-width primary CTA and the 6th quick-link tile directly below it.
- **`EventGallerySection` Pill Bar**: `scrollWidth: 631 > clientWidth: 358` (`pillBarOverflow: true`). Tabs `Audience`, `Field`, `Team`, `Venue` overflow off the right edge inside `overflow-x-auto` with zero gradient fade or scroll cue, making the rounded pill track appear cut off mid-button.
- **`FallingNewsSection` Mobile**: Falls back cleanly to a 1-col (`sm:grid-cols-2`) static card list (`lg:hidden`), though `"All dispatches"` button sits at the bottom (`mt-10`) redundantly duplicating `"View full archive"` at the top of the section.
- **`FacultySketchSection` Mobile**: Displays `"Move cursor to reveal"` badge on a touch device (`hasTouch: true`) where no cursor exists; tapping locks/unlocks colour, but the label misleads touch visitors.
- **`SiteHeader` Mobile Drawer**: Opens cleanly with `Escape` close + focus return + `body.overflow = "hidden"`.
- **`SiteFooter` Mobile**: `CAI LAVASA` watermark (`text-[14vw]`) shrinks to `46.9px` height at `opacity 0.07` and `Replay eclipse intro` sits cleanly above the divider.

#### Reduced Motion (`1440x900`, `prefers-reduced-motion: reduce`)
1. **React Hydration Mismatch Error #418**: `ScrollProgressRail.tsx:11,41` reads `useReducedMotion()` and returns `null` during client hydration while SSR rendered the rail `<div class="fixed ...">`, throwing `Minified React error #418` in `page_errors`.
2. **Hero Stage 2 Permanently Hidden (`opacity: 0`)**: `HeroOrbGoals.tsx:203` exits `useEffect` early when `reducedMotion` is true, never animating `stage2TopRef` (`opacity-0`) or `horizonArcRef` (`opacity-0`). Desktop reduced-motion users **cannot see or click the 5 strategic pillars or Stage 2 mission heading at all** (`stage2_visible_without_scroll: "0"`).
3. **Falling News Cards Stack Unreadable at `(82, 5982)`**: `FallingNewsSection.tsx:68` exits the Matter.js `useEffect` early when `reduced` is true, **without setting `staticGrid` or rendering the 3-column static grid**, causing all 6 `absolute top-0 left-0` cards to pile directly on top of one another (inner card images at `x: 82.1..83.2, y: 5981.6`; card wrappers at `x: 93, y: 5982`)!

---

### 2.2 `/news` — News & Instagram Dispatches (`src/app/news/page.tsx`, `src/components/news/NewsArchiveGrid.tsx`)
- **Desktop (`1440x900`) & Mobile (`390x844`)**: `overflowX: false`, `0` broken images, `0` console/page errors.
- **Content & Visual Flow**:
  - Top bar pairs `"← Back to home"` + `h1` (`60px` desktop / `36px` mobile) with `"Follow @cai.christlavasa"` external button (`Button` secondary).
  - Three filter chips (`All dispatches (6)`, `Instagram @cai.christlavasa`, `Campus & Outreach`) wrap cleanly on mobile.
  - **Defect**: Grid card #6 (`CHRIST Pune Lavasa Declares 2025-26 Theme: AI Integration in Education`) has `coverUrl: null`, rendering without an image header while cards 1–5 each have `aspect-[16/10]` headers, leaving card 6 noticeably misaligned in the 3-col grid. Cards 2 & 3 (`ig-amazon-ergo.webp`, `ig-agentic-ai-law.webp`) crop text banners (`BEYOND`, `HERMES AGENT`) tightly with `object-[50%_25%]`.

---

### 2.3 `/newsletter` — Newsletter Archive (`src/app/newsletter/page.tsx`)
- **Desktop (`1440x900`) & Mobile (`390x844`)**: `overflowX: false`, `0` broken images, `0` console/page errors.
- **Content, Flow & Cohesion Defects**:
  - **Severe Redundancy**: Renders a 2-column issue grid (`Issue 02`, `Issue 01`) at lines 39–84, and then renders `<NewsletterSection issues={issues} />` immediately below at line 87! This causes:
    1. All published issues (`On the Road: VidyalAI Sessions Reach Coimbatore Classrooms`, `The Centre for Artificial Intelligence Launches at Lavasa`) appear **twice** on the same page (`issueCardHeadings` length 4 for 2 issues).
    2. `NewsletterSection` includes a `"Browse all issues ->"` link (`href="/newsletter"`) pointing back to `/newsletter` itself.
    3. `NewsletterSection` repeats the `"Join the Centre for AI"` membership CTA card on a newsletter archive page.
  - **Hidden `ScrollReveal` Content**: In `desktop-newsletter.png` (captured before scrolling down), `"Subscribe to dispatches"` and `"Issue 01"` inside `<NewsletterSection />` are stuck at `opacity: 0` (`ScrollReveal` `whileInView`) until the user scrolls deep enough for `amount: 0.14` to trigger.

---

### 2.4 `/newsletter/[slug]` — Issue Reader (`src/app/newsletter/[slug]/page.tsx`)
- **Valid Slugs Tested**: `/newsletter/centre-launch-oct-2025` and `/newsletter/vidyalai-coimbatore-outreach` -> both render `200 OK`, `overflowX: false`, `0` errors.
- **Invalid Slug Tested**: `/newsletter/nonexistent-slug` -> returns HTTP `404` and renders `not-found.tsx`.
- **Content & Flow**: Clean `max-w-[780px]` editorial reader (`48px` desktop / `30px` mobile `h1`, `max-w-[65ch]` body, `pt-32`, `Back to archive` button). Minor note: body renders plain split paragraphs (`bodyMarkdown.split(/\n\n+/)`) without markdown heading/list/link parsing if future issues use markdown syntax, and lacks a direct subscribe prompt or prev/next issue navigation at the bottom.

---

### 2.5 `/register` — Member Registration (`src/app/register/page.tsx`, `src/components/register/RegistrationForm.tsx`)
- **Initial State**: `1440x900` (`overflowX: false`) & `390x844` (`overflowX: false`), `0` errors. Clean 5/7 split on desktop (committee list + `ai.lavasa@christuniversity.in` card on left; form on right).
- **Inline Validation Error State**: Submitting empty triggers `POST /api/register` (`400`) and displays `<p role="alert" className="text-sm font-medium text-err-dark">Enter your full name.</p>` without page reload or overflow. Note: `noValidate` disables native HTML5 field-level highlights, so only the first Zod error message appears at the bottom above the submit button without highlighting which input failed.
- **Post-Submission Confirmation State** (tested against scratch DB): Submitting valid data (`Audit Test Student`, `audit.test.student@christuniversity.in`, `24112999`, `B.Tech CSE AI`) returned `201` with reference `CAI-2026-EAA5`, queued confirmation notice, and rendered the `"Application Recorded"` state cleanly with `Return home` and `Explore committees & people` actions.
- **Mobile (`390x844`) Flow**: Putting the 7-item committee list *above* the form pushes the first form input (`Full Name`) down to `y ≈ 920px` (below the initial fold on `390x844`!).

---

### 2.6 `/team` & `/team?committee=T2I` — People & Committees (`src/app/team/page.tsx`, `src/components/team/CadillacTeamGrid.tsx`)
- **Desktop (`1440x900`, `scrollH: 2825`) & Mobile (`390x844`, `scrollH: 8109`)**: `overflowX: false`, `0` broken images, `0` errors.
- **Broken Committee Deep-Link (`?committee=T2I`)**:
  - Clicking `"CAI | T2I"` in `CommitteesSection` on `/` navigates to `/team?committee=T2I`.
  - In `CadillacTeamGrid.tsx:53-60`, `departments` is derived only from `members.map(m => m.department)` -> `["All", "Faculty", "Unassigned"]` (none of the 7 committees appear because all 12 student members are `Unassigned`). `resolvedInitial` therefore fails to match `T2I` and silently resets to `"All"`, displaying all 14 profiles with zero explanation of `T2I`.
- **Layout & Content Cohesion**:
  - `staggerClasses = ["md:mt-10", "md:mt-0", "md:mt-14", "md:mt-4"]` (`line 67`) leaves the 4th row (2 orphan cards: `Madhav`, `Sambhrant Thapak`) unevenly staggered (`mt-10` and `mt-0`), and on `390x844` mobile (`sm:grid-cols-2`, `1-col` at `<640px`), 14 tall `aspect-[4/5]` cards stretch the page to `8109px` (`~9.6` viewport heights!).
  - All 12 student cards show `"Member"` instead of committee badges, and `MemberPortrait` (`pb-14`) renders multiple identical initials (`AV` twice for `Aditya Verma` and `Avika`).
  - Member detail modal (`lines 140-194`) opens cleanly, though it lacks `Escape` key closing, focus trap/return, and `body` scroll lock (unlike `EventGallerySection` Lightbox and `SiteHeader` drawer).

---

### 2.7 `/admin/login` (`src/app/admin/login/page.tsx`, `src/components/admin/AdminLoginForm.tsx`)
- **Desktop (`1440x900`) & Mobile (`390x844`)**: `overflowX: false`, `0` errors.
- **Production `showDevHint` Behavior**: Under standalone `NODE_ENV=production`, `showDevHint={process.env.NODE_ENV !== "production"}` (`page.tsx:11`) evaluates to `false`, so the credential hint box (`root`, `documentation`, `newsletter`) is correctly hidden (`hasDevHint: false`).
- **Cohesion & Cursor Defect**:
  - `AdminLoginForm` uses raw hex literals (`#00001c`, `#070c1b`, `#0c1328`, `#b69143`, `#dfc078`, `#98a3b8`) and `font-display` uppercase styling that differ slightly from `globals.css` tokens (`--color-night-900: #070d24`, `--color-gold-500: #c9a148`, `--color-gold-400: #e2c174`, `--color-ink-light-muted: #a6b0c6`).
  - `ObservatoryCursor` (mounted globally in `RootLayout`) runs on `/admin/login` and `/admin`, creating an inverted white disc over administrative controls.

---

### 2.8 `/admin` — RBAC Console & All 7 Tabs (`src/app/admin/page.tsx`, `src/components/admin/AdminDashboard.tsx`)
- **Auth & RBAC Verification (Live Verified)**:
  - Unauthenticated `GET /admin` redirects to `/admin/login`.
  - `root` (`adminpassword`) sees all 7 tabs: `Attendance`, `Registrations`, `News Feed`, `Newsletter`, `Team & Faculty`, `Event Photos`, `Audit & Security`.
  - `documentation` (`adminpassword`) sees only 3 tabs: `Attendance`, `Registrations`, `Account Security`.
  - `newsletter` (`adminpassword`) sees only 3 tabs: `News Feed`, `Newsletter`, `Account Security`.
- **Cross-Tab Layout & Mobile Defects (`390x844`)**:
  - **Broken Sticky Header on Mobile (`AdminDashboard.tsx:215-248`)**: `<div className="mx-auto flex h-16 ...">` fixes height at `64px` (`h-16`) without `min-h-16` or wrapping support. On `390x844`, `"CAI ADMIN CONSOLE"` and `"CAI ROOT ADMINISTRATOR · ROLE: ROOT"` wrap to 5 lines total, causing the header title to **clip above the top edge of the viewport** (`mobile-admin-attendance.png`, `mobile-admin-security.png`).
  - **Raw Hex Token Drift**: Uses `#040712`, `#0a1024`, `#050916`, `#b69143`, `#dfc078`, `#98a3b8` instead of the `globals.css` theme tokens (`night-950`, `night-900`, `gold-500`, `gold-400`, `ink-light-muted`).
- **Tab-by-Tab Audit**:
  1. **`attendance`**: Left create-session form + session cards; right add-record form + session sheet + overall rollup table. **Bug**: `useEffect` (`lines 335-350`) depends on `[activeId]` while calling `setActiveId`, triggering a redundant session fetch and briefly displaying `SESSION ATTENDANCE SHEET (0)` on desktop (`desktop-admin-attendance.png`) even though `Present: 4 / 4`. On mobile (`390x844`), both tables (`492px`, `415px` vs `356px` container) require horizontal scrolling and clip `ABSENT` / `EXCUSED` quick-status buttons off-screen (`mobile-admin-attendance.png`).
  2. **`registrations`**: Displays live scratch-DB entry (`CAI-2026-EAA5 Audit Test Student`), status filter chips, CSV export, status dropdown, and `Approve & Add to Team` (`root` only). Clean at both `1440x900` and `390x844` (`overflowX: false`, no table overflow).
  3. **`news`**: Instagram Auto-Sync banner + `Publish Falling-Grid News Card` form + 6-card list with `Published`/`Draft` toggle and delete. Clean at `1440x900` and `390x844`.
  4. **`newsletter`**: Active subscriber count + CSV export + `Publish Newsletter Issue` form + issue cards with `Email Subscribers` broadcast button. Clean at `1440x900` and `390x844`.
  5. **`team`**: 7 committee summary cards (`0 assigned` each) + `Add Member or Faculty` form + 14 inline-editable member rows (`Committee`, `Role`, `Spotlight`, `Save`, `Trash`). Note: on `390x844`, the 14 cards stack cleanly (`2-col` committee cards, `1-col` member rows), though the `Role` input (`w-44`) is narrow on desktop (`Assistant Professor, School...` truncates).
  6. **`photos`**: Upload form (`file`, `caption`, `tag`) + 20-photo grid (`4-col` desktop, `2-col` mobile). Wait: on desktop snapshot at `700ms`, 3 images (`038.webp`, `061.webp`, `096.webp`) were still finishing decode (`complete: false`), though all 20 rendered cleanly in `desktop-admin-photos.png` and `0` broken images appeared on mobile. Note: delete button has no confirmation prompt.
  7. **`security`**: Password rotation form + `Immutable Security Audit Log (Latest 100)` (`root` only). **Mobile Clipping Bug (`AdminDashboard.tsx:1894`)**: Table wrapper has `max-h-[420px] overflow-y-auto` **without `overflow-x-auto`**, so the `574px` table is clipped at `356px` on `390x844`, hiding the `Entity` right edge and entire `Time` column (`mobile-admin-security.png`).

---

### 2.9 `not-found.tsx` & Missing Error Boundaries (`src/app/not-found.tsx`)
- `/nonexistent-route-audit` and `/newsletter/nonexistent-slug` render `not-found.tsx` (`night-950`, `SiteHeader` `night`, `"404"`, `"This page is outside our orbit."`, `Return home` + `View news archive`, `SiteFooter`).
- **Missing Error Boundaries**: Neither `src/app/error.tsx` nor `src/app/global-error.tsx` exists (`Test-Path` = `False`), leaving runtime/DB faults without an observatory-styled fallback UI.

---

## 3. Catalog of Weird Floating Text & Buttons (R3)

Every positioned, orphaned, overlapping, contrast-broken, or visually detached text/button element identified across all audited routes and viewports:

| ID | Element & Copy | Component / File:Line | Viewport(s) | Measured Symptom / Evidence | Required Removal / Re-Anchoring Action (Preserving R5) |
|---|---|---|---|---|---|
| **R3-01** | `CHRIST University · Centre for AI Lavasa` + `Skip intro` button | `EclipsePreloader.tsx:584-597` | `1440x900`, `390x844` | Light grey muted text over white clouds fails contrast; on `390x844`, text wraps into 2 lines and `Skip intro` wraps into `SKIP / INTRO` (`97x50px`). | Add a subtle bottom gradient scrim (`bg-gradient-to-t from-night-950/75`) or pill backing for the `sky` bar; enforce `whitespace-nowrap shrink-0` on `Skip intro` and compact mobile label. |
| **R3-02** | Stage 1 top `h1` (`Centre for Artificial Intelligence`) & university kicker | `HeroOrbGoals.tsx:326-338` | `1440x900` | Positioned `absolute top-20` (`y=80..128.5px`) at `18px` (`text-base sm:text-lg`), floating disconnected below the `64px` header and smaller than `h2` (`36px`) and subpage `h1` (`48–60px`). | Elevate scale/hierarchy and anchor cleanly inside Stage 1 composition without crowding the `430px` orbit ring (or integrate into a balanced top/editorial lockup while preserving `<h1>` semantics). |
| **R3-03** | Cycling `[ CHRIST LAVASA ]` / `[ BLOCK 4 · 18.40°N ]` / `[ 7 COMMITTEES ]` readout | `HeroOrbGoals.tsx:390-392, 642-644` | `1440x900`, `390x844` | `absolute -bottom-8` (`y=682..699px`) floats in mid-air below the `430px` ring; cycles 3 strings unpredictably and crowds the bottom CTA dock on shorter desktop viewports (`<780px`). | Remove cycling timer clutter or anchor a single static observatory coordinate line directly to the bottom dock / ring caption with guaranteed clearance (`min-h` spacing). |
| **R3-04** | Stage 1 flanking wing links (`LEFT_WINGS`, `RIGHT_WINGS`) with `border-t` hairlines | `HeroOrbGoals.tsx:72-113, 397-439` | `1440x900` | `w-[215px] lg:w-[240px]` `border-t` hairlines extend past short labels (`People`, `Committees`), looking like floating horizontal bars; `"Join CAI Lavasa"` in `RIGHT_WINGS` duplicates both header `Join CAI` and bottom CTA. | Tighten wing widths/typography alignment (`w-auto` or subtle side rules matched to label width) and replace duplicate `"Join CAI Lavasa"` wing link with a non-redundant anchor (e.g., `Dispatches` / `Newsletter`) or remove duplicate CTA clutter. |
| **R3-05** | Stage 1 bottom CTA dock (`Join CAI Lavasa` + email + `Scroll to explore`), Mobile duplicate `"Join CAI Lavasa"` tile, & `420x420` corona overflow | `HeroOrbGoals.tsx:442-475, 603, 617, 646-675` | `1440x844`, `390x844` | On `390x844`, `"Join CAI Lavasa"` appears twice within `220px` (primary gold CTA + 6th tile in 2x3 grid), and the `420x420` corona wrapper (`line 617`) extends `left: -47, right: 437` inside `md:hidden` (`line 603`) causing `bodyOverflowX: true`. On short desktop viewports, `bottom-8` crowds `-bottom-8` `[ ORBIT_COORDS ]`. | Remove `"Join CAI Lavasa"` from the mobile 2x3 quick-link grid; add `overflow-hidden` to the mobile `md:hidden` Hero container (`line 603`) so the `420x420` corona never triggers `bodyOverflowX`; enforce vertical flex/grid spacing on desktop so dock never collides with the orbit ring. |
| **R3-06** | Stage 2 `stage2TopRef` + `horizonArcRef` + `01..05` hotspot popovers | `HeroOrbGoals.tsx:216, 263-276, 478-599` | `1440x900`, reduced-motion | `stage2Active` flips at `0.45` while `horizonArcRef` starts fading in at `0.56` (leaving hotspots half-transparent at mid-scroll); `03` popover (`y=285..432`) and `01`/`05` (`mb-9 w-72`) hover near `stage2TopRef` (`y=31..226`); reduced-motion leaves Stage 2 permanently `opacity: 0`. | Align `stage2TopRef` & `horizonArcRef` entrance timeline (`0.42..0.62`) with `stage2Active` (`0.45`); clamp edge popovers (`01`/`05`) inward and reduce `mb-9` gap; render Stage 2 + 5 pillars statically visible when `reducedMotion` is true. |
| **R3-07** | `ScrollProgressRail` floating right-edge bar | `ScrollProgressRail.tsx:10-57` | `1440x900`, reduced-motion | Visible during `EclipsePreloader` `sky` phase (before intro UI finishes) and causes **React Hydration Error #418** under `prefers-reduced-motion: reduce` due to SSR/client mismatch on `useReducedMotion()`. | Hide during `introPhase === "sky"` on `/`; move reduced-motion check into a post-mount state/CSS (`@media (prefers-reduced-motion: reduce)`) so SSR and initial hydration match cleanly. |
| **R3-08** | `ObservatoryCursor` giant inverted difference disc (`z-index: 100000`) | `ObservatoryCursor.tsx:10-85`, `globals.css:331-392`, `layout.tsx:65` | `1440x900` (all routes incl. `/admin`) | Expands `scale(1.85)` (~`70px` solid white difference circle) over buttons/cards/tabs, obscuring labels (`CAI \| FIN`, `03 Ethics +`, `ATTENDANCE` tab, `Arnav Sharma`). | Exclude `/admin` and `/admin/login` (use normal system pointer for operational accuracy); soften `[data-hover="true"]` scale/fill (e.g. hollow ring or smaller scale) so button/card text remains legible. |
| **R3-09** | `SiteHeader` theme-band lag at footer seam + missing active-route state | `SiteHeader.tsx:31-60, 97-101` | `1440x900`, `390x844` | On `1440x900` (`height = 900`), `footerRect.top = 350` at scroll bottom so `SiteHeader` (`y = 0..64`) sits over light `NewsletterSection` (`y = 0..350`) while `SiteFooter` occupies `y = 350..900` (on `390x844`, `footerRect.top = -39.5` and header switches to `night`). Sampling `rootMargin: "-10% 0px -75% 0px"` (`y = 90..225`) lags behind the actual `y = 0..64` header band across transitions; no active nav highlight on subpages. | Replace the wide `y = 90..225` observer band with an accurate header-band (`y = 0..64`) threshold (`rect.top <= 48 && rect.bottom > 48`) across scroll positions (without blindly forcing `"night"` over light `NewsletterSection`); highlight current pathname in nav. |
| **R3-10** | `EventGallerySection` overflowing mobile pill bar, staggered `centerParallaxY`, and isolated `"View all 20 photographs"` button | `EventGallerySection.tsx:62, 170-210, 224-229, 264-270` | `1440x900`, `390x844` | Mobile pill bar overflows (`631 > 358px`) with clipped right-edge buttons; `centerParallaxY` misaligns photo caption baselines; `"View all 20 photographs"` sits above `256px` combined section padding before `#news`. | Add horizontal scroll-fade mask or wrap/compact chips on `<640px`; remove or clamp `centerParallaxY` so captions align cleanly; tighten section padding rhythm (`py-16 sm:py-24`) around `"View all"` CTA. |
| **R3-11** | `FallingNewsSection` clipped falling pile, `"Switch to static grid"` / `"All dispatches"` buttons, and reduced-motion card pileup | `FallingNewsSection.tsx:68, 234-241, 262-296, 309-320` | `1440x900`, `390x844`, reduced-motion | Dropping cards clip against top of `h-[600px]`; `"All dispatches"` (`lg:hidden`) duplicates `"View full archive"` above; **under `prefers-reduced-motion: reduce`, all 6 cards stack at `(82, 5982)`** (inner images `x: 82.1..83.2, y: 5981.6`; wrappers `x: 93, y: 5982`); `h-24` thumbnails crop text graphics; 6th card lacks cover slot. | Force static 3-col grid whenever `reduced` is true (`useReducedMotion()` or `matchMedia`); keep cards inside `padY` bounds; unify archive CTA across desktop/mobile; give cards consistent `aspect-[16/10]` / `h-32` cover framing + fallback graphic for text-only items. |
| **R3-12** | `FacultySketchSection` floating `"Move cursor to reveal"` badge | `FacultySketchSection.tsx:216-218` | `390x844`, `1440x900` | Hardcodes `"Move cursor to reveal"` over portrait bottom-left even on touchscreens (`390x844`, `hasTouch: true`), slightly overlapping portrait lower corner. | Detect coarse/touch pointer (`hover: none`) and display `"Tap portrait to reveal colour"` on touch devices (or move caption bar cleanly below portrait frame). |
| **R3-13** | `TeamPreviewSection` & `CadillacTeamGrid` jagged vertical stagger + `"Member"` badges + broken `?committee=T2I` filter | `TeamPreviewSection.tsx:39, 101-130`, `CadillacTeamGrid.tsx:53-68, 125-127` | `1440x900`, `390x844` | `self-end/start/center` and `md:mt-10/0/14/4` create uneven gaps and orphan staggered final row; `?committee=T2I` silently shows `"All"` (14 cards) because empty committees are omitted; modal lacks `Esc`/scroll lock. | Standardize grid alignment (subtle uniform 2-col alternation or clean baseline); support `?committee=<code>` across all 7 committees with an explicit active chip + clear empty-committee state; add `Esc` + scroll lock to modal. |
| **R3-14** | `/newsletter` duplicate `<NewsletterSection />`, self-referencing `"Browse all issues"`, and invisible `ScrollReveal` blocks | `src/app/newsletter/page.tsx:39-87`, `NewsletterSection.tsx:64-88, 175-180` | `1440x900`, `390x844` | `/newsletter` renders all issues twice, includes a `"Browse all issues ->"` link to `/newsletter` itself, and hides `"Subscribe to dispatches"` + `"Issue 01"` at `opacity: 0` before scroll. | Add `showIssuesList` / `hideBrowseLink` (or extract a dedicated `<NewsletterSubscribeForm />` component) so `/newsletter` renders only the subscribe bar without duplicating issues or self-linking. |
| **R3-15** | `SiteFooter` conditional `"Replay eclipse intro"` button & low-contrast `CAI LAVASA` watermark | `SiteFooter.tsx:125-150` | `1440x900`, `390x844` | `"Replay eclipse intro"` renders only on `/` (`onReplayEclipse` undefined on subpages); `CAI LAVASA` watermark (`text-[14vw]` on mobile = `47px`) at `opacity 0.07` is faint on mobile. | Either pass a `/` navigation + replay trigger (`/?replay=1`) or keep footer column balance consistent across routes. |
| **R3-16** | Subpages standalone `"← Back to home"` links & unbalanced `/news` card #6 | `news/page.tsx:27-33`, `newsletter/page.tsx:24-30`, `register/page.tsx:24-30`, `team/page.tsx:29-35`, `NewsArchiveGrid.tsx:76-87` | `1440x900`, `390x844` | Standalone mono `"← Back to home"` links float above every subpage `h1` alongside a persistent `SiteHeader` home logo; `/news` card #6 lacks a cover header slot while cards 1–5 have `aspect-[16/10]`. | Standardize subpage header eyebrow/breadcrumb rhythm and give image-less `/news` cards a clean branded editorial header block so grid heights stay uniform. |
| **R3-17** | `/admin` mobile header vertical clipping, `SecurityPanel` table horizontal clipping, and `AttendancePanel` initial `(0)` flicker | `AdminDashboard.tsx:215-248, 335-363, 1894` | `390x844`, `1440x900` | Fixed `h-16` header clips `"CAI ADMIN CONSOLE"` vertically on `390x844`; `SecurityPanel` `max-h-[420px] overflow-y-auto` lacks `overflow-x-auto` (`574px` table clipped at `356px`); `AttendancePanel` `[activeId]` double-fetch causes `(0)` flash. | Change admin header `h-16` -> `min-h-16 py-2.5` with responsive button wrapping; add `overflow-x-auto` to `SecurityPanel` table wrapper; split `AttendancePanel` initial fetch (`[]`) from records fetch (`[activeId]`); align admin hex colors to `globals.css` tokens. |
| **R3-18** | Missing `error.tsx` & `global-error.tsx` | `src/app/` (absent) | All routes | Unhandled server/client errors fall back to unstyled Next.js default screen instead of `night-950` observatory UI. | Add `src/app/error.tsx` and `src/app/global-error.tsx` matching `not-found.tsx` palette and recovery actions. |

---

## 4. Content, Page Flow & Cross-Page Cohesion Summary (R2)

1. **Heading Scale Inversion on `/`**: Homepage Stage 1 `h1` (`18px`) is less than one-third the size of subpage `h1`s (`60px` on `/news`, `/team`, `/newsletter`, `not-found`) and half the size of Stage 2's `h2` (`36px`).
2. **Duplicate CTAs & Links**: `"Join CAI Lavasa"` appears 3 times inside Stage 1 desktop (`SiteHeader`, `RIGHT_WINGS`, `bottomDockRef`) and twice within `220px` on mobile; `/newsletter` duplicates its own issue list and links `"Browse all issues"` to itself; `#news` renders both `"View full archive"` (top) and `"All dispatches"` (mobile bottom).
3. **Unpopulated Roster Links**: All 7 `CommitteesSection` cards link to `/team?committee=<code>`, yet all 12 seeded student profiles are `Unassigned`, causing both `"Roster assignment open"` repetition on `/` and broken `?committee=` filtering on `/team`.
4. **Section Vertical Pacing**: Stacked `py-24 sm:py-32` (`Section.tsx:33`) between consecutive `day` sections (`KineticManifesto` -> `CommitteesSection` -> `EventGallerySection` -> `FallingNewsSection` -> `FacultySketchSection` -> `TeamPreviewSection` -> `NewsletterSection`) creates `192px–256px` empty bands between sections, stretching `/` to `10,004px` on desktop and `16,837px` on mobile.
5. **Accessibility & Reduced-Motion Completeness**: Three concrete defects break `prefers-reduced-motion: reduce` on `/` (React `#418` in `ScrollProgressRail`, invisible Stage 2 in `HeroOrbGoals`, stacked news cards in `FallingNewsSection`), while `FacultySketchSection` shows cursor-only instructions on touchscreens and `CadillacTeamGrid` modal lacks keyboard `Escape` / scroll lock.

---

## 5. Scratch Evidence Paths (Outside Repo)

All raw Playwright evidence is stored in `C:\Users\honey\.gemini\antigravity\scratch\teamwork_tmp\f4174da7-29a1-46b0-9b23-0f69af31f3b2\audit\`:
- **Telemetry JSON**: `telemetry.json` (plus `audit.py` and `summarize.py`)
- **Isolated Scratch DB & Objects**: `data\pglite\` and `data\objects\`
- **Screenshots (`screenshots\`)**:
  - Desktop (`1440x900`): `desktop-home-sky.png`, `desktop-home-stage1.png`, `desktop-home-stage2.png`, `desktop-home-stage2-popover3.png`, `desktop-home-manifesto.png`, `desktop-home-committees.png`, `desktop-home-events.png`, `desktop-home-lightbox.png`, `desktop-home-news-pile-early.png`, `desktop-home-news-pile.png`, `desktop-home-news-static.png`, `desktop-home-faculty.png`, `desktop-home-faculty-locked.png`, `desktop-home-people.png`, `desktop-home-newsletter.png`, `desktop-home-footer.png`, `desktop-news.png`, `desktop-newsletter.png`, `desktop-newsletter_slug_1.png`, `desktop-newsletter_slug_2.png`, `desktop-newsletter_404.png`, `desktop-register.png`, `desktop-register-error.png`, `desktop-register-success.png`, `desktop-team.png`, `desktop-team_t2i.png`, `desktop-team-modal.png`, `desktop-admin_login.png`, `desktop-admin-{attendance,registrations,news,newsletter,team,photos,security}.png`, `desktop-not_found.png`
  - Mobile (`390x844`): `mobile-home-{sky,stage1,manifesto,committees,events,lightbox,news-pile,faculty,faculty-locked,people,newsletter,footer}.png`, `mobile-mobile-drawer.png`, `mobile-{news,newsletter,newsletter_slug_1,newsletter_slug_2,newsletter_404,register,register-error,team,team_t2i,team-modal,admin_login,not_found}.png`, `mobile-admin-{attendance,registrations,news,newsletter,team,photos,security}.png`
  - Reduced Motion (`1440x900`): `reduced-motion-home.png`
