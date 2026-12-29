import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { eventPhotos } from "@/db/schema";
import { getClientIp, isValidUuid, requireApiRole, writeAuditLog } from "@/lib/security";

const patchSchema = z.object({
  caption: z.string().trim().min(3).max(200).optional(),
  tag: z.string().trim().min(2).max(40).optional(),
  published: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid photo ID." }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid photo update." },
      { status: 400 }
    );
  }

  const patch: Record<string, unknown> = {};
  if (parsed.data.caption !== undefined) patch.caption = parsed.data.caption;
  if (parsed.data.tag !== undefined) patch.tag = parsed.data.tag;
  if (parsed.data.published !== undefined) patch.published = parsed.data.published;

  const db = getDb();
  const [updated] = await db
    .update(eventPhotos)
    .set(patch)
    .where(eq(eventPhotos.id, id))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }

  await writeAuditLog({
    actor: auth.user,
    action: "photo.update",
    entityType: "event_photo",
    entityId: id,
    metadata: patch,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ photo: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid photo ID." }, { status: 400 });
  }

  const db = getDb();
  const [deleted] = await db
    .delete(eventPhotos)
    .where(eq(eventPhotos.id, id))
    .returning({ id: eventPhotos.id });

  if (!deleted) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }

  await writeAuditLog({
    actor: auth.user,
    action: "photo.delete",
    entityType: "event_photo",
    entityId: deleted.id,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
