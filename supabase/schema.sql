-- CAI Lavasa — Supabase schema v1
-- Run in Supabase SQL Editor after creating the project. Then create the 3 Auth users
-- (Authentication > Users) root@cei.local / documentation@cei.local / media@cei.local
-- with placeholder password "password" AND rotate before public launch.
-- Profiles rows map auth user -> role; RLS below is the real gate (UI checks are cosmetic).

create table if not exists profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('root','documentation','media')),
  display_name text
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  title text not null, starts_at date, venue text, description text,
  cover_url text, published boolean default false,
  created_by uuid references auth.users(id), created_at timestamptz default now()
);

create table if not exists gallery_items (
  id uuid primary key default gen_random_uuid(),
  event_title text, image_url text not null, caption text,
  published boolean default false,
  sort int default 0, created_by uuid references auth.users(id), created_at timestamptz default now()
);

create table if not exists newsletters (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null, title text not null, issue_label text, excerpt text, body text not null,
  published_at timestamptz, published boolean default false,
  created_by uuid references auth.users(id)
);

-- Columns used by the Admin UI and RLS (safe when re-running on an existing project).
alter table gallery_items add column if not exists published boolean default false;
alter table newsletters add column if not exists issue_label text;
alter table newsletters add column if not exists excerpt text;
alter table social_posts add column if not exists published boolean default false;

create table if not exists ai_news (
  id uuid primary key default gen_random_uuid(),
  title text not null, url text unique not null, source text,
  summary text, published_at timestamptz, created_at timestamptz default now()
);

create table if not exists social_posts (
  id uuid primary key default gen_random_uuid(),
  platform text not null default 'instagram', url text not null,
  caption text, image_url text, posted_at timestamptz,
  published boolean default false
);

create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  name text not null, storage_path text not null, size_bytes bigint,
  mime text, uploaded_by uuid references auth.users(id), created_at timestamptz default now()
);

create table if not exists attendance (
  id uuid primary key default gen_random_uuid(),
  event_title text not null, student text not null, present boolean default true,
  marked_by uuid references auth.users(id), marked_at timestamptz default now()
);

create table if not exists doc_tables (
  id uuid primary key default gen_random_uuid(),
  title text not null, data jsonb not null,
  created_by uuid references auth.users(id), updated_at timestamptz default now()
);

create table if not exists subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null, created_at timestamptz default now()
);
create unique index if not exists subscribers_email_lower_unique on subscribers (lower(email));

-- helpers
create or replace function public.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where user_id = auth.uid()
$$;
revoke all on function public.my_role() from public;
grant execute on function public.my_role() to authenticated;

alter table profiles enable row level security;
alter table events enable row level security;
alter table gallery_items enable row level security;
alter table newsletters enable row level security;
alter table ai_news enable row level security;
alter table social_posts enable row level security;
alter table documents enable row level security;
alter table attendance enable row level security;
alter table doc_tables enable row level security;
alter table subscribers enable row level security;

-- Public visitors only see rows explicitly marked published. Staff drafts are a separate authenticated policy.
create policy "events published read" on events for select to anon, authenticated using (published = true);
create policy "events staff read" on events for select to authenticated using (my_role() in ('root','media'));
create policy "gallery published read" on gallery_items for select to anon, authenticated using (published = true);
create policy "gallery staff read" on gallery_items for select to authenticated using (my_role() in ('root','media'));
create policy "newsletters published read" on newsletters for select to anon, authenticated using (published = true);
create policy "newsletters staff read" on newsletters for select to authenticated using (my_role() in ('root','media'));
create policy "ai_news public read" on ai_news for select to anon, authenticated using (true);
create policy "social published read" on social_posts for select to anon, authenticated using (published = true);
create policy "social staff read" on social_posts for select to authenticated using (my_role() in ('root','media'));

