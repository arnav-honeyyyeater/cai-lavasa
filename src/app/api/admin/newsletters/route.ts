import { NextRequest, NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { newsletterIssues } from "@/db/schema";
import { getClientIp, requireApiRole, writeAuditLog } from "@/lib/security";
import { verifyPublicMediaId } from "@/lib/media-guard";

const createIssueSchema = z.object({
  issueLabel: z.string().trim().min(2).max(40),
  title: z.string().trim().min(4).max(180),
  excerpt: z.string().trim().min(10).max(500),
  bodyMarkdown: z.string().trim().min(20).max(20000),
  pdfObjectId: z.string().uuid().optional().nullable(),
  published: z.boolean().default(false),
});

function toSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
  return `${base || "issue"}-${Date.now().toString(36).slice(-4)}`;
}

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "newsletter"]);
  if ("error" in auth) return auth.error;

  await ensureInitialized();
  const db = getDb();
  const rows = await db
    .select()
    .from(newsletterIssues)
    .orderBy(desc(newsletterIssues.createdAt));

  return NextResponse.json({ issues: rows });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "newsletter"]);
  if ("error" in auth) return auth.error;

  const parsed = createIssueSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid newsletter payload." },
      { status: 400 }
    );
  }

  const pdfErr = await verifyPublicMediaId(parsed.data.pdfObjectId, "pdf");
  if (pdfErr) return NextResponse.json({ error: pdfErr }, { status: 400 });

  const db = getDb();
  const [created] = await db
    .insert(newsletterIssues)
    .values({
      slug: toSlug(parsed.data.title),
      issueLabel: parsed.data.issueLabel,
      title: parsed.data.title,
      excerpt: parsed.data.excerpt,
      bodyMarkdown: parsed.data.bodyMarkdown,
      pdfObjectId: parsed.data.pdfObjectId ?? null,
      published: parsed.data.published,
      publishedAt: parsed.data.published ? new Date() : null,
      createdBy: auth.user.id,
    })
    .returning();

  await writeAuditLog({
    actor: auth.user,
    action: "newsletter.create",
    entityType: "newsletter_issue",
    entityId: created.id,
    metadata: { title: created.title, published: created.published },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ issue: created }, { status: 201 });
}
