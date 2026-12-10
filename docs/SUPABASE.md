# Connect Supabase (6 steps, ~10 min, Honey's free account)

1. supabase.com → New project (name: cai-lavasa, region: South Asia / Singapore). Wait for provisioning.
2. SQL Editor → paste all of `supabase/schema.sql` → Run. (Creates tables, RLS, role policies.)
3. Authentication → Users → Add user ×3 using the real CAI-controlled email addresses for root, documentation and media. Use strong unique passwords and enable email confirmation or manually confirm each account.
4. Copy each Auth user UUID and add its role mapping in SQL Editor:
   `insert into profiles (user_id, role) values ('<root-uuid>','root'), ('<documentation-uuid>','documentation'), ('<media-uuid>','media');`
5. Storage: the schema creates a private `documents` bucket (100 MiB/file) and public `gallery` bucket. Documents are owner-scoped: a Documentation account can access only files under its own user folder; Root can administer all document objects. Media/Root can manage gallery objects.
6. Settings → API: copy Project URL + anon key → put in `.env.local` (see .env.example) and in Vercel env vars. Set `SUPABASE_SERVICE_ROLE_KEY` on the server only; the protected newsletter route needs it, but it is never sent to the browser.
7. Create a Cloudflare Turnstile widget restricted to your deployment domain(s). Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, and the matching `TURNSTILE_HOSTNAME` in local/Vercel env. Public signup uses Turnstile + `/api/newsletter`; the anonymous Supabase role cannot insert directly. Configure this before enabling newsletter signups publicly.
8. Profiles are read-only through the API. The SQL in step 4 is the only way roles are assigned; there is intentionally no API write policy for `profiles`, so a signed-in account cannot promote itself or another account.

Rotate all three passwords to strong unique ones BEFORE announcing the public URL.
Then tell Hermes "supabase connected" — admin auth/storage wiring switches from demo to Supabase Auth + RLS.
