import { NextRequest, NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { committees, memberRegistrations, teamMembers } from "@/db/schema";
import { getClientIp, isValidUuid, requireApiRole, writeAuditLog } from "@/lib/security";

const patchSchema = z.object({
  status: z.enum(["pending", "approved", "waitlisted", "rejected"]).optional(),
  addToTeam: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root", "documentation"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid registration ID." }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid registration update." }, { status: 400 });
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(memberRegistrations)
    .where(eq(memberRegistrations.id, id))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Registration not found." }, { status: 404 });
  }

  const nextStatus = parsed.data.status ?? existing.status;
  const [updated] = await db
    .update(memberRegistrations)
    .set({
      status: nextStatus,
      reviewedBy: auth.user.id,
      updatedAt: new Date(),
    })
    .where(eq(memberRegistrations.id, id))
    .returning();

  let addedMemberId: string | null = null;
  if (parsed.data.addToTeam && auth.user.role === "root") {
    const duplicate = await db
      .select({ id: teamMembers.id })
      .from(teamMembers)
      .where(eq(sql`lower(${teamMembers.fullName})`, existing.fullName.toLowerCase()))
      .limit(1);

    if (duplicate.length === 0) {
      let department = "Unassigned";
      if (existing.preferredCommitteeId) {
        const [committee] = await db
          .select({ name: committees.name })
          .from(committees)
          .where(eq(committees.id, existing.preferredCommitteeId))
          .limit(1);
        if (committee) department = committee.name;
      }

      const [member] = await db
        .insert(teamMembers)
        .values({
          fullName: existing.fullName,
          roleTitle: "Member",
          department,
          committeeId: existing.preferredCommitteeId,
          bio: `${existing.program} (${existing.yearOfStudy}) at CHRIST Pune Lavasa.`,
          isFacultySpotlight: false,
          published: true,
          sortOrder: 50,
        })
        .returning({ id: teamMembers.id });
      addedMemberId = member?.id ?? null;
    }
  }

  await writeAuditLog({
    actor: auth.user,
    action: "registration.update",
    entityType: "member_registration",
    entityId: updated.id,
    metadata: { status: nextStatus, addedMemberId },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ registration: updated, addedMemberId });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid registration ID." }, { status: 400 });
  }
  const db = getDb();
  const [deleted] = await db
    .delete(memberRegistrations)
    .where(eq(memberRegistrations.id, id))
    .returning({ id: memberRegistrations.id, email: memberRegistrations.email });

  if (!deleted) {
    return NextResponse.json({ error: "Registration not found." }, { status: 404 });
  }

  await writeAuditLog({
    actor: auth.user,
    action: "registration.delete",
    entityType: "member_registration",
    entityId: deleted.id,
    metadata: { email: deleted.email },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
