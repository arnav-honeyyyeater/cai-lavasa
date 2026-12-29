import { NextRequest, NextResponse } from "next/server";
import { asc, desc } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { newsItems } from "@/db/schema";
import {
  getClientIp,
  requireApiRole,
  sanitizeExternalUrl,
  writeAuditLog,
} from "@/lib/security";
import { verifyPublicMediaId } from "@/lib/media-guard";

const createNewsSchema = z.object({
  title: z.string().trim().min(4).max(160),
  summary: z.string().trim().min(10).max(500),
  bodyMarkdown: z.string().trim().max(25000).optional().nullable(),
  category: z.string().trim().min(2).max(40).default("Campus"),
  sourceLabel: z.string().trim().min(2).max(60).default("CAI Lavasa"),
  externalUrl: z.string().trim().max(400).optional().nullable(),
  coverObjectId: z.string().uuid().optional().nullable(),
  published: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "newsletter"]);
  if ("error" in auth) return auth.error;

  await ensureInitialized();
  const db = getDb();
  const rows = await db
    .select()
    .from(newsItems)
    .orderBy(asc(newsItems.sortOrder), desc(newsItems.createdAt));

  return NextResponse.json({ items: rows });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "newsletter"]);
  if ("error" in auth) return auth.error;

  const parsed = createNewsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid news item payload." },
      { status: 400 }
    );
  }

  const coverErr = await verifyPublicMediaId(parsed.data.coverObjectId, "image");
  if (coverErr) return NextResponse.json({ error: coverErr }, { status: 400 });

  const db = getDb();
  const [created] = await db
    .insert(newsItems)
    .values({
      title: parsed.data.title,
      summary: parsed.data.summary,
      bodyMarkdown: parsed.data.bodyMarkdown?.trim() || null,
      category: parsed.data.category,
      sourceLabel: parsed.data.sourceLabel,
      externalUrl: sanitizeExternalUrl(parsed.data.externalUrl),
      coverObjectId: parsed.data.coverObjectId ?? null,
      published: parsed.data.published,
      publishedAt: parsed.data.published ? new Date() : null,
      sortOrder: parsed.data.sortOrder,
      createdBy: auth.user.id,
    })
    .returning();

  await writeAuditLog({
    actor: auth.user,
    action: "news.create",
    entityType: "news_item",
    entityId: created.id,
    metadata: { title: created.title, published: created.published },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ item: created }, { status: 201 });
}
