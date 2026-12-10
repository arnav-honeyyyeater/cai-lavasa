# Deploy — CAI Lavasa (exact steps, Honey does the logins only)

Current state: code committed locally on `master`, lint + build green. No GitHub/Vercel/Supabase
account exists on this machine yet (no `gh`, no Vercel/Supabase CLI, no project keys) — the three
logins below are the only parts Hermes cannot do for you. Never share passwords/keys with Hermes;
paste only public project URLs/anon keys into chat if needed.

## 1. GitHub (create repo + push)

```powershell
winget install --id GitHub.cli
gh auth login        # browser sign-in with YOUR GitHub account
gh repo create cai-lavasa --public --source=. --remote=origin --push
# private instead: gh repo create cai-lavasa --private --source=. --remote=origin --push
```

## 2. Supabase (backend — full detail in docs/SUPABASE.md)

1. supabase.com → New project `cai-lavasa` (region South Asia/Singapore), wait for provisioning.
2. SQL Editor → paste all of `supabase/schema.sql` → Run.
3. Authentication → Users → Add user ×3 (root / documentation / media), strong unique passwords.
4. Insert their UUIDs into `profiles` with roles (SQL in docs/SUPABASE.md step 4).
5. Settings → API → copy Project URL + anon key + service-role key (server-only).

## 3. Vercel (deploy)

1. vercel.com → sign in with GitHub → Add New → Project → import `cai-lavasa`.
2. Framework preset: Next.js (auto-detected). Root directory: repo root.
3. Environment variables (Production):

   | Name | Value source |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase Settings → API |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Settings → API |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase Settings → API (server-only) |
   | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare Turnstile widget |
   | `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile widget (server-only) |
   | `TURNSTILE_HOSTNAME` | your Vercel domain(s), comma-separated |

4. Deploy. Then create the Turnstile widget restricted to the deployed domain if not done yet.
5. Do NOT set `CAI_DEMO_*_PASSWORD` in production — demo sign-in is hard-disabled outside
   development by design; `/admin` unlocks only via Supabase Auth users (step 2).

## 4. Post-deploy checks

- `/` renders hero, calendar (TBA pills until admin publishes), newsletter, live AI news.
- Newsletter signup works (Turnstile + `/api/newsletter` → Supabase `subscribers`).
- `/admin` shows the "not connected" notice until Supabase Auth users exist; after step 2 it
  shows the real sign-in. Rotate demo passwords before announcing the URL (local dev only).

## Intentionally NOT in git

`.env*` (secrets), `redesign-stage/reference-copy/` + `scrape-data/` + `photo-grade/` (reference
mirror and scrape working files, local only), `qa/` screenshots, `node_modules/`, `.next/`.
