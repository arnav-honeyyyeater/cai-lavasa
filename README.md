# CAI Lavasa — Centre for Artificial Intelligence, CHRIST University Pune Lavasa

Official-style animated website for the Centre for Artificial Intelligence (CAI), CHRIST (Deemed to be
University), Pune Lavasa. Instagram: [@cai.christlavasa](https://www.instagram.com/cai.christlavasa/)

## Status
- **Working locally**: landing (animated showcase, events, newsletter, live AI news, Instagram),
  3-role admin in DEMO mode (browser-local storage) — see `docs/HANDOFF.md`.
- **Not yet live**: Supabase not connected (no project/keys provided yet), GitHub repo + Vercel deploy pending
  Honey's account choices. Placeholder admin passwords MUST be rotated before any public launch announcement.

## Run locally
```bash
npm install
npm run dev   # http://localhost:3000  ·  admin at /admin
npm run build # production build check
```

# Demo passwords live only in ignored .env.development.local; never put placeholders in production env.
Admin sign-in is intentionally **disabled in production** until the Supabase Auth client is wired and credentials are provisioned. The demo API requires `NODE_ENV=development` and reads `CAI_DEMO_*_PASSWORD` from local env only. Do not deploy a demo login as authentication.

## Stack
Next.js 16 (App Router) · Tailwind CSS v4 · GSAP + ScrollTrigger · Lenis smooth scroll ·
Supabase (Postgres + Auth + Storage, schema in `supabase/schema.sql`) · Vercel deploy target.

## Docs
- `docs/PLAN.md` — full plan, IA, roles, phases
- `docs/MEMORY.md` — project memory (decisions, photo provenance, blockers) — updated every session
- `docs/HANDOFF.md` — current state + exact next steps for Honey
- `docs/SUPABASE.md` — connect Supabase in 6 steps
- `supabase/schema.sql` — tables + RLS role policies

## Photos
Real Centre event photos selected from Honey's Google Drive folder ("Coimbatore photos", Nov 2026):
139 files reviewed via contact sheet; 20 shipped in `public/photos/full/` (~350 KB each, w1600).
Captions live in `src/lib/content.ts` and are Media-role editable after Supabase.
Note: several photos show school students — confirm consent/permission before promoting widely.
