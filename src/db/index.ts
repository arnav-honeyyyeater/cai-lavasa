import fs from "fs";
import path from "path";
import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import * as schema from "./schema";

export type AppDb = NodePgDatabase<typeof schema>;

type GlobalDbCache = {
  db?: AppDb;
  pool?: Pool;
  pglite?: PGlite;
  ready?: Promise<void>;
};

const g = globalThis as unknown as { __caiDb?: GlobalDbCache };
if (!g.__caiDb) g.__caiDb = {};

const BOOTSTRAP_SQL = `
DO $$ BEGIN
  CREATE TYPE admin_role AS ENUM ('root', 'documentation', 'newsletter');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  role admin_role NOT NULL,
  password_hash TEXT NOT NULL,
  must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  ip_address TEXT,
  user_agent TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS admin_sessions_user_idx ON admin_sessions (user_id);

CREATE TABLE IF NOT EXISTS login_attempts (
  id BIGSERIAL PRIMARY KEY,
  identifier TEXT NOT NULL,
  succeeded BOOLEAN NOT NULL,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS login_attempts_ident_idx ON login_attempts (identifier, attempted_at);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  actor_id UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  actor_role TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS audit_logs_created_idx ON audit_logs (created_at);

CREATE TABLE IF NOT EXISTS media_objects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket TEXT NOT NULL,
  object_key TEXT NOT NULL UNIQUE,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL,
  sha256 TEXT NOT NULL,
  uploaded_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  anchor_x REAL NOT NULL,
  anchor_y REAL NOT NULL,
  side TEXT NOT NULL DEFAULT 'left',
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS committees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  description TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS news_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  body_markdown TEXT,
  category TEXT NOT NULL DEFAULT 'Campus',
  source_label TEXT NOT NULL DEFAULT 'CAI Lavasa',
  source_type TEXT NOT NULL DEFAULT 'manual',
  instagram_post_id TEXT,
  external_url TEXT,
  cover_object_id UUID REFERENCES media_objects(id) ON DELETE SET NULL,
  static_cover_path TEXT,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE news_items ADD COLUMN IF NOT EXISTS body_markdown TEXT;
ALTER TABLE news_items ADD COLUMN IF NOT EXISTS source_type TEXT NOT NULL DEFAULT 'manual';
ALTER TABLE news_items ADD COLUMN IF NOT EXISTS instagram_post_id TEXT;
ALTER TABLE news_items ADD COLUMN IF NOT EXISTS static_cover_path TEXT;
CREATE INDEX IF NOT EXISTS news_items_pub_idx ON news_items (published, sort_order);
CREATE UNIQUE INDEX IF NOT EXISTS news_items_ig_post_uniq ON news_items (instagram_post_id);

CREATE TABLE IF NOT EXISTS sync_state (
  key TEXT PRIMARY KEY,
  last_synced_at TIMESTAMPTZ,
  last_status TEXT NOT NULL DEFAULT 'idle',
  last_message TEXT,
  synced_count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS newsletter_issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  issue_label TEXT NOT NULL,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  body_markdown TEXT NOT NULL,
  cover_object_id UUID REFERENCES media_objects(id) ON DELETE SET NULL,
  pdf_object_id UUID REFERENCES media_objects(id) ON DELETE SET NULL,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS newsletter_subscribers_email_lower ON newsletter_subscribers (LOWER(email));

CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE,
  title TEXT NOT NULL,
  event_type TEXT NOT NULL DEFAULT 'workshop',
  event_date DATE,
  start_time TEXT,
  end_time TEXT,
  venue TEXT,
  summary TEXT NOT NULL,
  committee_id UUID REFERENCES committees(id) ON DELETE SET NULL,
  rsvp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  max_capacity INTEGER,
  recap_markdown TEXT,
  slides_url TEXT,
  cover_object_id UUID REFERENCES media_objects(id) ON DELETE SET NULL,
  static_cover_path TEXT,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE events ADD COLUMN IF NOT EXISTS slug TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS event_type TEXT NOT NULL DEFAULT 'workshop';
ALTER TABLE events ADD COLUMN IF NOT EXISTS start_time TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS end_time TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS committee_id UUID REFERENCES committees(id) ON DELETE SET NULL;
ALTER TABLE events ADD COLUMN IF NOT EXISTS rsvp_enabled BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE events ADD COLUMN IF NOT EXISTS max_capacity INTEGER;
ALTER TABLE events ADD COLUMN IF NOT EXISTS recap_markdown TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS slides_url TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS cover_object_id UUID REFERENCES media_objects(id) ON DELETE SET NULL;
ALTER TABLE events ADD COLUMN IF NOT EXISTS static_cover_path TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE UNIQUE INDEX IF NOT EXISTS events_slug_unique ON events (slug);

CREATE TABLE IF NOT EXISTS event_rsvps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  register_number TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'confirmed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS event_rsvps_event_email_uniq ON event_rsvps (event_id, LOWER(email));

CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  problem_statement TEXT NOT NULL,
  committee_id UUID REFERENCES committees(id) ON DELETE SET NULL,
  builders JSONB NOT NULL DEFAULT '[]'::jsonb,
  tech_stack JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'active',
  github_url TEXT,
  demo_url TEXT,
  cover_object_id UUID REFERENCES media_objects(id) ON DELETE SET NULL,
  static_cover_path TEXT,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS projects_pub_idx ON projects (published, sort_order);
CREATE INDEX IF NOT EXISTS projects_committee_idx ON projects (committee_id);

CREATE TABLE IF NOT EXISTS department_playbooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  department TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  recommended_tool_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  starter_prompts JSONB NOT NULL DEFAULT '[]'::jsonb,
  verification_checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS department_playbooks_pub_idx ON department_playbooks (published, sort_order);

CREATE TABLE IF NOT EXISTS event_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  object_id UUID REFERENCES media_objects(id) ON DELETE CASCADE,
  static_path TEXT,
  caption TEXT NOT NULL,
  tag TEXT NOT NULL DEFAULT 'Session',
  aspect TEXT NOT NULL DEFAULT 'landscape',
  published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  role_title TEXT NOT NULL,
  department TEXT NOT NULL,
  committee_id UUID REFERENCES committees(id) ON DELETE SET NULL,
  bio TEXT,
  is_faculty_spotlight BOOLEAN NOT NULL DEFAULT FALSE,
  sketch_object_id UUID REFERENCES media_objects(id) ON DELETE SET NULL,
  color_object_id UUID REFERENCES media_objects(id) ON DELETE SET NULL,
  static_sketch_path TEXT,
  static_color_path TEXT,
  linkedin_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS committee_id UUID REFERENCES committees(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS attendance_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  session_date DATE NOT NULL,
  category TEXT NOT NULL DEFAULT 'Meeting',
  notes TEXT,
  is_daily BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE attendance_sessions ADD COLUMN IF NOT EXISTS is_daily BOOLEAN NOT NULL DEFAULT FALSE;
CREATE UNIQUE INDEX IF NOT EXISTS attendance_daily_date_uniq
  ON attendance_sessions (session_date) WHERE is_daily = TRUE;

CREATE TABLE IF NOT EXISTS attendance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES attendance_sessions(id) ON DELETE CASCADE,
  team_member_id UUID REFERENCES team_members(id) ON DELETE SET NULL,
  member_name TEXT NOT NULL,
  register_number TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'present',
  remarks TEXT,
  marked_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  marked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE attendance_records ADD COLUMN IF NOT EXISTS team_member_id UUID REFERENCES team_members(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS attendance_session_member_uniq
  ON attendance_records (session_id, register_number, member_name);

CREATE TABLE IF NOT EXISTS registration_settings (
  id TEXT PRIMARY KEY,
  is_open BOOLEAN NOT NULL DEFAULT TRUE,
  cycle_label TEXT NOT NULL DEFAULT 'Membership Intake',
  interview_date DATE,
  interview_time TEXT,
  interview_venue TEXT NOT NULL DEFAULT 'Block 4, First Floor, Innovation Centre, CHRIST Pune Lavasa',
  instructions TEXT,
  closed_message TEXT NOT NULL DEFAULT 'Student membership registrations are currently closed. Subscribe to our newsletter for the next intake announcement.',
  published_at TIMESTAMPTZ,
  updated_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS member_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  register_number TEXT NOT NULL,
  program TEXT NOT NULL,
  year_of_study TEXT NOT NULL,
  preferred_committee_id UUID REFERENCES committees(id) ON DELETE SET NULL,
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending',
  interview_date DATE,
  interview_time TEXT,
  interview_venue TEXT,
  confirmation_email_status TEXT NOT NULL DEFAULT 'queued',
  confirmation_email_error TEXT,
  confirmation_email_sent_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE member_registrations ADD COLUMN IF NOT EXISTS interview_date DATE;
ALTER TABLE member_registrations ADD COLUMN IF NOT EXISTS interview_time TEXT;
ALTER TABLE member_registrations ADD COLUMN IF NOT EXISTS interview_venue TEXT;
ALTER TABLE member_registrations ADD COLUMN IF NOT EXISTS confirmation_email_error TEXT;
ALTER TABLE member_registrations ADD COLUMN IF NOT EXISTS confirmation_email_sent_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS member_reg_email_idx ON member_registrations (LOWER(email));
CREATE INDEX IF NOT EXISTS member_reg_status_idx ON member_registrations (status, created_at);
`;

