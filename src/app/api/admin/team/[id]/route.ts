import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { committees, teamMembers } from "@/db/schema";
import {
  getClientIp,
  isValidUuid,
  requireApiRole,
  sanitizeExternalUrl,
  writeAuditLog,
} from "@/lib/security";
import { verifyPublicMediaId } from "@/lib/media-guard";

const patchSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  roleTitle: z.string().trim().min(2).max(120).optional(),
  department: z.string().trim().min(2).max(80).optional(),
  committeeId: z.string().uuid().optional().nullable(),
  bio: z.string().trim().max(600).optional().nullable(),
  isFacultySpotlight: z.boolean().optional(),
  sketchObjectId: z.string().uuid().optional().nullable(),
  colorObjectId: z.string().uuid().optional().nullable(),
  linkedinUrl: z.string().trim().max(300).optional().nullable(),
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
    return NextResponse.json({ error: "Invalid team member ID." }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid member update." }, { status: 400 });
  }

  const db = getDb();
  const patch: Record<string, unknown> = {};
  if (parsed.data.fullName !== undefined) patch.fullName = parsed.data.fullName;
  if (parsed.data.roleTitle !== undefined) patch.roleTitle = parsed.data.roleTitle;
  if (parsed.data.department !== undefined) patch.department = parsed.data.department;
  if (parsed.data.committeeId !== undefined) {
    if (parsed.data.committeeId === null) {
      patch.committeeId = null;
      if (parsed.data.department === undefined) {
        patch.department = "Unassigned";
      }
    } else {
      const [committee] = await db
        .select({ id: committees.id, name: committees.name })
        .from(committees)
        .where(eq(committees.id, parsed.data.committeeId))
        .limit(1);
      if (!committee) {
        return NextResponse.json({ error: "Invalid committee ID." }, { status: 400 });
      }
      patch.committeeId = committee.id;
      patch.department = committee.name;
    }
  }
  if (parsed.data.bio !== undefined) patch.bio = parsed.data.bio;
  if (parsed.data.isFacultySpotlight !== undefined) {
    patch.isFacultySpotlight = parsed.data.isFacultySpotlight;
  }
  if (parsed.data.sketchObjectId !== undefined) {
    const sketchErr = await verifyPublicMediaId(parsed.data.sketchObjectId, "image");
    if (sketchErr) return NextResponse.json({ error: sketchErr }, { status: 400 });
    patch.sketchObjectId = parsed.data.sketchObjectId;
  }
  if (parsed.data.colorObjectId !== undefined) {
    const colorErr = await verifyPublicMediaId(parsed.data.colorObjectId, "image");
    if (colorErr) return NextResponse.json({ error: colorErr }, { status: 400 });
    patch.colorObjectId = parsed.data.colorObjectId;
  }
  if (parsed.data.linkedinUrl !== undefined) {
    patch.linkedinUrl = sanitizeExternalUrl(parsed.data.linkedinUrl);
  }
  if (parsed.data.published !== undefined) patch.published = parsed.data.published;

  const [updated] = await db
    .update(teamMembers)
    .set(patch)
    .where(eq(teamMembers.id, id))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Team member not found." }, { status: 404 });
  }

  await writeAuditLog({
    actor: auth.user,
    action: "team.update",
    entityType: "team_member",
    entityId: updated.id,
    metadata: patch,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ member: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid team member ID." }, { status: 400 });
  }
  const db = getDb();
  const [deleted] = await db
    .delete(teamMembers)
    .where(eq(teamMembers.id, id))
    .returning({ id: teamMembers.id, fullName: teamMembers.fullName });

  if (!deleted) {
    return NextResponse.json({ error: "Team member not found." }, { status: 404 });
  }

  await writeAuditLog({
    actor: auth.user,
    action: "team.delete",
    entityType: "team_member",
    entityId: deleted.id,
    metadata: { fullName: deleted.fullName },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
