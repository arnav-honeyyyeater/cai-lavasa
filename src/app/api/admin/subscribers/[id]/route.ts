import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { getClientIp, isValidUuid, requireApiRole, writeAuditLog } from "@/lib/security";

const patchSchema = z.object({
  isActive: z.boolean(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root", "newsletter"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid subscriber ID." }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid subscriber update." }, { status: 400 });
  }

  const db = getDb();
  const [updated] = await db
    .update(newsletterSubscribers)
    .set({ isActive: parsed.data.isActive })
    .where(eq(newsletterSubscribers.id, id))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Subscriber not found." }, { status: 404 });
  }

  await writeAuditLog({
    actor: auth.user,
    action: "subscriber.update",
    entityType: "newsletter_subscriber",
    entityId: id,
    metadata: { isActive: updated.isActive },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ subscriber: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root", "newsletter"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid subscriber ID." }, { status: 400 });
  }

  const db = getDb();
  const [deleted] = await db
    .delete(newsletterSubscribers)
    .where(eq(newsletterSubscribers.id, id))
    .returning({ id: newsletterSubscribers.id, email: newsletterSubscribers.email });

  if (!deleted) {
    return NextResponse.json({ error: "Subscriber not found." }, { status: 404 });
  }

  await writeAuditLog({
    actor: auth.user,
    action: "subscriber.delete",
    entityType: "newsletter_subscriber",
    entityId: id,
    metadata: { email: deleted.email },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
