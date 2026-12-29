import { NextRequest, NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { committees, projects } from "@/db/schema";
import {
  getClientIp,
  isValidUuid,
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

const patchProjectSchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  slug: z.string().trim().max(120).optional(),
  summary: z.string().trim().min(10).max(500).optional(),
  problemStatement: z.string().trim().min(10).max(2000).optional(),
  committeeId: optionalUuid,
  builders: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
  techStack: z.array(z.string().trim().min(1).max(60)).max(25).optional(),
  status: z.enum(["active", "completed", "research"]).optional(),
  githubUrl: z.string().trim().max(400).optional().nullable(),
  demoUrl: z.string().trim().max(400).optional().nullable(),
  coverObjectId: optionalUuid,
  featured: z.boolean().optional(),
  published: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid project ID." }, { status: 400 });
  }

  const parsed = patchProjectSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid project update payload." },
      { status: 400 }
    );
  }

  await ensureInitialized();
  const db = getDb();

  const [existing] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.id, id))
    .limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const patch: Record<string, unknown> = { updatedAt: new Date() };

  if (parsed.data.slug !== undefined) {
    const slug = normalizeSlug(parsed.data.slug);
    if (slug.length < 2) {
      return NextResponse.json(
        { error: "Project slug must contain at least 2 alphanumeric characters." },
        { status: 400 }
      );
    }
    const [collision] = await db
      .select({ id: projects.id })
      .from(projects)
      .where(and(eq(projects.slug, slug), ne(projects.id, id)))
      .limit(1);
    if (collision) {
      return NextResponse.json(
        { error: "Another project already uses this slug." },
        { status: 409 }
      );
    }
    patch.slug = slug;
  }

  if (parsed.data.committeeId !== undefined) {
    if (parsed.data.committeeId === null) {
      patch.committeeId = null;
    } else {
      const [committee] = await db
        .select({ id: committees.id })
        .from(committees)
        .where(eq(committees.id, parsed.data.committeeId))
        .limit(1);
      if (!committee) {
        return NextResponse.json({ error: "Invalid committee ID." }, { status: 400 });
      }
      patch.committeeId = committee.id;
    }
  }

  if (parsed.data.coverObjectId !== undefined) {
    const coverErr = await verifyPublicMediaId(parsed.data.coverObjectId, "image");
    if (coverErr) return NextResponse.json({ error: coverErr }, { status: 400 });
    patch.coverObjectId = parsed.data.coverObjectId;
  }

  if (parsed.data.title !== undefined) patch.title = parsed.data.title;
  if (parsed.data.summary !== undefined) patch.summary = parsed.data.summary;
  if (parsed.data.problemStatement !== undefined) {
    patch.problemStatement = parsed.data.problemStatement;
  }
  if (parsed.data.builders !== undefined) patch.builders = parsed.data.builders;
  if (parsed.data.techStack !== undefined) patch.techStack = parsed.data.techStack;
  if (parsed.data.status !== undefined) patch.status = parsed.data.status;
  if (parsed.data.githubUrl !== undefined) {
    patch.githubUrl = sanitizeExternalUrl(parsed.data.githubUrl);
  }
  if (parsed.data.demoUrl !== undefined) {
    patch.demoUrl = sanitizeExternalUrl(parsed.data.demoUrl);
  }
  if (parsed.data.featured !== undefined) patch.featured = parsed.data.featured;
  if (parsed.data.published !== undefined) patch.published = parsed.data.published;
  if (parsed.data.sortOrder !== undefined) patch.sortOrder = parsed.data.sortOrder;

  const [updated] = await db
    .update(projects)
    .set(patch)
    .where(eq(projects.id, id))
    .returning();

  await writeAuditLog({
    actor: auth.user,
    action: "project.update",
    entityType: "project",
    entityId: updated.id,
    metadata: { title: updated.title, slug: updated.slug, published: updated.published },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ project: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid project ID." }, { status: 400 });
  }

  await ensureInitialized();
  const db = getDb();
  const [deleted] = await db
    .delete(projects)
    .where(eq(projects.id, id))
    .returning({ id: projects.id, title: projects.title, slug: projects.slug });

  if (!deleted) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  await writeAuditLog({
    actor: auth.user,
    action: "project.delete",
    entityType: "project",
    entityId: deleted.id,
    metadata: { title: deleted.title, slug: deleted.slug },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
