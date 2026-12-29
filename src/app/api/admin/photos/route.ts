import { NextRequest, NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { eventPhotos } from "@/db/schema";
import { getClientIp, requireApiRole, writeAuditLog } from "@/lib/security";
import { verifyPublicMediaId } from "@/lib/media-guard";

const createPhotoSchema = z.object({
  objectId: z.string().uuid(),
  caption: z.string().trim().min(3).max(200),
  tag: z.string().trim().min(2).max(40).default("Session"),
  aspect: z.enum(["landscape", "portrait"]).default("landscape"),
  published: z.boolean().default(true),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root"]);
  if ("error" in auth) return auth.error;

  await ensureInitialized();
  const db = getDb();
  const photos = await db.select().from(eventPhotos).orderBy(asc(eventPhotos.sortOrder));
  return NextResponse.json({ photos });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(req, ["root"]);
  if ("error" in auth) return auth.error;

  const parsed = createPhotoSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid photo payload." },
      { status: 400 }
    );
  }

  const mediaErr = await verifyPublicMediaId(parsed.data.objectId, "image");
  if (mediaErr) {
    return NextResponse.json({ error: mediaErr }, { status: 400 });
  }

  const db = getDb();
  const [created] = await db
    .insert(eventPhotos)
    .values({
      objectId: parsed.data.objectId,
      caption: parsed.data.caption,
      tag: parsed.data.tag,
      aspect: parsed.data.aspect,
      published: parsed.data.published,
      sortOrder: 0,
    })
    .returning();

  await writeAuditLog({
    actor: auth.user,
    action: "photo.create",
    entityType: "event_photo",
    entityId: created.id,
    metadata: { caption: created.caption, tag: created.tag },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ photo: created }, { status: 201 });
}
