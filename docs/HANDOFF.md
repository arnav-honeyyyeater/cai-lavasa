# Handoff — CAI Lavasa website

## Run it now (30 seconds)
```bash
cd C:\Code-projects\cei-lavasa
npm run build
npm start
```
Open http://localhost:3000 — admin at /admin (root / documentation / media, password: password).

## Standing goal (paste this in Telegram to arm Hermes' built-in /goal)
```
/goal Build and launch the CAI Lavasa website at C:/Code-projects/cei-lavasa until Honey approves the rendered site: animated landing with real Drive photos, newsletter, daily AI news, Instagram @cai.christlavasa, 3-role admin on Supabase, GitHub repo + Vercel deploy. Keep docs/MEMORY.md updated. Reviewer agents QA before every done claim.
```

## Done (verified locally)
- Plan: docs/PLAN.md · Memory: docs/MEMORY.md · Supabase schema+RLS: supabase/schema.sql
- Landing: preloader, hero, marquee, pinned showcase (20 real photos), events, newsletter + subscribe,
  live AI news (RSS), Instagram grid, footer, lightbox. Mobile stack + reduced-motion respected.
- Admin demo: 3 roles, per-role panels, events publish to homepage, attendance, doc list, table CSV export.

## Honey's 5 inputs to go live (nothing else needed)
1. Supabase: create free project at supabase.com → paste Project URL + anon key here (NOT service key in chat;
   service key goes only into Vercel env later). Or run supabase/schema.sql yourself — steps in docs/SUPABASE.md.
2. GitHub: repo name + public/private + Install GitHub CLI or give go-ahead to use GitHub Desktop. `gh` is not
   installed on this PC. No repo exists yet.
3. Vercel: import the repo (vercel.com/new) — or say so and I'll prepare exact settings; needs your Vercel login.
4. Photos: confirm school/event names for captions + student-photo consent OK to publish.
5. Passwords: approve rotating root/documentation/media off "password" at Supabase launch (launch blocker).

## Known limits (honest)
- Admin data is browser-local until Supabase connected (labelled DEMO MODE in UI).
- Instagram tiles link to the live profile; auto-feed needs Meta Graph API approval (phase 2).
- agy/Nano Banana enhancement of photo 056 was being tested — check public/photos/enhanced/; the shipped
  056.jpg in the showcase is the untouched original unless enhanced file verified smaller/cleaner.
