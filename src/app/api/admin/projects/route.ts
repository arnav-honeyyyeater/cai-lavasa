import { NextRequest, NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { committees, projects } from "@/db/schema";
import {
  getClientIp,
  requireApiRole,
  sanitizeExternalUrl,
  writeAuditLog,
} from "@/lib/security";
import { verifyPublicMediaId } from "@/lib/media-guard";

function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

const optionalUuid = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z.string().uuid().nullable().optional()
);

const createProjectSchema = z.object({
  title: z.string().trim().min(3).max(160),
  slug: z.string().trim().max(120).optional().nullable(),
  summary: z.string().trim().min(10).max(500),
  problemStatement: z.string().trim().min(10).max(2000),
  committeeId: optionalUuid,
  builders: z.array(z.string().trim().min(1).max(120)).max(20).default([]),
  techStack: z.array(z.string().trim().min(1).max(60)).max(25).default([]),
  status: z.enum(["active", "completed", "research"]).default("active"),
  githubUrl: z.string().trim().max(400).optional().nullable(),
  demoUrl: z.string().trim().max(400).optional().nullable(),
  coverObjectId: optionalUuid,
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  await ensureInitialized();
  const db = getDb();

  const rows = await db
    .select({
      id: projects.id,
      slug: projects.slug,
      title: projects.title,
      summary: projects.summary,
      problemStatement: projects.problemStatement,
      committeeId: projects.committeeId,
      committeeCode: committees.code,
      committeeName: committees.name,
      builders: projects.builders,
      techStack: projects.techStack,
      status: projects.status,
      githubUrl: projects.githubUrl,
      demoUrl: projects.demoUrl,
      coverObjectId: projects.coverObjectId,
      staticCoverPath: projects.staticCoverPath,
      featured: projects.featured,
      published: projects.published,
      sortOrder: projects.sortOrder,
      createdAt: projects.createdAt,
      updatedAt: projects.updatedAt,
    })
    .from(projects)
    .leftJoin(committees, eq(projects.committeeId, committees.id))
    .orderBy(desc(projects.featured), asc(projects.sortOrder), desc(projects.createdAt));

  return NextResponse.json({ projects: rows });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  const parsed = createProjectSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid project payload." },
      { status: 400 }
    );
  }

  const slug = normalizeSlug(
    parsed.data.slug && parsed.data.slug.trim()
      ? parsed.data.slug
      : parsed.data.title
  );
  if (slug.length < 2) {
    return NextResponse.json(
      { error: "Project slug must contain at least 2 alphanumeric characters." },
      { status: 400 }
    );
  }

  const coverErr = await verifyPublicMediaId(parsed.data.coverObjectId, "image");
  if (coverErr) return NextResponse.json({ error: coverErr }, { status: 400 });

  await ensureInitialized();
  const db = getDb();

  const [existingSlug] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.slug, slug))
    .limit(1);
  if (existingSlug) {
    return NextResponse.json(
      { error: "A project with this slug already exists." },
      { status: 409 }
    );
  }

  const committeeId = parsed.data.committeeId ?? null;
  if (committeeId) {
    const [committee] = await db
      .select({ id: committees.id })
      .from(committees)
      .where(eq(committees.id, committeeId))
      .limit(1);
    if (!committee) {
      return NextResponse.json({ error: "Invalid committee ID." }, { status: 400 });
    }
  }

  const [created] = await db
    .insert(projects)
    .values({
      slug,
      title: parsed.data.title,
      summary: parsed.data.summary,
      problemStatement: parsed.data.problemStatement,
      committeeId,
      builders: parsed.data.builders,
      techStack: parsed.data.techStack,
      status: parsed.data.status,
      githubUrl: sanitizeExternalUrl(parsed.data.githubUrl),
      demoUrl: sanitizeExternalUrl(parsed.data.demoUrl),
      coverObjectId: parsed.data.coverObjectId ?? null,
      featured: parsed.data.featured,
      published: parsed.data.published,
      sortOrder: parsed.data.sortOrder,
      createdBy: auth.user.id,
    })
    .returning();

  await writeAuditLog({
    actor: auth.user,
    action: "project.create",
    entityType: "project",
    entityId: created.id,
    metadata: { title: created.title, slug: created.slug, published: created.published },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ project: created }, { status: 201 });
}
