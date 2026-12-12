import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { eventPhotos } from "@/db/schema";
import { getClientIp, requireApiRole, writeAuditLog } from "@/lib/security";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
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
