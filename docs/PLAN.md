# CAI Lavasa — Centre for Artificial Intelligence, CHRIST University Pune Lavasa
## Website Plan v1 (2026-12-10, confirmed same day)
> CONFIRMED by Honey: short name **CAI**, Instagram **@cai.christlavasa**, Drive folder received
> ("Coimbatore photos": 165 entries, 139 usable photos 26–27 Nov 2026, VidyalAI school outreach),
> project root **C:/Code-projects/cei-lavasa**. Reference selected: Adrien Quéchon 2026 (Awwwards nominee,
> Nov 19 2026) for loader/interactive-work choreography, plus Awwwards' horizontal-layout pattern notes;
> original code/copy/assets remain our own. Photo enhancement: agy account is blocked by eligibility; a mild
> local Pillow correction was vision-checked and does not regenerate/alter people.
> Hermes /goal: this plan + docs/MEMORY.md are the standing goal record; the native /goal command still
> needs to be armed on the active Telegram session (see HANDOFF).

## 0. Goal (for Hermes /goal)
Build and launch the official-style, highly animated CEI/CAI Lavasa website: Awwwards-grade interactive landing
inspired by one reference site chosen from awwwards.com, event-photo showcase from Honey's Google Drive,
newsletter section, daily AI news section, Instagram feed (LinkedIn later), and a 3-role admin (Root /
Documentation / Media-Graphics) on Supabase, deployed on Vercel from a GitHub repo. Do not stop until
Honey approves the rendered site. Reviewer agents QA design + security before every deploy claim.

## 1. Reference-site rule (copyright-safe version of "copy 1:1")
- Pick ONE reference on awwwards.com (Honey approves screenshot/link). Copy its LAYOUT, motion choreography,
  type scale and interaction patterns 1:1-style — original code, CEI copy, CEI photos. No copying its assets/text.
- Patterns to steal (techniques, not assets): preloader counter, pinned hero, horizontal gallery scroll,
  clip-path image reveals, oversized display type, marquee, magnetic CTAs, smooth scroll (Lenis), GSAP ScrollTrigger.
- REFERENCE PICK: pending Honey (drop the awwwards link). Until then build on an original structure below.

## 2. Public site (Next.js App Router, SSR/SSG)
Sections in order:
1. Preloader — counter 0-100 + CEI wordmark reveal, skippable, respects reduced-motion.
2. Nav — fixed, minimal: CEI mark, links (Showcase, Events, Newsletter, AI News, Social), Admin login button.
3. Hero (Experience mode) — full-viewport, oversized type "CENTRE FOR ARTIFICIAL INTELLIGENCE / LAVASA",
   pinned with parallax, event photo strip, scroll indicator. Real Drive photos only (no stock filler).
4. Manifesto strip — marquee + short mission text (AI in education, hands-on student chapters, AI ethics,
   faculty FDPs/bootcamps — from the official inauguration record; no invented stats).
5. Showcase / Gallery — horizontal-scroll pinned sequence of past-event photos (Drive), grouped by event,
   lightbox with captions + credit. Fallback grid on mobile/reduced-motion.
