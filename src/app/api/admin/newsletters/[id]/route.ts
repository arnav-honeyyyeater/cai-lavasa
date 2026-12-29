import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { newsletterIssues } from "@/db/schema";
import { getClientIp, isValidUuid, requireApiRole, writeAuditLog } from "@/lib/security";

const patchSchema = z.object({
  issueLabel: z.string().trim().min(2).max(40).optional(),
  title: z.string().trim().min(4).max(180).optional(),
  excerpt: z.string().trim().min(10).max(500).optional(),
  bodyMarkdown: z.string().trim().min(20).max(20000).optional(),
  published: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root", "newsletter"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid issue ID." }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid newsletter update." }, { status: 400 });
  }

  const db = getDb();
  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (parsed.data.issueLabel !== undefined) patch.issueLabel = parsed.data.issueLabel;
  if (parsed.data.title !== undefined) patch.title = parsed.data.title;
  if (parsed.data.excerpt !== undefined) patch.excerpt = parsed.data.excerpt;
  if (parsed.data.bodyMarkdown !== undefined) patch.bodyMarkdown = parsed.data.bodyMarkdown;
  if (parsed.data.published !== undefined) {
    patch.published = parsed.data.published;
    if (parsed.data.published) patch.publishedAt = new Date();
  }

  const [updated] = await db
    .update(newsletterIssues)
    .set(patch)
    .where(eq(newsletterIssues.id, id))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Issue not found." }, { status: 404 });
  }

  await writeAuditLog({
    actor: auth.user,
    action: "newsletter.update",
    entityType: "newsletter_issue",
    entityId: updated.id,
    metadata: { published: updated.published },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ issue: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root", "newsletter"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid issue ID." }, { status: 400 });
  }
  const db = getDb();
  const [deleted] = await db
    .delete(newsletterIssues)
    .where(eq(newsletterIssues.id, id))
    .returning({ id: newsletterIssues.id, title: newsletterIssues.title });

  if (!deleted) {
    return NextResponse.json({ error: "Issue not found." }, { status: 404 });
  }

  await writeAuditLog({
    actor: auth.user,
    action: "newsletter.delete",
    entityType: "newsletter_issue",
    entityId: deleted.id,
    metadata: { title: deleted.title },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
