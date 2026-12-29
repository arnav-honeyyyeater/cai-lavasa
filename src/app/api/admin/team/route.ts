import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { committees, teamMembers } from "@/db/schema";
import {
  getClientIp,
  requireApiRole,
  sanitizeExternalUrl,
  writeAuditLog,
} from "@/lib/security";
import { verifyPublicMediaId } from "@/lib/media-guard";

const createMemberSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  roleTitle: z.string().trim().min(2).max(120),
  department: z.string().trim().min(2).max(80).default("Unassigned"),
  committeeId: z.string().uuid().optional().nullable(),
  bio: z.string().trim().max(600).optional().nullable(),
  isFacultySpotlight: z.boolean().default(false),
  sketchObjectId: z.string().uuid().optional().nullable(),
  colorObjectId: z.string().uuid().optional().nullable(),
  linkedinUrl: z.string().trim().max(300).optional().nullable(),
  sortOrder: z.number().int().min(0).max(999).default(10),
  published: z.boolean().default(true),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation", "newsletter"]);
  if ("error" in auth) return auth.error;

  await ensureInitialized();
  const db = getDb();
  const members = await db.select().from(teamMembers).orderBy(asc(teamMembers.sortOrder));
  return NextResponse.json({ members });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(req, ["root"]);
  if ("error" in auth) return auth.error;

  const parsed = createMemberSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid team member payload." },
      { status: 400 }
    );
  }

  const colorErr = await verifyPublicMediaId(parsed.data.colorObjectId, "image");
  if (colorErr) return NextResponse.json({ error: colorErr }, { status: 400 });
  const sketchErr = await verifyPublicMediaId(parsed.data.sketchObjectId, "image");
  if (sketchErr) return NextResponse.json({ error: sketchErr }, { status: 400 });

  const db = getDb();
  let resolvedDepartment = parsed.data.department;
  const committeeId = parsed.data.committeeId ?? null;
  if (committeeId) {
    const [committee] = await db
      .select({ id: committees.id, name: committees.name })
      .from(committees)
      .where(eq(committees.id, committeeId))
      .limit(1);
    if (!committee) {
      return NextResponse.json({ error: "Invalid committee ID." }, { status: 400 });
    }
    resolvedDepartment = committee.name;
  }

  const [created] = await db
    .insert(teamMembers)
    .values({
      fullName: parsed.data.fullName,
      roleTitle: parsed.data.roleTitle,
      department: resolvedDepartment,
      committeeId,
      bio: parsed.data.bio ?? null,
      isFacultySpotlight: parsed.data.isFacultySpotlight,
      sketchObjectId: parsed.data.sketchObjectId ?? null,
      colorObjectId: parsed.data.colorObjectId ?? null,
      linkedinUrl: sanitizeExternalUrl(parsed.data.linkedinUrl),
      sortOrder: parsed.data.sortOrder,
      published: parsed.data.published,
    })
    .returning();

  await writeAuditLog({
    actor: auth.user,
    action: "team.create",
    entityType: "team_member",
    entityId: created.id,
    metadata: { fullName: created.fullName, department: created.department },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ member: created }, { status: 201 });
}