-- writes by role
create policy "events media write" on events for all to authenticated using (my_role() in ('root','media')) with check (my_role() in ('root','media'));
create policy "gallery media write" on gallery_items for all to authenticated using (my_role() in ('root','media')) with check (my_role() in ('root','media'));
create policy "newsletters media write" on newsletters for all to authenticated using (my_role() in ('root','media')) with check (my_role() in ('root','media'));
create policy "social media write" on social_posts for all to authenticated using (my_role() in ('root','media')) with check (my_role() in ('root','media'));
-- Document metadata is owner-scoped for Documentation; Root can administer all document records.
create policy "documents owner read" on documents for select to authenticated using (my_role() = 'root' or (my_role() = 'documentation' and uploaded_by = auth.uid() and (storage.foldername(storage_path))[1] = auth.uid()::text));
create policy "documents owner insert" on documents for insert to authenticated with check (my_role() in ('root','documentation') and uploaded_by = auth.uid() and (storage.foldername(storage_path))[1] = auth.uid()::text);
create policy "documents owner update" on documents for update to authenticated using (my_role() = 'root' or (my_role() = 'documentation' and uploaded_by = auth.uid() and (storage.foldername(storage_path))[1] = auth.uid()::text)) with check (my_role() in ('root','documentation') and (my_role() = 'root' or (uploaded_by = auth.uid() and (storage.foldername(storage_path))[1] = auth.uid()::text)));
create policy "documents owner delete" on documents for delete to authenticated using (my_role() = 'root' or (my_role() = 'documentation' and uploaded_by = auth.uid() and (storage.foldername(storage_path))[1] = auth.uid()::text));
create policy "attendance doc write" on attendance for all to authenticated using (my_role() in ('root','documentation')) with check (my_role() in ('root','documentation'));
create policy "doc_tables doc write" on doc_tables for all to authenticated using (my_role() in ('root','documentation')) with check (my_role() in ('root','documentation'));
create policy "ai_news root write" on ai_news for insert to authenticated with check (my_role() = 'root');
-- Public subscriptions use the server route + Turnstile + server-only service key; no API insert policy is granted.
create policy "subscribers root read" on subscribers for select to authenticated using (my_role() = 'root');
-- Profiles are read-only through the API: users can read only their own row. Role assignment and rotation happen only in the SQL editor or a trusted server-side service-role process, never through anon/authenticated API writes.
create policy "profiles self read" on profiles for select to authenticated using (user_id = auth.uid());

-- Storage buckets + object policies (executable; run with schema):
insert into storage.buckets (id, name, public, file_size_limit) values
  ('documents','documents', false, 104857600),
  ('gallery','gallery', true, 20971520)
on conflict (id) do nothing;

-- documents bucket: private; Root can administer all objects, Documentation can access only objects under its own user folder.
create policy "documents read owner-root" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (public.my_role() = 'root' or (public.my_role() = 'documentation' and auth.uid()::text = (storage.foldername(name))[1])));
create policy "documents write owner-root" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and public.my_role() in ('root','documentation') and auth.uid()::text = (storage.foldername(name))[1]);
create policy "documents update owner-root" on storage.objects for update to authenticated
  using (bucket_id = 'documents' and public.my_role() in ('root','documentation') and (public.my_role() = 'root' or auth.uid()::text = (storage.foldername(name))[1]))
  with check (bucket_id = 'documents' and public.my_role() in ('root','documentation') and (public.my_role() = 'root' or auth.uid()::text = (storage.foldername(name))[1]));
create policy "documents delete owner-root" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and public.my_role() in ('root','documentation') and (public.my_role() = 'root' or auth.uid()::text = (storage.foldername(name))[1]));

-- gallery bucket: public read (bucket is public), media+root write only.
create policy "gallery write media-root" on storage.objects for insert to authenticated
  with check (bucket_id = 'gallery' and public.my_role() in ('root','media'));
create policy "gallery update media-root" on storage.objects for update to authenticated
  using (bucket_id = 'gallery' and public.my_role() in ('root','media'))
  with check (bucket_id = 'gallery' and public.my_role() in ('root','media'));
create policy "gallery delete media-root" on storage.objects for delete to authenticated
  using (bucket_id = 'gallery' and public.my_role() in ('root','media'));

-- Profiles have no write policy through the API by design. Assign/rotate roles only in the Supabase SQL editor (project owner) or a trusted server-side service-role process.
