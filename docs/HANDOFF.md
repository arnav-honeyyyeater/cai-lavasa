# CAI Lavasa Website Handoff Guide

## 1. Local Development

1. Install dependencies:
   ```powershell
   npm install
   ```
2. Start the dev server (uses embedded `pglite://./data/pglite` and `./data/objects` automatically when `DATABASE_URL` is unset):
   ```powershell
   npm run dev
   ```
3. To reset and seed institutional data manually:
   ```powershell
   npx tsx src/db/seed.ts
   ```
4. Default local development admin accounts (password `adminpassword` for all three; override in production via `SEED_*_PASSWORD`):
   - `root` / `adminpassword` (Full RBAC: Registrations, Attendance, News + Instagram Sync, Newsletter + Email Broadcast, Team & Committees, Event Photos, Security)
   - `documentation` / `adminpassword` (RAG Documentation: News Feed + Instagram Sync, Event Photos, Attendance)
   - `newsletter` / `adminpassword` (NLG Newsletter: Newsletter Issues, Email Subscribers, Attendance)

---

## 2. Running the Standalone Production Build Locally

`next.config.ts` compiles with `output: 'standalone'`.

1. Build:
   ```powershell
   npm run build
   ```
2. Copy static assets required by Next.js standalone mode:
   ```powershell
   Copy-Item -Recurse -Force public .next\standalone\public
   New-Item -ItemType Directory -Force .next\standalone\.next | Out-Null
   Copy-Item -Recurse -Force .next\static .next\standalone\.next\static
   ```
3. Launch standalone server (Windows PowerShell 5.1):
   ```powershell
   $env:DATABASE_URL="pglite://C:/Code-projects/cei-lavasa/data/pglite"
   $env:LOCAL_STORAGE_DIR="C:/Code-projects/cei-lavasa/data/objects"
   $env:STORAGE_DRIVER="local"
   $env:COOKIE_SECURE="false"
   $env:PORT="3000"
   $env:HOSTNAME="127.0.0.1"
   node .next\standalone\server.js
   ```
   (Verified healthy at `GET /api/health` returning `200 ok`.)

---

## 3. Production Hosting (Docker Compose + PostgreSQL + S3)

1. Copy `.env.example` to `.env` and set strong secrets:
   - `POSTGRES_PASSWORD`: strong random password
   - `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`: object storage credentials
   - `SEED_ROOT_PASSWORD`, `SEED_DOC_PASSWORD`, `SEED_NL_PASSWORD`: replace `adminpassword` before first production boot
   - `NEXT_PUBLIC_SITE_URL`: canonical `https://...` URL
2. Configure CHRIST CAI email delivery (`src/lib/mailer.ts`):
   - `SMTP_HOST=smtp.gmail.com` (Google Workspace SMTP relay)
   - `SMTP_PORT=465`
   - `SMTP_USER=ai.lavasa@christuniversity.in`
   - `SMTP_PASS=<app-password-for-ai.lavasa@christuniversity.in>`
   - `SMTP_FROM="Centre for AI, CHRIST Lavasa <ai.lavasa@christuniversity.in>"`
   *(While `SMTP_PASS` is unset, `src/lib/mailer.ts` safely logs and records emails as `queued` instead of failing API requests.)*
3. Configure optional Instagram Auto-Sync (`src/lib/instagram-sync.ts`):
   - Set either `INSTAGRAM_ACCESS_TOKEN` (+ optional `INSTAGRAM_USER_ID`) for Meta Graph API sync, or `INSTAGRAM_FEED_URL` for a JSON feed bridge.
   - Set `CRON_SECRET` and schedule a periodic GET/POST to `/api/cron/instagram-sync` with `Authorization: Bearer <CRON_SECRET>`.
4. Start the full stack:
   ```bash
   docker compose up -d --build
   ```

---

## 4. Verification Commands

Run these checks before every deployment or PR merge:
- `npm run lint`: ESLint cleanly checks React, TypeScript, and Next.js rules (`0` warnings/errors).
- `npm run typecheck`: `tsc --noEmit` strictly type-checks all app routes, Drizzle schema, and components.
- `npm test`: Runs the Vitest suite (`24/24` tests across 7 files: `design-tokens`, `constellation`, `intro-phase`, `security`, `registration-mailer`, `rbac`, `instagram-sync`).
- `npm run build`: Builds the full production Next.js standalone bundle (24 static/dynamic routes).

---

## 5. Pre-Launch Checklist (User Action Required)

1. **Supply CHRIST Email Password**: Add `SMTP_PASS` for `ai.lavasa@christuniversity.in` to `.env` so registration confirmations (`/register`), newsletter welcome emails (`/api/newsletter/subscribe`), and admin newsletter broadcasts (`/admin -> Newsletter -> Email Subscribers`) send live mail instead of queuing.
2. **Assign Student Committees in `/admin`**: All 12 seeded student members start `Unassigned` by design. Sign in to `/admin` (`root` / `adminpassword`) -> `Team & Faculty` and select a committee (`T2I`, `NPU`, `AGI`, `NLG`, `FIN`, `RAG`, `EVT`) for each student.
3. **Upload Student Portraits**: Replace constellation monograms for the 12 student members via `/admin -> Team & Faculty -> Upload Portrait`.
4. **Add Custom Registration Questions**: Future screening fields can be added to `src/components/register/RegistrationForm.tsx` and validated into the existing `member_registrations.answers` JSONB column without DB schema migrations.
5. **Confirm Media Consent**: Verify student/minor consent clearance on Coimbatore VidyalAI outreach photographs in `public/photos/cinematic/`.
6. **Connect Live Instagram Token**: Supply `INSTAGRAM_ACCESS_TOKEN` or `INSTAGRAM_FEED_URL` in `.env` and trigger `/admin -> News Feed -> Sync Instagram Now` (or cron `/api/cron/instagram-sync`) for live auto-updates from `@cai.christlavasa`.
7. **Rotate Admin Passwords**: Set `SEED_ROOT_PASSWORD`, `SEED_DOC_PASSWORD`, and `SEED_NL_PASSWORD` in production `.env`.