function resolveConnectionUrl(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (url) return url;
  if (process.env.NODE_ENV === "production") {
    throw new Error("DATABASE_URL is required in production.");
  }
  return "pglite://./data/pglite";
}

export function getDb(): AppDb {
  const cache = g.__caiDb!;
  if (cache.db) return cache.db;

  const url = resolveConnectionUrl();
  if (url.startsWith("pglite://")) {
    // shortcut: in-process PostgreSQL (PGlite) for local dev/tests when Docker Postgres is offline; use postgresql:// in production.
    const rawTarget = url.slice("pglite://".length);
    const dataDir =
      rawTarget === "memory"
        ? undefined
        : path.resolve(/*turbopackIgnore: true*/ process.cwd(), rawTarget);
    if (dataDir) fs.mkdirSync(dataDir, { recursive: true });
    const client = new PGlite(dataDir);
    cache.pglite = client;
    cache.db = drizzlePglite(client, { schema }) as unknown as AppDb;
    return cache.db;
  }

  const pool = new Pool({
    connectionString: url,
    max: 15,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });
  cache.pool = pool;
  cache.db = drizzlePg(pool, { schema });
  return cache.db;
}

export async function ensureSchema(): Promise<void> {
  const cache = g.__caiDb!;
  if (cache.ready) return cache.ready;
  cache.ready = (async () => {
    getDb();
    if (cache.pglite) {
      await cache.pglite.exec(BOOTSTRAP_SQL);
    } else if (cache.pool) {
      await cache.pool.query(BOOTSTRAP_SQL);
    }
  })();
  return cache.ready;
}

export async function resetDbForTests(): Promise<void> {
  const cache = g.__caiDb!;
  if (cache.pglite) {
    await cache.pglite.close();
  }
  if (cache.pool) {
    await cache.pool.end();
  }
  cache.db = undefined;
  cache.pglite = undefined;
  cache.pool = undefined;
  cache.ready = undefined;
}