6. Upcoming Events — cards fed from Supabase `events` (Media role manages).
7. Newsletter — archive list + single-article view (`newsletters` table, Root/Media publish).
8. Daily AI News — `ai_news` table, auto-filled daily (see §5), date-grouped, source-linked.
9. Social — latest Instagram posts grid (`social_posts`, manual/CSV sync until IG API approval; LinkedIn slot disabled).
10. Footer — contact (mail.lavasa@christuniversity.in is the university's public mail — confirm CEI-specific mail), credits.

## 3. Design system (before components)
- Mode: Experience (showcase) for landing; Operate for admin. Dark rich canvas `#0B0F19` (never pure black),
  60/30/10: dark canvas / zinc surfaces / ONE accent (pick with Honey — default electric lime or Christ blue; NOT purple/blue gradient slop).
- Type: expressive display (e.g. Space Grotesk / Clash via fontshare) + Inter body, `clamp()` fluid headings.
- Motion: GSAP + ScrollTrigger + Lenis; 150-250ms micro-interactions; `prefers-reduced-motion` disables pinning/parallax.
- Mobile: own layout, no horizontal-scroll showcase on small screens, body >=16px, 44px targets, no WebGL.
- Anti-slop: no centred-heading+3-cards, no glassmorphism blobs, no filler copy. Real photos carry the page.

## 4. Admin — 3 roles (Supabase Auth + profiles.role, enforced by RLS, NOT client checks)
| Role | Placeholder login (Honey-specified, CHANGE before public launch) | Powers |
|---|---|---|
| Root | `root` / `password` | Everything: users/roles, newsletters, news, events, gallery, documents, settings |
| Documentation | `documentation` / `password` | Own page: attendance marking, document uploads (PDF/Excel/etc up to 100MB), custom SQL-ish table builder → export PDF/Excel/CSV |
| Media & Graphics | `media` / `password` | Upcoming events CRUD, gallery add/reorder/remove, newsletter drafts |

- Implementation: Supabase Auth users (email-shaped aliases e.g. root@cei.local until real emails given),
  `profiles(user_id, role)`; RLS policies per role; Storage buckets: `documents` (100MB, doc role write),
  `gallery` (images, media role write), `newsletters` assets.
- SECURITY: placeholder passwords are a launch BLOCKER — must rotate + enable email confirm before Vercel public URL announced.
- Attendance: `attendance(event_id, student_name/id, present, marked_by, ts)` + CSV import/export.
- Custom table builder: client-side sheet editor saved to `doc_tables(data jsonb)` → export via SheetJS (Excel) / jsPDF (PDF).

## 5. Daily AI news + Instagram pipelines
- AI news: scheduled job (Vercel Cron or Hermes cron pushing to Supabase via service key server-side only):
  fetch RSS/NewsAPI-style sources, dedupe by URL, insert `ai_news(title,url,source,summary,published_at)`.
  Needs: source list approval + (optional) news API key. Start with curated RSS (no key).
- Instagram: no official public-posts API without app review → Phase 1: Media role pastes post URLs/captions
  (`social_posts`), site renders embed/grid. Phase 2: Graph API once CEI account + Meta app access sorted.
- LinkedIn: slot + table-ready, hidden until account exists.

## 6. Data model (Supabase Postgres)
`profiles, events(id,title,starts_at,venue,description,cover_url,published)`,
`gallery_items(id,event_title,image_url,caption,sort,created_by)`,
`newsletters(id,slug,title,body,published_at,published)`,
`ai_news(id,title,url,source,summary,published_at)`,
`social_posts(id,platform,url,caption,image_url,posted_at)`,
`documents(id,name,storage_path,size,mime,uploaded_by)`,
`attendance(...)`, `doc_tables(id,title,data,created_by)`.

## 7. Build order / phases
P0 Plan (this doc) → P1 Scaffold Next.js+Tailwind+GSAP+Lenis, landing with placeholder-photo slots →
P2 Drive photos in (needs link) + gallery/showcase polish → P3 Supabase schema+RLS+seed placeholder accounts →
P4 Admin UIs (3 roles) → P5 Newsletter + AI news cron + Instagram manual feed →
P6 Reviewer agents (design QA screenshots both widths; RLS/security audit) → P7 GitHub repo → Vercel deploy →
P8 Honey review loops until approved. Password rotation + real photos are launch gates, stated honestly.

## 8. Blockers needing Honey (exact asks, nothing else)
1. Google Drive link (folder of event photos) — or upload zip here.
2. Awwwards reference link to copy choreography from (or say "you pick").
3. Confirm: short name (CEI vs CAI), accent colour, exact Instagram handle.
4. GitHub username/repo visibility + who owns Supabase/Vercel accounts (their logins — never share passwords with me; they create projects, paste only project URL + anon key).
5. Confirmation to replace placeholder `password`s before launch.

## 9. Verification rule
No "done" without: `npm run build` green, rendered screenshots desktop+mobile looked at, RLS tested per role.
