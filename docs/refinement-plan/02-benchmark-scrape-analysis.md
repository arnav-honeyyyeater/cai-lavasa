# Benchmark & Scrape Analysis (Milestone M2)

**Branch**: `docs/refinement-plan` (branched from `main` at `05bdb10`)  
**Scope**: Empirical static + rendered Playwright design, HTML, CSS, and JS/interaction benchmark of **9 already-selected project inspirations (§4.1)** and **4 net-new clean, award-winning websites (§4.2)**, mapped into a concrete **Keep / Refine / Remove Adaptation Matrix** for CAI Lavasa (`c:\Code-projects\cei-lavasa`).  
**Preservation Guardrail (R5)**: Every adaptation preserves `src/app/globals.css` visual theme tokens, typography (`Schibsted Grotesk` + `IBM Plex Mono`), easings (`--ease-expo`, `--ease-quint`), existing animation primitives, and `tests/design-tokens.test.ts` invariants.

---

## 1. Scrape Methodology & Artifact Inventory

Every target site underwent two-stage extraction stored exclusively in the scratch workspace (`C:\Users\honey\.gemini\antigravity\scratch\teamwork_tmp\f4174da7-29a1-46b0-9b23-0f69af31f3b2\design-scrape\`):

1. **Static Token Extraction (`scrape_design.py`)**: Fetched raw HTML and linked stylesheets (`design.json`, `DESIGN.md`, `inline-and-linked.css`, `page.html`), extracting hex/functional color frequencies, `@font-face` declarations, CSS custom properties, border-radius patterns, and static `@media` breakpoints.
2. **Rendered Playwright Extraction (`1440x900` desktop & `390x844` touch mobile)**: Executed `computed-style-dump.js` (`computed-style-desktop.json`, `computed-style-mobile.json`), captured full-page screenshots (`desktop-1440.png`, `mobile-390.png`), and ran live JS/DOM interaction probes (`interaction-notes.json`) across `0% / 25% / 50% / 75%` scroll depths, fixed/sticky layer audits, CSS transition timing inspection, and `[role="tab"]` interaction checks.

### 1.1 Extraction Status & Fallback Log

| Group | Site | URL | HTTP Status | Overflow (D / M) | Scratch Folder | Notes / Fallback |
|---|---|---|---:|---|---|---|
| §4.1 Primary | Trio de Eclipses | `https://divulgacion.trioeclipses.es/` | `200` | `false / false` | `trioeclipses/` | Full static + Playwright + WebGL/CSS animation capture |
| §4.1 Primary | The Digital Third | `https://www.thedigitalthird.com/` | `200` | `false / false` | `thedigitalthird/` | Full static + Playwright (`gsap`, `ScrollTrigger`, `Lenis`, `Swiper`) |
| §4.1 Primary | Cadillac Formula 1 Team | `https://www.cadillacf1team.com/` | `200` | `false / false` | `cadillacf1/` | Full static + Playwright + scroll-scrub SVG capture |
| §4.1 In-Code | NY Philharmonic (Gustavo) | `https://www.nyphil.org/discover/gustavo` | `200` | `false / false` | `nyphil/` | Full static + Playwright (`split-text-line` transform capture) |
| §4.1 In-Code | Manuela Costa | `https://www.manulcosta.com/` | `200` | `false / false` | `manulcosta/` | Full static + Playwright (Matter.js playground + numbered index) |
| §4.1 In-Code | Lusion | `https://lusion.co/` | `200` | `false / false` | `lusion/` | Full static + Playwright (Astro + WebGL + right-edge scroll rail) |
| §4.1 In-Code | Leonardo.ai | `https://leonardo.ai` | `403` | `N/A` (CF wall) | `leonardo/` | Blocked by Cloudflare Turnstile (`__cf_chl_rt_tk`). Recorded exact 403 telemetry; documented exact in-code sliding pill bar from `EventGallerySection.tsx:169-210`. |
| §4.1 In-Code | Saur Saga | `https://saursaga.com/` | `200` | `false / false` | `saursaga/` | Resolvable live URL verified; full static + Playwright + portrait/rail telemetry |
| §4.1 In-Code | State of AI Design | `https://stateofaidesign.com/` | `200` | `false / false` | `stateofaidesign/` | Resolvable live URL verified; full static + Playwright + Framer chapter-rule layout |
| §4.2 Net-New | Anthropic Research | `https://www.anthropic.com/research` | `200` | `false / false` | `anthropic-research/` | Primary shortlist accessible; zero fallback needed |
| §4.2 Net-New | Cosmos | `https://www.cosmos.so/` | `200` | `false / false` | `cosmos/` | Primary shortlist accessible; zero fallback needed |
| §4.2 Net-New | Linear | `https://linear.app/` | `200` | `false / false` | `linear/` | Primary shortlist accessible; zero fallback needed |
| §4.2 Net-New | Stripe | `https://stripe.com/in` | `200` | `false / false` | `stripe/` | Primary shortlist accessible; zero fallback needed |

---

## 2. Part I: Already-Selected Project Inspirations (§4.1)

### 2.1 `divulgacion.trioeclipses.es` (Primary Act I & Observatory Inspiration)

- **Referenced In**: `EclipsePreloader.tsx`, `HeroOrbGoals.tsx`, `KineticManifesto.tsx`, `ObservatoryCursor.tsx`, `ScrambleText.tsx`.
- **Observed Design Tokens**:
  - **Palette**: `#00001c` midnight background (17 CSS hits), `#ffffff` primary ink, `#ff8c00` solar flare accent, subtle hairline dividers `oklab(1 0 0 / 0.2)` and `#ffffff1a`.
  - **Typography**: `Rajdhani` (`30px / 37.5px`, `fw: 700`, `ls: 4.5px`, uppercase display), `Barlow Condensed` (`15px / 24.375px` body), `Geist` (`16px / 24px` root), `Geist Mono` (bracketed telemetry `[ 2027 ]`, `[ TO NEXT ECLIPSE ]`).
  - **Chrome & Radii**: `0px` sharp structural edges; circular `50%` eclipse/ping nodes; `14px` subtle language toggle pill in header.
- **HTML Structure & Layout Rules**:
  - Fixed transparent `84px` header containing ONLY brand mark (`128x64`), `HOME` link (`border-left: 1px solid white/30`), language globe icon, and menu toggle.
  - Full-viewport `100dvh` (`900px` desktop, `844px` mobile) Stage 1 canvas with **zero floating `top-20` title/kicker** above the eclipse.
  - Centerpiece `500x500` outer corona / centered dark moon disc, arched `ECLIPSE TRIO` SVG text above, `[ 2027 ]` coordinate tag cleanly below, 3+3 horizontal rule-separated wing links flanking left/right, and a single bottom telemetry readout (`232d 16h 38m 13s / [ TO NEXT ECLIPSE ]`).
  - Mobile (`390x844`): Countdown moves cleanly above the eclipse; 2x3 link grid sits cleanly below **without** bordered card boxes or extra full-width primary CTA buttons crowding the frame.
- **JS & Interaction Mechanics**:
  - Next.js + `motion/will-change` + 12 active CSS keyframe animations (`stars-twinkle`, `eclipse-spin`, `eclipse-breathe`, `blink`, `info-ping`), plus `.esa-cursor` (`position: fixed`, `z-index: 100000`, `mix-blend-mode: difference`) and `0.7s cubic-bezier(0.16, 1, 0.3, 1)` circular node hover expansion.
- **Critical Gap in CAI Lavasa's Current Port**:
  - `HeroOrbGoals.tsx` added an extra `top-20` floating `p` + `h1` (`CHRIST University` + `Centre for Artificial Intelligence`) **plus** `[ ORBIT_COORDS ]` at `-bottom-8` **plus** `Join CAI Lavasa` button + `mailto:` + `Scroll to explore` at `bottom-8` **plus** a `647px` corona container. On `1440x900` and short laptop viewports (`768px`), this vertical stack collides with the `650px` Stage 2 horizon ring and `stage2TopRef` (`top-20`), creating floating label clutter that `trioeclipses.es` deliberately avoids.

### 2.2 `thedigitalthird.com` (Newsletter & Editorial Community Restraint)

- **Referenced In**: `old-site:PRODUCT.md` (minimal editorial newsletter block).
- **Observed Design Tokens**:
  - **Root CSS Vars**: `--black: #000`, `--white: #fff`, `--dark-grey: #525252`, `--light-grey: #d6d6d6`, `--black-line: #0006`, `--white-line: #fff6`, `--yellow: #fddd34`, `--red: #ff4848`, `--green: #2bf3ab`.
  - **Typography**: `Druk Cond Super` (`160px / 128px` H1, `144px / 115.2px` H2 desktop; `80px / 64px` H1 mobile), `Druk Wide` (`32px / 30.72px` H3, `20px` buttons), `Inter` (`16px / 19.2px` body, `ls: 0.32px`).
  - **Shape & Borders**: Strict `0px` border-radius across buttons, cards, and sections; `1px solid rgba(0,0,0,0.4)` rectangular button frames.
- **HTML Structure & Layout Rules**:
  - High-contrast black-and-white structural grid with `1px` vertical/horizontal column dividers (`01 CREATIVE CONTENT | 02 THE ARENA | 03 NEUE ACADEMY`).
  - **Newsletter Band (Footer Anchor)**: Single split row (`NEWSLETTER` display heading on left `50%`, 2-line pitch + single full-width CTA button on right `50%`). Zero nested dark promo cards, zero redundant secondary archive lists inside the subscribe block.
- **JS & Interaction Mechanics**:
  - Global `gsap@3.13.0` + `ScrollTrigger` + `Lenis@1.1.14` + `Swiper@11`.
  - Fixed `64px` `.navbar` starts tucked at `y: -64px` and slides down on scroll (`y: 0` at `25%/50%/75%` scroll probes); nav button color transitions use `0.6s cubic-bezier(0.21, 1, 0.34, 1)`; `footer` uses `position: sticky` reveal beneath content.
- **Critical Gap in CAI Lavasa's Current Port**:
  - `src/app/newsletter/page.tsx` renders an issue grid AND then renders `<NewsletterSection issues={issues} />` right below it, duplicating the entire issues list on `/newsletter` and stacking a dark `Join the Centre for AI` membership card on top of the newsletter form.

### 2.3 `cadillacf1team.com` (Editorial Team Grid & News Split)

- **Referenced In**: `CadillacTeamGrid.tsx`, `TeamPreviewSection.tsx`.
- **Observed Design Tokens**:
  - **Root CSS Vars**: `--spray-ink: #000000`, `--spray-muted: #6f7477`, `--spray-paper: #ffffff`, `--color-cta-bg-primary: #000`, `--focus-ring-offset: 2px`.
  - **Typography**: `gothic-mono` (`64px / 64px`, `ls: 6.4px` hero title), `CadillacGothic-Bold` (`28px / 32px`, `ls: 1.28px` section headings), `Montserrat-SemiBold` (`12px / 16px` labels), `Montserrat-Regular` (`14px / 24px` body).
  - **Breakpoints**: `480, 768, 1024, 1280`px.
  - **Shape**: Strict `0px` corner radius (`15` CSS declarations of `border-radius: 0`).
- **HTML Structure & Layout Rules**:
  - Floating fixed `64px` top nav (`top-4`, `w-full`).
  - Alternating pure black (`#000`) and crisp off-white (`#f1f1f1` / `#fff`) editorial bands.
  - **News Band Pattern**: 1 large `16:10` featured lead dispatch on the left + 4 compact horizontal thumbnail rows stacked on the right.
  - **Roster / Driver Cards**: Clean `0px` frames with crisp monochrome metadata (`NAME / NUMBER / BORN IN / AGE`) **cleanly aligned without vertical stagger collisions** on light bands, and minimal arrow indicators (`0.3s ease` border/filter transition).
- **JS & Interaction Mechanics**:
  - Scroll-driven `.lock-1920` / `.scrubInner` container with SVG `rect` clip/scale reveals and `.reveal-text` opacity/transform progression across scroll probes.
- **Critical Gap in CAI Lavasa's Current Port**:
  - `CadillacTeamGrid.tsx` applies cyclic `md:mt-10 / md:mt-0 / md:mt-14 / md:mt-4` across a 4-column grid, which creates ragged uneven bottoms and looks broken when filters narrow results to 1-3 cards. `TeamPreviewSection.tsx` combines `self-end / self-start / self-center` inside a `h-[400px]` strip (`h-[356px]` cards), creating awkward floating gaps above/below cards.

### 2.4 `nyphil.org/discover/gustavo` (Masked SplitText Reveal)

- **Referenced In**: `KineticText.tsx` (`1:1 NY Philharmonic SplitText reveal`).
- **Observed Design Tokens**:
  - **Static CSS Vars**: `--theme-color: #f2f2f2`, `--theme-text-color: #000`, `--theme-border-color: rgba(0,0,0,.4)`, `--global-header-height: 80px`.
  - **Typography**: `Control Compressed` (`56px / 47.6px` H1, `ls: -0.56px`; `120px / 102px` timeline years `1981..1999`), `items` serif (`36px / 39.6px` H2), `plain` sans (`16px / 24px` body).
  - **Breakpoints**: `480, 767, 768, 1024, 1320, 1480, 1580, 1660`px.
- **HTML & JS Interaction Mechanics**:
  - Scroll probes captured `.split-text-line` elements animating cleanly along `translateY` (`9.42px` / `16.72px` -> `0px`) inside `position: sticky` full-bleed chapters, paired with a left vertical `64px` fixed nav rail and a sticky right-edge custom scrollbar (`_Scrollbar_19vg2_1`, `16px` wide).
  - Notice: NY Phil clips **lines** (`split-text-line`), NOT every single word with inline-block `pb-[0.1em]` wrappers (`KineticText.tsx` wraps every word in `overflow-hidden pb-[0.1em]` which subtly shifts baseline spacing when mixed with inline italics and delays long headings).

### 2.5 `manulcosta.com` (Matter.js Physics Stage & Editorial Hierarchy)

- **Referenced In**: `FallingNewsSection.tsx` (`1:1 Manul Costa Falling Physics -> Scroll Grid`).
- **Observed Design Tokens**:
  - **Root CSS Vars**: `--bg: #fafafa`, `--fg: #000`, `--fg-secondary: #8f8f8f`, `--border: #292929`, `--card-bg: #f0f0f0`.
  - **Typography**: `DM Sans` (`88px / 86.24px` H1, `fw: 700`, `ls: -2.64px`; `56px / 58.8px` H2; `32px / 36.8px` H3; `16px / 24px` body; `12px / 16px` micro), `Space Mono` metadata. Mobile scales H1 cleanly to `42px / 41.16px` and H2 to `32px / 33.6px`.
  - **Header**: `sticky top-0` `90px` desktop (`theme-glass`), hairline bottom border `1px solid #d0d0d0`, single-row nav (`Work`, `Experiences`, `Approach`, `Contact` + theme swatches + `Pause motion` accessibility button).
- **HTML & JS Interaction Mechanics**:
  - Next.js app with Matter.js draggable chips (`cursor-grab`, `translate3d` transforms observed at `scrollY=0` and `scrollY=1083`).
  - **Crucial Layout Lesson**: Manuela Costa isolates her Matter.js physics container inside a dedicated `Component playground` frame **above** the headline and includes an explicit `Pause motion` toggle in the header. Her actual case study & approach sections (`01`, `02`, `03` and 3-column `What I do on every project`) remain 100% crisp, static, scannable typographic grids with `1px` top hairline rules and zero scroll-pinning.
- **Critical Gap in CAI Lavasa's Current Port**:
  - `FallingNewsSection.tsx` uses `pin: true` (`end: "+=340"`) on the entire `#news` section while cards drop inside `h-[600px]`, which overlaps cards before scroll morph and freezes vertical scrolling briefly on desktop, while offering zero physics/preview distinction on mobile (`lg:hidden`).

### 2.6 `lusion.co` (Scroll Progress Rail & Restraint)

- **Referenced In**: `ScrollProgressRail.tsx`, `EventGallerySection.tsx`.
- **Observed Design Tokens**:
  - **Root CSS Vars**: `--color-off-white: #f0f1fa`, `--color-white: #fff`, `--color-dark-white: #e4e6ef`, `--color-black: #000000`, `--color-blue: #0016ec`.
  - **Typography**: `Aeonik` (`36px / 39.6px` H1, `21.6px / 30.24px` H2, `14px / 16.1px` buttons), `IBMPlexMono`, `LusionMono`.
- **HTML & JS Interaction Mechanics**:
  - Astro + 3 `<canvas>` WebGL layers + split `.word` transforms + `0.4s ease` pill buttons (`border-radius: 87.5px`).
  - **Scroll Progress Rail**: Fixed right-edge vertical bar (`rect: x=1418, y=360, w=6, h=180` = `20vh` centered vertically at `top: 40vh`, `22px` inset from right edge).
- **Adaptation Note**: Lusion's rail is cleanly inset (`right: 16-22px`) and sits above clean margins; in CAI Lavasa, `ScrollProgressRail.tsx` sits at `right-3` (`12px`) and remains visible even during `EclipsePreloader` (`phase === "sky"`) and on short pages like `/not-found` and `/admin/login`.

### 2.7 `leonardo.ai` (Sliding Pill Filter Bar - Cloudflare Protected)

- **Live Scrape Status**: Both static `scrape_design.py` and headless Playwright returned **HTTP `403 Forbidden`** with Cloudflare Turnstile challenge (`https://leonardo.ai/?__cf_chl_rt_tk=...`). Per strict grounding rules, no external values were guessed.
- **Documented In-Code Pattern (`src/components/home/EventGallerySection.tsx:169-210`)**:
  - Full-width `rounded-full bg-night-950 p-1.5` dark track (`overflow-x-auto`), containing `role="tablist"` with a `bg-gold-500 rounded-full` indicator sliding via `translate3d(${pillStyle.left}px, 0, 0)` and `width: ${pillStyle.width}px` (`transition-all duration-300 ease-out`).
  - **Observed Defect in CAI Lavasa**: Because the pill bar sets `flex min-w-max items-center justify-between` inside `overflow-x-auto`, on `390px` mobile long event titles (`VidyalAI Outreach` / event titles) either scroll horizontally inside the pill container without visual scroll affordance or feel cramped, and `pillStyle` measures `offsetLeft`/`offsetWidth` only on `[activeKey, eventFilters]` change (not on viewport resize!).

### 2.8 `saursaga.com` (Sketch-to-Life Spotlight & Dark Editorial Telemetry)

- **Referenced In**: `FacultySketchSection.tsx` (`1:1 Saur Saga Image 2 Sketch-to-Life Spotlight`).
- **Observed Design Tokens**:
  - **Palette**: `#0a0c0b` obsidian surface, `#ffffff` primary ink, `#4cd964` / `#54b75a` accent telemetry (`ls: 2.52px`), `#ffffffa8` muted ink.
  - **Typography**: `Inter` (`36px` H1, `63.36px` H2, `ls: -0.72px`), `sourceSans` (`18px / 28.8px` body), `IBM Plex Mono` (`14px / 22.4px` mono kickers).
  - **Breakpoints**: `300, 560, 640, 641, 720, 1024, 1025`px.
- **HTML & JS Interaction Mechanics**:
  - Fixed `54px` transparent top bar (`z-index: 1001`) + right-edge `8px` progress rail (`x=1427, y=6, w=8, h=888`) + `0.22s / 0.45s cubic-bezier(0.22, 0.61, 0.36, 1)` link transitions + 3D perspective plate hover sheen (`Sk81Da_plateSheenBar`).
  - **Author Sketch Section**: Clean white editorial band pairing an un-badged monochrome graphite portrait of Kayla Hartman on the left with generous white margin and bold sans typography on the right, with **no floating `"Move cursor to reveal"` pill stamped on top of the portrait artwork**.
- **Critical Gap in CAI Lavasa's Current Port**:
  - `FacultySketchSection.tsx:216-218` overlays a persistent floating badge (`bottom-3 left-3`: `"Move cursor to reveal"` / `"Colour locked · Click to sketch"`) directly over the bottom-left of the faculty portrait, and on mobile touch devices (`(hover: none)`), `"Move cursor to reveal"` is misleading because there is no cursor!

### 2.9 `stateofaidesign.com` (Editorial Rule Grid & Chapter Pacing)

- **Referenced In**: `KineticManifesto.tsx` (`stateofaidesign-style editorial rule grid`).
- **Observed Design Tokens**:
  - **Palette**: `#ffffff` canvas, `#000000` ink, `#fe7141` / `#d1ddd3` / `#f5f9fc` distinct chapter color blocks, `1px` crisp structural horizontal rules.
  - **Typography**: `Beausite Classic Medium` (`120px / 114px` hero, `48px / 48px` chapter H1, `18px / 18px` lead body), `Geist Mono` (`13px` eyebrow/index).
- **HTML & JS Interaction Mechanics**:
  - Framer Motion sticky chapters (`framer-t1rymp`) with scroll-linked scale/opacity transforms, horizontal hairline borders above every chapter kicker (`OUR PARTNERS`, `AN INFLECTION POINT`, `VIDEO CASE STUDIES`), and generous asymmetric `2-column` breathing room (left half empty or holding the headline; right half holding concise body text + hairline-ruled list rows + full-width arrow bar CTA).

---

## 3. Part II: Net-New Clean Award-Winning Benchmarks (§4.2)

### 3.1 `anthropic.com/research` (Institutional AI Research & Editorial Typography)

- **Why Selected**: Benchmark for a serious AI research institute presenting research tracks, dispatches, and publications without visual gimmicks or floating clutter.
- **Observed Design Tokens (`computed-style-desktop.json`, `design.json`)**:
  - **Palette**: `#faf9f5` warm alabaster ground (`rgb(250, 249, 245)`), `#141413` deep charcoal ink (`rgb(20, 20, 19)`), `#f0eee6` / `#e8e6dc` / `#d1cfc5` warm stone surfaces & hairline borders, `#5e5d59` / `#87867f` muted inks, `#d97757` terracotta accent.
  - **Typography**: `anthropicSans` (`42.35px / 47.44px` `fw: 600` desktop H1; `30px / 36px` mobile H1; `21.37px / 26.72px` `fw: 700` H2; `16.69px / 25.53px` body; `14.69px / 22.03px` card summary; `13px / 20px` nav pills), `anthropicSerif`, `anthropicMono` / `JetBrains Mono`.
  - **Grid CSS Vars**: `--grid-columns: 4`, `--grid-margin: 32px`, `--grid-gutter: 16px`, `--grid-reading-max-width: 720px`, `--page-top-spacer: 48px`.
  - **Radii**: `4px` / `8px` cards, `999999px` pill nav dropdowns (`border: 1px solid rgb(232, 230, 220)`).
- **HTML Structure & Chrome Rules**:
  - **Sticky `84px` Header**: Solid `#faf9f5` ground matching the page (`0px` border bottom until scrolled), single-row horizontal items (`News`, `Research`, `Policy`, `Commitments` | centered `ANTHROPIC` wordmark | `Company`, `Try Claude`, search icon).
  - **Zero Floating Chrome**: No floating coordinate badges, no overlapping corner tags on cards, no redundant section headers. Research teams (`Alignment`, `Economics`, `Engineering`, `Frontier Red Team`, etc.) sit in a clean horizontal track with a crisp `32px` SVG glyph, bold title, post-count subtitle (`50 posts`), and 2-line description.
  - **Editorial Split Hero Card**: High-contrast dark card (`#141413`) with metadata row (`Science · Nov 17, 2026`), title, 2-line excerpt, and carousel controls (`01 / 04`) cleanly occupying the left half while full-bleed artwork occupies the right half.
- **JS & Interaction Mechanics**:
  - Next.js Turbopack app with `0.15s-0.2s ease-in-out` border/color/shadow transitions on nav pills and cards, plus `.js-stagger-item` IntersectionObserver entrance choreography. Zero scroll-hijacking, zero console errors, `0px` horizontal overflow on desktop & mobile.

### 3.2 `cosmos.so` (Editorial Gallery Pacing & Dark/Light Visual Rhythm)

- **Why Selected**: Benchmark for Awwwards-grade gallery curation, balanced card proportions, and distraction-free sub-surface rhythm.
- **Observed Design Tokens (`computed-style-desktop.json`, `design.json`)**:
  - **Palette**: `#ffffff` / `lab(100 0 0)` ground, `lab(3.64 0 0)` near-black ink, `lab(45.16 1.48 1.15)` secondary gray, `lab(96.65 0.43 1.20)` warm off-white footer surface, `oklch(0.159 0 none / 0.12)` subtle hairline strokes.
  - **Typography**: `cosmosOracle` (`72px / 72px` `fw: 700` `ls: -2.88px` desktop H1, `32px / 32px` mobile H1; `48px / 48px` `fw: 500` `ls: -1.92px` H2; `26px / 29.9px` H3; `16px / 22.4px` body), `basisMono`.
- **HTML Structure & Chrome Rules**:
  - **Sticky `92px` Desktop / `68px` Mobile Header**: Clean 3-column distribution (left links `Explore / Sequence / Shop`, centered wordmark `COSMOS`, right `Log in / Sign up`). Mobile collapses cleanly to `[COSMOS]` + `[Download]` + minimal 2-line menu icon.
  - **Gallery Card Discipline**: Square/portrait media frames sit above text with **zero text overlays on top of photography**; title (`26px` / `16px`) and 1-line subtitle sit cleanly beneath the frame.
  - **Subtle Controls**: Carousel prev/next arrows sit cleanly at the right edge of the track, and segmented `Show / Blur / Hide` tabs (`role="tab"`) switch cleanly with `0.15s cubic-bezier(0.4, 0, 0.2, 1)` transitions.
- **JS & Interaction Mechanics**:
  - Next.js Turbopack app using hardware-accelerated CSS marquees (`transform-gpu`, `will-change-transform`) and `scale-in` / `3D flip` (`matrix3d` Y-axis text reveal at `75%` scroll probe) with zero vertical scroll-pinning.

### 3.3 `linear.app` (Precision Dark-Surface Interface, Forms & Admin/Portal Ergonomics)

- **Why Selected**: Benchmark for precision dark-mode hierarchy, hairline borders, and form/dashboard clarity (directly applicable to `/admin`, `/admin/login`, `/not-found`, and dark Act I cards).
- **Observed Design Tokens (`computed-style-desktop.json`, `design.json`)**:
  - **Root CSS Vars (208 total)**: `--header-height: 72px`, `--header-blur: 20px`, `--page-padding-inline: 24px`, `--page-padding-block: 64px`.
  - **Palette**: Deep obsidian surfaces (`#08090a`), `rgb(247, 248, 248)` crisp off-white primary ink, `rgb(138, 143, 152)` secondary ink, hairline borders `rgba(255, 255, 255, 0.08)` (`#ffffff14` / `#ffffff0f`).
  - **Typography**: `Inter Variable` (`44px / 44px` `fw: 590` `ls: -0.44px` desktop H1; `24px / 31.92px` mobile H1; `32px / 40px` `fw: 590` `ls: -0.16px` H2; `15px / 24px` `fw: 510` H3; `13px / 19.5px` nav buttons).
- **HTML Structure & Chrome Rules**:
  - **Translucent `72px` Header**: `backdrop-filter: blur(20px)`, `border-bottom: 1px solid rgba(255, 255, 255, 0.08)`, compact `32px`-tall nav links & primary CTA (`padding: 0 12px`). Mobile drops to `64px` with logo + `Log in` + `Sign up` + menu button.
  - **Bento / Split Modules**: Equal-height bordered panels separated by `1px` hairlines (`rgba(255,255,255,0.08)`), compact status chips (`New`, `Coming soon`) anchored inside the card flow at top-left, and crisp interactive tabs (`Terminal`, `Preview`, `Issue`, `Chat`, `Code`).
- **JS & Interaction Mechanics**:
  - Next.js app with zero GSAP/Lenis overhead: crisp `0.1s-0.16s cubic-bezier(0.25, 0.46, 0.45, 0.94)` interactive feedback and purposeful CSS keyframe settles (`contentSettle`, `frameSettle`, `composerParallax`, `blink`).

### 3.4 `stripe.com` (Architectural Grid, Multi-Page Cohesion & Typography Discipline)

- **Why Selected**: Benchmark for seamless multi-section architecture, clear `H1 -> H2 -> H3` scale, metrics bar discipline, and zero-drift responsive grids across long pages.
- **Observed Design Tokens (`computed-style-desktop.json`, `design.json`)**:
  - **Palette**: `#ffffff` base, `#f8fafd` raised daylight tint (strikingly close to CAI Lavasa's `--color-day-50: #f7f8fb` and `--color-day-100: #eef1f7`), `#061b31` deep navy ink (matching CAI Lavasa's `--color-ink-dark: #0a1530`), `#e5edf5` hairline divider.
  - **Typography**: `sohne-var` (`48px / 55.2px` `fw: 300` `ls: -0.96px` desktop H1; `34px / 35.02px` mobile H1; `32px / 35.2px` H2; `26px / 29.12px` H3; `14px` nav buttons), `SourceCodePro` mono.
  - **Breakpoints**: `400, 599, 600, 639, 640, 706, 840, 939, 940, 970, 1115, 1263, 1264, 1285, 1295, 1299, 1300, 1609`px.
- **HTML Structure & Chrome Rules**:
  - **Clean Sub-Grid Rhythm**: `76px` desktop / `66px` mobile header; metrics strip (`135+`, `US$1.9tn`, `99.999%`, `200m+`) separated by clean vertical hairline rules; structured 3-column bento cards with crisp top-right directional arrow cues and generous bottom whitespace.
  - **Multi-Page Cohesion**: Every section shares identical horizontal container margins (`104px` on `1440px`), consistent `1px` light border grids, and clear `0.24s-0.3s cubic-bezier(0.25, 1, 0.5, 1)` hover transitions.

---

## 4. Cross-Benchmark Synthesis: What Makes Clean Sites Feel Intentional

Comparing all 12 live benchmarks against CAI Lavasa reveals **6 structural rules**:

1. **Above-the-Fold Discipline (`trioeclipses`, `anthropic`, `linear`, `cosmos`)**: Never stack two competing header/title systems in the hero. Either the header sits minimal (`84px` / `72px`) over a pure focal centerpiece (`trioeclipses`: eclipse disc + circular text + wing links, zero extra `top-20` H1/kicker block) OR the H1 sits directly in flow below the sticky bar (`anthropic`, `linear`, `cosmos`).
2. **Zero Floating Badges Over Artwork (`saursaga`, `cosmos`, `anthropic`)**: Never stamp persistent floating instructional pills (`"Move cursor to reveal"`) on top of portrait photography or overlay corner badges onto clean editorial cards. Interactive hints belong in the caption/control row *below* or *beside* the frame.
3. **Containment of Physics & Experimental Stages (`manulcosta`, `linear`)**: Playful interactive stages (`Matter.js` draggable cards) work best when contained inside a well-bounded stage **without** `ScrollTrigger` `pin: true` hijacking vertical scroll, or with immediate clear switching so cards never overlap headings or leave awkward dead space.
4. **Even Grid Baselines & Consistent Card Rhythm (`cadillacf1`, `anthropic`, `cosmos`)**: Staggered offsets (`md:mt-10 / md:mt-14`) only work on fixed, full-width 4-card editorial spreads (`cadillacf1` drivers). Filtered directories (`TeamPage` with 1-3 items per filter) and small horizontal strips (`TeamPreviewSection`) look cleaner when aligned on a consistent baseline with uniform vertical rhythm.
5. **Single-Source Page Narrative (`thedigitalthird`, `stripe`, `anthropic`)**: Dedicated archive routes (`/newsletter`, `/news`) must not duplicate homepage sections verbatim below their own grid (e.g., `/newsletter` currently shows the issue cards grid AND embeds `<NewsletterSection issues={issues} />` underneath, repeating every issue card).
6. **Subtle Edge Chrome (`lusion`, `saursaga`, `linear`)**: Fixed edge rails (`ScrollProgressRail`), custom cursors (`ObservatoryCursor`), and replay buttons (`SiteFooter`) should only appear where semantically meaningful (e.g., hide `ScrollProgressRail` during `phase === "sky"` intro and on compact non-scroll routes; verify `ObservatoryCursor` never obscures modals/lightboxes or form inputs).

---

## 5. Concrete Adaptation Matrix (Preserving R5 Theme & Animations)

All entries below **preserve** `src/app/globals.css` theme variables (`--color-night-*`, `--color-day-*`, `--color-ink-*`, `--color-gold-*`, `--color-cobalt-500`, `--color-corona`, `--font-sans`, `--font-mono`, `--ease-expo`, `--ease-quint`) and **refine** existing components without recreating motion systems from scratch.

| CAI Lavasa Component / Route | Current Observed Friction | Benchmark Reference | Action | Concrete Adaptation (R5-Compliant) |
|---|---|---|---|---|
| `EclipsePreloader.tsx` (`/` intro) | `bottom-6` bar (`CHRIST University · Centre for AI Lavasa` + `Skip intro`) during `sky` phase floats over WebGL horizon; `ScrollProgressRail` also renders during `sky`. | `trioeclipses.es` | **Refine** | Keep WebGL eclipse shader & 4-phase `intro-phase.ts` intact. Tighten `bottom-6` bar spacing/contrast (`bg-night-950/60` pill restraint for `Skip intro` matching `trioeclipses` subtle header toggle), and suppress `ScrollProgressRail` while `phase === "sky"`. |
| `HeroOrbGoals.tsx` (`/` Stage 1 & Stage 2) | **Floating clutter**: `top-20` absolute `p` + `h1` (`text-base sm:text-lg`) competes with `SiteHeader` (`h-16`) and Stage 2 `stage2TopRef` (`top-20`). `[ ORBIT_COORDS ]` at `-bottom-8` crowds `bottom-8` CTA + email + `Scroll to explore` on `900px` and shorter `768px` viewports. Mobile renders heavy bordered 2x3 boxes + stacked CTA + accordion. | `trioeclipses.es`, `linear.app` | **Keep + Refine + Remove** | **Keep** WebGL-to-DOM pixel-locked disc, `CircularOrbitText`, flanking `HeroWingLink`s, and Stage 2 orbital horizon + 5 `+` hotspots. **Remove** redundant floating `top-20` `p`+`h1` overlap by integrating the institutional identity cleanly into a visually balanced Stage 1 anchor (keep semantic `h1` accessible via `sr-only` or unified bottom-dock / Stage 1 composition matching `trioeclipses.es` clean sky). **Refine** `bottomDockRef` to a single concise primary CTA + scroll cue (remove competing inline `mailto:` link in Stage 1 dock; footer & `/register` already carry it), tighten `[ ORBIT_COORDS ]` gap, calibrate Stage 2 `horizonArcRef` `top` & popover `mb-9` clearance so node `03` (`top: 4%`) popover never collides with `stage2TopRef` (`top-20`), and **refine** mobile quick links to borderless `trioeclipses`-style typographic links separated by hairlines. |
| `SiteHeader.tsx` (All public pages) | `transparentOnTop` relies on `IntersectionObserver` (`threshold: [0.65]`) on `sections[0]` (`min-h-[210dvh]`), causing `atTop` to flip/delay inconsistently while scrolling Stage 1 -> Stage 2; `72-84px` industry standard vs `64px` (`h-16`) feels tight with uppercase nav. | `trioeclipses.es` (`84px`), `anthropic.com` (`84px`), `linear.app` (`72px` blur + hairline) | **Keep + Refine** | **Keep** dual-polar `night`/`day` automatic theme switching (`data-theme`) and `syncWithIntro` reveal. **Refine** `atTop` detection to use scroll position (`window.scrollY < 40` + `data-theme`) alongside `IntersectionObserver` so Stage 2 (`y > 40`) gains a clean `backdrop-blur-md` + `border-ink-light/12` hairline like `linear.app` instead of floating raw text over Stage 2 manifesto. |
| `ScrollProgressRail.tsx` (`/`) | Fixed `right-3 top-[40vh]` bar floats over right margins even during `sky` preloader and on short pages if mounted globally. | `lusion.co` (`20vh` rail inset `22px`), `saursaga.com` | **Refine** | **Keep** `useScroll` + `useSpring` `night`/`day` adaptive rail. **Refine** inset (`right-4` / `16px`) and hide automatically during `introPhase === "sky"` (`useIntroPhase`) so preloader totality remains pure. |
| `ObservatoryCursor.tsx` (Global desktop) | `z-index: 100000` difference ring stays visible and enlarges over open Lightbox (`EventGallerySection`), Team Modal (`CadillacTeamGrid`), and form inputs (`RegistrationForm`). | `trioeclipses.es`, `nyphil.org` | **Refine** | **Keep** dual-layer `mix-blend-mode: difference` RAF-lerped cursor (`globals.css` `.esa-cursor`). **Refine** `onOver` selector check to neutralize/hide dot+ring over `input, textarea, select` and keep clean contrast inside `[role="dialog"]` modals. |
| `KineticManifesto.tsx` (`/` Act I -> Act II dome) | Curved dome transition (`borderTopLeftRadius` / `borderTopRightRadius`) works cleanly, but `KineticText` wraps every word in `overflow-hidden pb-[0.1em]` (vs line-based clips) and `MANIFESTO_FACTS` lacks top hairline separators. | `stateofaidesign.com`, `nyphil.org` | **Keep + Refine** | **Keep** GSAP ScrollTrigger curved dome (`#00001c` -> `#f7f8fb`). **Refine** `MANIFESTO_FACTS` 3-column grid with crisp `stateofaidesign`-style `border-t border-ink-dark/14 pt-6` per column and calibrate `KineticText` stagger/word spacing so multi-line thesis reads effortlessly without jitter. |
| `CommitteesSection.tsx` (`/` Act II) | 7-card bento (`5+4+3` + `3+3+3+3`) mixes 4 surfaces (`night`, `cobalt`, `white`, `tinted`), leaving the 4th card in row 2 (`EVT`, `col-span-3`) on a 12-col grid balanced, while sub-labels (`Roster assignment open`) repeat 7 times on every seeded card before admin assignment. | `anthropic.com/research` (clean capability cards), `linear.app` (hairline bento) | **Keep + Refine** | **Keep** 12-column bento surfaces (`night-950`, `cobalt-500`, `day-white`, `day-100`) and `.btn-sweep` hover sheen. **Refine** empty-roster footer label from repetitive `"Roster assignment open"` on all 7 cards to a concise track tag/CTA (`Explore track ->` or live count when `> 0`) matching `anthropic.com/research` card restraint. |
| `EventGallerySection.tsx` (`/` Act II) | 1) Center column `centerParallaxY` (`[18, -18]`) shifts column 2 vertically relative to cols 1 & 3, making bottom captions ragged. 2) Sliding pill bar (`min-w-max` inside `overflow-x-auto`) lacks resize recalculation and can clip/scroll awkwardly on `390px` mobile. 3) Lightbox controls sit nicely, though `ObservatoryCursor` sits above. | `cosmos.so`, `leonardo.ai` (in-code spec), `stripe.com` | **Keep + Refine** | **Keep** sliding gold pill filter bar, `.ev-thumb` zoom, and Lightbox keyboard navigation (`Esc`, `Left`/`Right`). **Refine** pill bar to add a `ResizeObserver` / `window.resize` listener for `pillStyle` + subtle scroll-fade edge on mobile, and **remove** uneven `centerParallaxY` drift (or bound it cleanly inside card clip / remove vertical misalignment) so all 3 columns share crisp editorial baselines like `cosmos.so`. |
| `FallingNewsSection.tsx` (`/` Act II) | `pin: true` (`end: "+=340"`) stalls desktop scroll briefly while cards pile inside `h-[600px]`, and `Switch to static grid` button floats in the toolbar (`hidden lg:inline-flex`), while mobile shows a plain static grid + separate `All dispatches` button at bottom (`lg:hidden` duplicate of `View full archive` at top!). | `manulcosta.com`, `cadillacf1team.com` | **Keep + Refine + Remove** | **Keep** Matter.js interactive draggable news pile -> 3-column grid morph (`Manul Costa` signature mechanic) and `@cai.christlavasa` sync badges. **Remove** duplicate bottom `All dispatches` button (`lg:hidden`) by keeping a single consistent `View full archive` link across viewports. **Refine** ScrollTrigger morph to scrub **without** `pin: true` scroll-hijacking (or gentler non-blocking scrub from `top 85% -> top 30%`) so cards settle cleanly into the 3-column grid as you scroll down, matching `manulcosta.com`'s non-blocking flow, and preserve the clean `Switch to static grid` accessibility toggle (`manulcosta` `"Pause motion"` pattern). |
| `FacultySketchSection.tsx` (`/` Act II) | Persistent floating badge (`bottom-3 left-3`: `"Move cursor to reveal"` / `"Colour locked · Click to sketch"`) covers portrait bottom-left and misleads touch users on `390px` mobile where pointer hover does not exist. | `saursaga.com` (clean portrait without badge overlay) | **Keep + Refine + Remove** | **Keep** RAF organic SVG `<clipPath>` sketch-to-colour cursor reveal + gold halo + `AnimatePresence` mentor switcher. **Remove** the floating `bottom-3 left-3` badge from inside the portrait frame (mirroring `saursaga.com`'s clean un-badged sketch portrait). **Refine** interaction cue by placing a subtle desktop-only `hidden md:inline-flex` micro-caption or toggle button *below* the portrait (`Click portrait to lock colour`), and default mobile (`hover: none`) cleanly or toggle on tap with clear below-frame label. |
| `TeamPreviewSection.tsx` & `CadillacTeamGrid.tsx` (`/` & `/team`) | Cyclic vertical staggers (`self-end/self-start/self-center` in `TeamPreviewSection`, `md:mt-10/0/14/4` in `CadillacTeamGrid`) create uneven gaps on desktop and broken alignment when filtered to 1-3 members on `/team`. `TeamPage` filter chips omit empty committees (`?committee=T2I` mismatch when `members` only has `Unassigned`/`Faculty`). | `cadillacf1team.com`, `cosmos.so` | **Keep + Refine + Remove** | **Keep** sharp `0px` frames, top-right gold bar sweep, bottom night-navy scrim, `CadillacArrow`, horizontal scroll-snap + `useVelocity` `skewX` progress bar, and member modal. **Remove** erratic vertical stagger offsets (`self-end/start/center` & `md:mt-10/14`) in filtered `/team` grids (or limit gentle 2-step rhythm only when `>= 4` items) so filtered rows align cleanly. **Refine** `/team` filter chips to derive from canonical `committees` + `Faculty`, handling `?committee=<code>` consistently even when a committee currently has 0 members. |
| `NewsletterSection.tsx` & `/newsletter` | On `/newsletter`, `NewsletterArchivePage` renders the 2-col issues grid **and** `<NewsletterSection issues={issues} />` directly beneath it, duplicating every issue card on the same page! Inside `NewsletterSection`, the dark `Join the Centre for AI` card sits stacked inside the newsletter subscribe column, mixing two distinct CTAs. | `thedigitalthird.com` (single clean newsletter band), `anthropic.com` | **Keep + Refine + Remove** | **Keep** `NewsletterSection` subscribe form (`/api/newsletter/subscribe`), honeypot, status feedback, and `btn-sweep` issue cards on `/`. **Refine** `NewsletterSection` props (`showIssues?: boolean`, `showMembershipCard?: boolean`) so `/newsletter` renders **only** the clean subscribe band without duplicating the issue archive list above it, and separate/simplify the membership CTA so `/` doesn't repeat `Join CAI Lavasa` in 4 places (Hero, Committees footer, Newsletter dark card, Header). |
| Subpages (`/news`, `/newsletter`, `/newsletter/[slug]`, `/register`, `/team`, `/not-found`) | Standalone `Back to home` arrow links sit above every `h1`; heading scale jumps inconsistently (`Hero` H1 `18px` vs Subpage H1 `60px`); `/register` and `/team` lack unified top intro rhythm. | `anthropic.com/research`, `stripe.com` | **Refine** | **Keep** `SiteHeader defaultTheme="day"` + `max-w-[1320px]` container + `max-w-[780px]` reader width on `/newsletter/[slug]`. **Refine** top breadcrumb/back-link styling into a consistent eyebrow/breadcrumb slot across all subpages, align `h1` scale (`text-4xl sm:text-5xl`), and ensure mobile padding/filter bars wrap cleanly without horizontal scroll. |
| `/admin/login` & `/admin` | Uses raw hex classes (`#040712`, `#00001c`, `#dfc078`, `#b69143`) and dense un-segmented tab panels across 7 tabs; needs mobile table/form overflow hardening (`390x844`). | `linear.app` (obsidian + hairline + compact 32px controls) | **Refine** | **Keep** existing RBAC tab structure (`attendance`, `registrations`, `news`, `newsletter`, `team`, `photos`, `security`), internal hex exclusion (`tests/design-tokens.test.ts`), and `showDevHint` production guard. **Refine** tab bar wrapping/scroll on `390x844` mobile, unify hairline `1px` card borders (`border-white/10`), and align button/input heights (`36px-40px`) and feedback banners to `linear.app` precision ergonomics. |
| `SiteFooter.tsx` (All pages) | `Replay eclipse intro` button (`onReplayEclipse`) renders only on `/`, creating subtle layout variance on subpages; `14vw` / `10.5vw` `CAI LAVASA` watermark (`text-ink-light/[0.07]`) + `wordmarkY` parallax can clip slightly on short mobile viewports. | `saursaga.com` (clean minimal footer), `thedigitalthird.com` | **Keep + Refine** | **Keep** two-tone crest + emblem lockup, 3-col directory/connect grid, `CAI LAVASA` watermark parallax, and `Replay eclipse intro` on `/`. **Refine** mobile spacing (`pt-12 pb-8`) and clamp watermark scale (`text-[12vw] sm:text-[10vw]`) so it never clips horizontally or vertically at `390x844`. |

---

## 6. Verification Checklist for M3 Plan Synthesis

- [x] **9 §4.1 already-selected inspirations** inspected (`8` live HTTP `200` + `leonardo.ai` Cloudflare `403` documented with exact telemetry and in-code pattern).
- [x] **4 §4.2 net-new clean award-winning websites** scraped live with HTTP `200` (`anthropic.com/research`, `cosmos.so`, `linear.app`, `stripe.com/in`), zero fallbacks required.
- [x] All scratch artifacts (`design.json`, `DESIGN.md`, `computed-style-desktop.json`, `computed-style-mobile.json`, `interaction-notes.json`, `desktop-1440.png`, `mobile-390.png`) stored outside the repo under `C:\Users\honey\.gemini\antigravity\scratch\teamwork_tmp\f4174da7-29a1-46b0-9b23-0f69af31f3b2\design-scrape\`.
- [x] Zero edits made to `src/`, `public/`, `tests/`, `data/`, or config files; zero em-dashes used; zero `globals.css` theme tokens or existing animation primitives altered.
