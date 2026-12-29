import { NextRequest, NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { departmentPlaybooks } from "@/db/schema";
import {
  getClientIp,
  isValidUuid,
  requireApiRole,
  writeAuditLog,
} from "@/lib/security";

function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

const starterPromptSchema = z.object({
  title: z.string().trim().min(2).max(140),
  prompt: z.string().trim().min(5).max(4000),
  toolId: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});

const patchPlaybookSchema = z.object({
  department: z.string().trim().min(2).max(120).optional(),
  title: z.string().trim().min(3).max(160).optional(),
  slug: z.string().trim().max(120).optional(),
  summary: z.string().trim().min(10).max(800).optional(),
  recommendedToolIds: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  starterPrompts: z.array(starterPromptSchema).max(20).optional(),
  verificationChecklist: z.array(z.string().trim().min(3).max(500)).max(25).optional(),
  published: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root", "documentation", "newsletter"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid playbook ID." }, { status: 400 });
  }

  const parsed = patchPlaybookSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid playbook update payload." },
      { status: 400 }
    );
  }

  await ensureInitialized();
  const db = getDb();

  const [existing] = await db
    .select({ id: departmentPlaybooks.id })
    .from(departmentPlaybooks)
    .where(eq(departmentPlaybooks.id, id))
    .limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Playbook not found." }, { status: 404 });
  }

  const data = parsed.data;
  const patch: Record<string, unknown> = { updatedAt: new Date() };

  if (data.slug !== undefined) {
    const slug = normalizeSlug(data.slug);
    if (slug.length < 2) {
      return NextResponse.json(
        { error: "Playbook slug must contain at least 2 alphanumeric characters." },
        { status: 400 }
      );
    }
    const [collision] = await db
      .select({ id: departmentPlaybooks.id })
      .from(departmentPlaybooks)
      .where(and(eq(departmentPlaybooks.slug, slug), ne(departmentPlaybooks.id, id)))
      .limit(1);
    if (collision) {
      return NextResponse.json(
        { error: "Another playbook already uses this slug." },
        { status: 409 }
      );
    }
    patch.slug = slug;
  }

  if (data.department !== undefined) patch.department = data.department;
  if (data.title !== undefined) patch.title = data.title;
  if (data.summary !== undefined) patch.summary = data.summary;
  if (data.recommendedToolIds !== undefined) {
    patch.recommendedToolIds = Array.from(new Set(data.recommendedToolIds));
  }
  if (data.starterPrompts !== undefined) patch.starterPrompts = data.starterPrompts;
  if (data.verificationChecklist !== undefined) {
    patch.verificationChecklist = data.verificationChecklist;
  }
  if (data.published !== undefined) patch.published = data.published;
  if (data.sortOrder !== undefined) patch.sortOrder = data.sortOrder;

  const [updated] = await db
    .update(departmentPlaybooks)
    .set(patch)
    .where(eq(departmentPlaybooks.id, id))
    .returning();

  await writeAuditLog({
    actor: auth.user,
    action: "playbook.update",
    entityType: "department_playbook",
    entityId: updated.id,
    metadata: {
      department: updated.department,
      title: updated.title,
      slug: updated.slug,
      published: updated.published,
    },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ playbook: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root", "documentation", "newsletter"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid playbook ID." }, { status: 400 });
  }

  await ensureInitialized();
  const db = getDb();
  const [deleted] = await db
    .delete(departmentPlaybooks)
    .where(eq(departmentPlaybooks.id, id))
    .returning({
      id: departmentPlaybooks.id,
      title: departmentPlaybooks.title,
      slug: departmentPlaybooks.slug,
    });

  if (!deleted) {
    return NextResponse.json({ error: "Playbook not found." }, { status: 404 });
  }

  await writeAuditLog({
    actor: auth.user,
    action: "playbook.delete",
    entityType: "department_playbook",
    entityId: deleted.id,
    metadata: { title: deleted.title, slug: deleted.slug },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
