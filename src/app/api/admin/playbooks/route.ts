import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { departmentPlaybooks } from "@/db/schema";
import { getClientIp, requireApiRole, writeAuditLog } from "@/lib/security";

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

const createPlaybookSchema = z.object({
  department: z.string().trim().min(2).max(120),
  title: z.string().trim().min(3).max(160),
  slug: z.string().trim().max(120).optional().nullable(),
  summary: z.string().trim().min(10).max(800),
  recommendedToolIds: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
  starterPrompts: z.array(starterPromptSchema).max(20).default([]),
  verificationChecklist: z.array(z.string().trim().min(3).max(500)).max(25).default([]),
  published: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation", "newsletter"]);
  if ("error" in auth) return auth.error;

  await ensureInitialized();
  const db = getDb();

  const rows = await db
    .select()
    .from(departmentPlaybooks)
    .orderBy(
      asc(departmentPlaybooks.sortOrder),
      asc(departmentPlaybooks.department),
      asc(departmentPlaybooks.title)
    );

  return NextResponse.json({ playbooks: rows });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation", "newsletter"]);
  if ("error" in auth) return auth.error;

  const parsed = createPlaybookSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid playbook payload." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const slug = normalizeSlug(
    data.slug && data.slug.trim()
      ? data.slug
      : `${data.department}-${data.title}`
  );
  if (slug.length < 2) {
    return NextResponse.json(
      { error: "Playbook slug must contain at least 2 alphanumeric characters." },
      { status: 400 }
    );
  }

  await ensureInitialized();
  const db = getDb();

  const [existingSlug] = await db
    .select({ id: departmentPlaybooks.id })
    .from(departmentPlaybooks)
    .where(eq(departmentPlaybooks.slug, slug))
    .limit(1);
  if (existingSlug) {
    return NextResponse.json(
      { error: "A playbook with this slug already exists." },
      { status: 409 }
    );
  }

  const dedupedToolIds = Array.from(new Set(data.recommendedToolIds));

  const [created] = await db
    .insert(departmentPlaybooks)
    .values({
      slug,
      department: data.department,
      title: data.title,
      summary: data.summary,
      recommendedToolIds: dedupedToolIds,
      starterPrompts: data.starterPrompts,
      verificationChecklist: data.verificationChecklist,
      published: data.published,
      sortOrder: data.sortOrder,
      createdBy: auth.user.id,
    })
    .returning();

  await writeAuditLog({
    actor: auth.user,
    action: "playbook.create",
    entityType: "department_playbook",
    entityId: created.id,
    metadata: {
      department: created.department,
      title: created.title,
      slug: created.slug,
      published: created.published,
    },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ playbook: created }, { status: 201 });
}
