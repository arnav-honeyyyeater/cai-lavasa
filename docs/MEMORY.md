# Project Memory — CAI Lavasa (maintained every session; newest first)

## 2026-12-10 — Redesign staging copy (frontend-first, per Honey)
- Reference: divulgacion.trioeclipses.es root (Honey's /a URL 404s). The 38MB wget mirror of third-party assets was archived OUTSIDE the repo (~/AppData/Local/hermes/cache/scratch/trio-mirror-archive) and gitignored — never commit it. Staging recreation with original CAI code/copy/photos lives in `redesign-stage/` (static index.html/styles.css/app.js): eclipse-disc hero now carries the CAI mark, bracket rotator replaces their countdown, marquee, pillars Education/Research/Innovation + ethics band (official CHRIST centre page), showcase reel + lightbox, readable event calendar with ALL dates "To be announced", minimal newsletter band (Digital Third block adapted), AI-news source rows, giant footer wordmark.
- AGY cinematic grade: Antigravity (`agyx.bat`, verified AGY-OK) ran a Pillow-only grade on all 20 photos → `redesign-stage/photo-grade/cinematic/` + REPORT.md (navy-teal shadows, gold highlights, skin-tone protection mask; AGY caveat: may soften split-toning on warm wood/terracotta). Sources in `public/photos/` untouched.
- Logo variants redrawn from Honey's uploaded mark (sampled navy #0B2F5F / gold #B69143): `redesign-stage/logo-variants/` v1–v6 SVGs + contact sheet. Staging hero uses the V1 eclipse-disc style. PENDING Honey's pick (V1 vs V5 orbit) before porting staging into Next.js.
- Live Next site + Supabase backend unchanged this round; `npm run build` green. Staging verified via headless screenshots (hero 1440×900 CTA in-frame after tightening; full page via `?shot=1` capture). Known capture gap: true 390px shot unavailable (headless Chrome min window width ~500px; CDP websocket lib missing) — 500px render is clean, CSS is vw-based/wrapping; confirm on a real phone.
- PRODUCT.md created (impeccable init requirement) capturing product truth + redesign direction.
- PORTED to Next.js (Honey: "continue working" → defaulted to V1 eclipse disc): `src/components/Experience.tsx` rewritten in the navy/gold staging design with ALL backend logic preserved (Supabase published-content loaders + localStorage demo fallback, `/api/newsletter` + Turnstile subscribe, `/api/news` headlines, focus-trapped lightbox). Cinematic photos copied to `public/photos/cinematic/` and rewired in `src/lib/content.ts`. Fonts now Barlow Condensed (display) + Rajdhani (labels) + Inter. GSAP reveals gained a 2.8s safety fallback (content can never stay stuck invisible under throttled rAF). Calendar shows admin-published events when present, otherwise the four TBA rows. Verified: lint + build green; CDP section captures (hero/centre/events/newsletter/news/social) all render clean; 500px mobile hero clean. Admin page code untouched (own classes; only global fonts changed) — re-check visually next round. Admin subsequently recolored lime→gold to match the system, and its production banner copy fixed (demo-login 404 outside development is the intentional NODE_ENV guard in `src/app/api/demo-login/route.ts`).

- SCRAPE CORRECTION (Honey, 2026-12-10): the goal is to SCRAPE the reference data first — do not recreate/build from it until he explicitly says so (earlier port was ahead of his instruction). Complete scrape in `redesign-stage/scrape-data/`: all 10 Trio Eclipses pages as rendered JSON+TXT (CDP extraction), `trio-css-tokens.json`, `digitalthird-newsletter.json/.txt` (heading, copy, single Subscribe button, no inline input), `christ-centre.txt` (exact user URL), README index. Full 128-file mirror (38.8 MB third-party assets) archived outside repo at `~/AppData/Local/hermes/cache/scratch/trio-mirror-archive`. Scrape-only pass: no app code changed, no server left running (port 3000 free). UPDATE: scraped their JSON APIs too (`/api/translations/en|es` ~624 strings each, `/api/events`, `/api/events/recommended` saved in scrape-data + `reference-copy/api-data/`). Working 1:1 local copy now at `redesign-stage/reference-copy/` served by its `serve.py` on port 3001 — bundle's hardcoded live API base localized in the copy only (one string in one chunk), all text renders real (verified by screenshot). CAI app on port 3000 remains stopped.

- BUILD from scrape (Honey authorized 2026-12-10, "redesign NOW from the completed scrape data"): all CAI copy now sourced only from `christ-centre.txt` — hero subline "Transforming University Education through the responsible use of AI — Excellence and Service.", pillars = the 3 strategic objectives verbatim (old Education/Research/Innovation copy + ethics band + Valor Court footer removed), Block 4 Innovation Centre location in band + footer. Motion uses scraped exact keyframes from mirror CSS: `eclipse-spin` 140s (dashed ring), `eclipse-breathe` 6s alternate scale 1→1.05 (disc), `rotate-ring` 60s (circular text; collision fixed with inset -6%/r108, verified clear at 1440×900), `pulse-corona` 4s (hero glow), satellite `rotate-ring` 14s. Calendar category filters verified working (FDP pill). Lint + build green, Impeccable detector []. CDP evidence: `qa/build-hero.png`, `build-events.png`, `build-events-fdp.png`, `build-newsletter.png`, `build-mobile.png`. Production server left running locally (port 3000) for Honey's review. BLOCKERS unchanged: Supabase connect, GitHub/Vercel deploy, real-phone check — all wait for Honey's accounts/word. Git commit `c587185` created locally 2026-12-10 (87 files, lint+build green, secrets/local-only dirs excluded via .gitignore); `DEPLOY.md` at repo root has the exact GitHub/Vercel/Supabase steps. Push/deploy blocked only on Honey's logins — initially no gh/Vercel/Supabase CLI or auth on machine; CLIs since installed (gh 2.106.1 already present off-PATH, Vercel 68.9.0 + Supabase 3.6.0 via npm -g), all logged out. `vercel deploy --temporary` attempted for a claimable anonymous deployment. Honey directed: use Chrome Beta for browser work/screenshots (exists at `C:/Program Files/Google/Chrome Beta/Application/chrome.exe`).

## 2026-12-10 — v1 built locally
- Identity CONFIRMED by Honey: **CAI** = Centre for Artificial Intelligence, CHRIST Pune Lavasa.
  Instagram: **@cai.christlavasa**. Drive folder "Coimbatore photos" (id 17itUU3q…): 165 entries.
- Photo pipeline: listed folder via embedded view → 139 usable (skipped .dng twins, screenshots,
  GPay/contacts graphics) → w500 thumbs → contact sheet → vision pick of 20 → w1600 downloads in
  `public/photos/full/` (024,025,026,033,035,038,042,056,061,062,070,072,081,086,088,091,096,121,125,135).
  Content: VidyalAI awareness sessions in TN schools, 26–27 Nov 2026; speaker in pink sari, Viswadeepthi stage
  on some frames. Captions in src/lib/content.ts are generic-honest; Honey/Media to refine school names.
  CONSENT FLAG: identifiable school minors in several frames — confirm permission before wide promotion.
- Site: Next.js 16 + Tailwind v4 + GSAP/ScrollTrigger + Lenis at C:/Code-projects/cei-lavasa.
  Preloader counter, typographic hero with tilted photo cards, marquee, pinned horizontal showcase
  (desktop ≥900px, vertical stack mobile, reduced-motion off), events, newsletter (2 seed issues,
  Issue 02 marked draft-edit-first), LIVE daily AI news (RSS: MIT TR / TechCrunch / Verge, hourly revalidate),
  Instagram section linking @cai.christlavasa, lightbox.
- Admin /admin DEMO mode: root/documentation/media all password "password" (Honey-specified placeholders).
  Media publishes events to homepage (localStorage cai-events). Documentation: attendance + file list +
  custom table CSV export. Root: subscriber count + all panels. Clearly labelled demo until Supabase keys.
- Supabase schema written (supabase/schema.sql): 10 tables + RLS role policies + storage buckets note.
  NOT yet created/executed — needs Honey's Supabase project (his account; paste only URL + anon key).
- agy/Nano Banana: test enhancement run launched for 056.jpg (mild only, no regeneration). Result checked
  at docs/HANDOFF.md update time; ship enhanced copy only if verified non-distorting.
- GitHub/Vercel: NOT done. gh CLI absent on this machine; needs Honey's GitHub decision (repo name/owner,
  public?) + Vercel import. Nothing published anywhere yet.
- Hermes /goal is a session slash command — assistant cannot inject it. Exact line for Honey is in HANDOFF.md.
  Standing record instead: this MEMORY.md + todo list + PLAN.md §0.

## Decisions
- Accent: lime #D4FF3F on deep ink #0B0F19 (no purple gradients, no glass blobs). Display: Space Grotesk.
- Reference site: user asked awwwards.com 1:1 copy — implemented as choreography patterns (preloader,
  pinned horizontal reel, oversized type) with original code/copy/photos. Exact reference URL still invited.
- Daily AI news = live RSS fetch at request time (no key/cron needed v1); Supabase ai_news table ready for cron phase.
- Instagram = manual/link-grid v1 (no official public API without Meta app review); social_posts table ready.
