import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { newsItems } from "@/db/schema";
import {
  getClientIp,
  isValidUuid,
  requireApiRole,
  sanitizeExternalUrl,
  writeAuditLog,
} from "@/lib/security";

const patchSchema = z.object({
  title: z.string().trim().min(4).max(160).optional(),
  summary: z.string().trim().min(10).max(500).optional(),
  bodyMarkdown: z.string().trim().max(25000).optional().nullable(),
  category: z.string().trim().min(2).max(40).optional(),
  sourceLabel: z.string().trim().min(2).max(60).optional(),
  externalUrl: z.string().trim().max(400).optional().nullable(),
  published: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root", "newsletter"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid news item ID." }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const db = getDb();
  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (parsed.data.title !== undefined) patch.title = parsed.data.title;
  if (parsed.data.summary !== undefined) patch.summary = parsed.data.summary;
  if (parsed.data.bodyMarkdown !== undefined) {
    patch.bodyMarkdown = parsed.data.bodyMarkdown?.trim() || null;
  }
  if (parsed.data.category !== undefined) patch.category = parsed.data.category;
  if (parsed.data.sourceLabel !== undefined) patch.sourceLabel = parsed.data.sourceLabel;
  if (parsed.data.externalUrl !== undefined) {
    patch.externalUrl = sanitizeExternalUrl(parsed.data.externalUrl);
  }
  if (parsed.data.sortOrder !== undefined) patch.sortOrder = parsed.data.sortOrder;
  if (parsed.data.published !== undefined) {
    patch.published = parsed.data.published;
    if (parsed.data.published) patch.publishedAt = new Date();
  }

  const [updated] = await db
    .update(newsItems)
    .set(patch)
    .where(eq(newsItems.id, id))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "News item not found." }, { status: 404 });
  }

  await writeAuditLog({
    actor: auth.user,
    action: "news.update",
    entityType: "news_item",
    entityId: updated.id,
    metadata: patch,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ item: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root", "newsletter"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid news item ID." }, { status: 400 });
  }
  const db = getDb();
  const [deleted] = await db
    .delete(newsItems)
    .where(eq(newsItems.id, id))
    .returning({ id: newsItems.id, title: newsItems.title });

  if (!deleted) {
    return NextResponse.json({ error: "News item not found." }, { status: 404 });
  }

  await writeAuditLog({
    actor: auth.user,
    action: "news.delete",
    entityType: "news_item",
    entityId: deleted.id,
    metadata: { title: deleted.title },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
