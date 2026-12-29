import {
  pgEnum,
  pgTable,
  uuid,
  text,
  boolean,
  timestamp,
  bigint,
  bigserial,
  integer,
  real,
  date,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const adminRoleEnum = pgEnum("admin_role", [
  "root",
  "documentation",
  "newsletter",
]);

export type AdminRole = (typeof adminRoleEnum.enumValues)[number];

export const adminUsers = pgTable("admin_users", {
  id: uuid("id").primaryKey().defaultRandom(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  displayName: text("display_name").notNull(),
  role: adminRoleEnum("role").notNull(),
  passwordHash: text("password_hash").notNull(),
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const adminSessions = pgTable(
  "admin_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("admin_sessions_user_idx").on(t.userId)]
);

export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    identifier: text("identifier").notNull(),
    succeeded: boolean("succeeded").notNull(),
    attemptedAt: timestamp("attempted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("login_attempts_ident_idx").on(t.identifier, t.attemptedAt)]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    actorId: uuid("actor_id").references(() => adminUsers.id, { onDelete: "set null" }),
    actorRole: text("actor_role"),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_logs_created_idx").on(t.createdAt)]
);

export const mediaObjects = pgTable("media_objects", {
  id: uuid("id").primaryKey().defaultRandom(),
  bucket: text("bucket").notNull(), // 'public-media' | 'private-docs'
  objectKey: text("object_key").notNull().unique(),
  originalName: text("original_name").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
  sha256: text("sha256").notNull(),
  uploadedBy: uuid("uploaded_by").references(() => adminUsers.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const siteGoals = pgTable("site_goals", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  anchorX: real("anchor_x").notNull(),
  anchorY: real("anchor_y").notNull(),
  side: text("side").notNull().default("left"), // 'left' | 'right'
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const committees = pgTable("committees", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  subtitle: text("subtitle").notNull(),
  description: text("description").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const newsItems = pgTable(
  "news_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    bodyMarkdown: text("body_markdown"),
    category: text("category").notNull().default("Campus"),
    sourceLabel: text("source_label").notNull().default("CAI Lavasa"),
    sourceType: text("source_type").notNull().default("manual"), // 'manual' | 'instagram'
    instagramPostId: text("instagram_post_id"),
    externalUrl: text("external_url"),
    coverObjectId: uuid("cover_object_id").references(() => mediaObjects.id, {
      onDelete: "set null",
    }),
    staticCoverPath: text("static_cover_path"),
    published: boolean("published").notNull().default(false),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    sortOrder: integer("sort_order").notNull().default(0),
    createdBy: uuid("created_by").references(() => adminUsers.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("news_items_pub_idx").on(t.published, t.sortOrder),
    uniqueIndex("news_items_ig_post_uniq").on(t.instagramPostId),
  ]
);

export const syncState = pgTable("sync_state", {
  key: text("key").primaryKey(),
  lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
  lastStatus: text("last_status").notNull().default("idle"), // 'idle' | 'ok' | 'skipped' | 'error'
  lastMessage: text("last_message"),
  syncedCount: integer("synced_count").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const newsletterIssues = pgTable("newsletter_issues", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  issueLabel: text("issue_label").notNull(),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull(),
  bodyMarkdown: text("body_markdown").notNull(),
  coverObjectId: uuid("cover_object_id").references(() => mediaObjects.id, {
    onDelete: "set null",
  }),
  pdfObjectId: uuid("pdf_object_id").references(() => mediaObjects.id, {
    onDelete: "set null",
  }),
  published: boolean("published").notNull().default(false),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdBy: uuid("created_by").references(() => adminUsers.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const newsletterSubscribers = pgTable(
  "newsletter_subscribers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    subscribedAt: timestamp("subscribed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("newsletter_subscribers_email_lower").on(sql`lower(${t.email})`)]
);

export const events = pgTable("events", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").unique(),
  title: text("title").notNull(),
  eventType: text("event_type").notNull().default("workshop"),
  eventDate: date("event_date"),
  startTime: text("start_time"),
  endTime: text("end_time"),
  venue: text("venue"),
  summary: text("summary").notNull(),
  committeeId: uuid("committee_id").references(() => committees.id, {
    onDelete: "set null",
  }),
  rsvpEnabled: boolean("rsvp_enabled").notNull().default(false),
  maxCapacity: integer("max_capacity"),
  recapMarkdown: text("recap_markdown"),
  slidesUrl: text("slides_url"),
  coverObjectId: uuid("cover_object_id").references(() => mediaObjects.id, {
    onDelete: "set null",
  }),
  staticCoverPath: text("static_cover_path"),
  published: boolean("published").notNull().default(false),
  createdBy: uuid("created_by").references(() => adminUsers.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const eventRsvps = pgTable(
  "event_rsvps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    email: text("email").notNull(),
    registerNumber: text("register_number").notNull().default(""),
    department: text("department").notNull().default(""),
    status: text("status").notNull().default("confirmed"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("event_rsvps_event_email_uniq").on(t.eventId, sql`lower(${t.email})`),
  ]
);

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    problemStatement: text("problem_statement").notNull(),
    committeeId: uuid("committee_id").references(() => committees.id, {
      onDelete: "set null",
    }),
    builders: jsonb("builders").$type<string[]>().notNull().default([]),
    techStack: jsonb("tech_stack").$type<string[]>().notNull().default([]),
    status: text("status").notNull().default("active"),
    githubUrl: text("github_url"),
    demoUrl: text("demo_url"),
    coverObjectId: uuid("cover_object_id").references(() => mediaObjects.id, {
      onDelete: "set null",
    }),
    staticCoverPath: text("static_cover_path"),
    featured: boolean("featured").notNull().default(false),
    published: boolean("published").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdBy: uuid("created_by").references(() => adminUsers.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("projects_pub_idx").on(t.published, t.sortOrder),
    index("projects_committee_idx").on(t.committeeId),
  ]
);

export interface PlaybookStarterPrompt {
  title: string;
  prompt: string;
  toolId?: string;
}

export const departmentPlaybooks = pgTable(
  "department_playbooks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    department: text("department").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    recommendedToolIds: jsonb("recommended_tool_ids").$type<string[]>().notNull().default([]),
    starterPrompts: jsonb("starter_prompts")
      .$type<PlaybookStarterPrompt[]>()
      .notNull()
      .default([]),
    verificationChecklist: jsonb("verification_checklist")
      .$type<string[]>()
      .notNull()
      .default([]),
    published: boolean("published").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdBy: uuid("created_by").references(() => adminUsers.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("department_playbooks_pub_idx").on(t.published, t.sortOrder)]
);

export const eventPhotos = pgTable("event_photos", {
  id: uuid("id").primaryKey().defaultRandom(),
  eventId: uuid("event_id").references(() => events.id, { onDelete: "set null" }),
  objectId: uuid("object_id").references(() => mediaObjects.id, { onDelete: "cascade" }),
  staticPath: text("static_path"),
  caption: text("caption").notNull(),
  tag: text("tag").notNull().default("Session"),
  aspect: text("aspect").notNull().default("landscape"),
  published: boolean("published").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const teamMembers = pgTable("team_members", {
  id: uuid("id").primaryKey().defaultRandom(),
  fullName: text("full_name").notNull(),
  roleTitle: text("role_title").notNull(),
  department: text("department").notNull(),
  committeeId: uuid("committee_id").references(() => committees.id, {
    onDelete: "set null",
  }),
  bio: text("bio"),
  isFacultySpotlight: boolean("is_faculty_spotlight").notNull().default(false),
  sketchObjectId: uuid("sketch_object_id").references(() => mediaObjects.id, {
    onDelete: "set null",
  }),
  colorObjectId: uuid("color_object_id").references(() => mediaObjects.id, {
    onDelete: "set null",
  }),
  staticSketchPath: text("static_sketch_path"),
  staticColorPath: text("static_color_path"),
  linkedinUrl: text("linkedin_url"),
  sortOrder: integer("sort_order").notNull().default(0),
  published: boolean("published").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const attendanceSessions = pgTable("attendance_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  sessionDate: date("session_date").notNull(),
  category: text("category").notNull().default("Meeting"),
  notes: text("notes"),
  isDaily: boolean("is_daily").notNull().default(false),
  createdBy: uuid("created_by").references(() => adminUsers.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const attendanceRecords = pgTable(
  "attendance_records",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => attendanceSessions.id, { onDelete: "cascade" }),
    teamMemberId: uuid("team_member_id").references(() => teamMembers.id, {
      onDelete: "set null",
    }),
    memberName: text("member_name").notNull(),
    registerNumber: text("register_number").notNull().default(""),
    department: text("department").notNull().default(""),
    status: text("status").notNull().default("present"), // 'present' | 'absent' | 'late' | 'excused'
    remarks: text("remarks"),
    markedBy: uuid("marked_by").references(() => adminUsers.id, { onDelete: "set null" }),
    markedAt: timestamp("marked_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("attendance_session_member_uniq").on(
      t.sessionId,
      t.registerNumber,
      t.memberName
    ),
  ]
);

export const registrationSettings = pgTable("registration_settings", {
  id: text("id").primaryKey(),
  isOpen: boolean("is_open").notNull().default(true),
  cycleLabel: text("cycle_label").notNull().default("Membership Intake"),
  interviewDate: date("interview_date"),
  interviewTime: text("interview_time"),
  interviewVenue: text("interview_venue")
    .notNull()
    .default("Block 4, First Floor, Innovation Centre, CHRIST Pune Lavasa"),
  instructions: text("instructions"),
  closedMessage: text("closed_message")
    .notNull()
    .default(
      "Student membership registrations are currently closed. Subscribe to our newsletter for the next intake announcement."
    ),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  updatedBy: uuid("updated_by").references(() => adminUsers.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const memberRegistrations = pgTable(
  "member_registrations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    referenceCode: text("reference_code").notNull().unique(),
    fullName: text("full_name").notNull(),
    email: text("email").notNull(),
    registerNumber: text("register_number").notNull(),
    program: text("program").notNull(),
    yearOfStudy: text("year_of_study").notNull(),
    preferredCommitteeId: uuid("preferred_committee_id").references(() => committees.id, {
      onDelete: "set null",
    }),
    answers: jsonb("answers").$type<Record<string, string>>().notNull().default({}),
    status: text("status").notNull().default("pending"), // 'pending' | 'approved' | 'waitlisted' | 'rejected'
    interviewDate: date("interview_date"),
    interviewTime: text("interview_time"),
    interviewVenue: text("interview_venue"),
    confirmationEmailStatus: text("confirmation_email_status").notNull().default("queued"), // 'sent' | 'queued' | 'failed'
    confirmationEmailError: text("confirmation_email_error"),
    confirmationEmailSentAt: timestamp("confirmation_email_sent_at", { withTimezone: true }),
    reviewedBy: uuid("reviewed_by").references(() => adminUsers.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("member_reg_email_idx").on(sql`lower(${t.email})`),
    index("member_reg_status_idx").on(t.status, t.createdAt),
  ]
);
