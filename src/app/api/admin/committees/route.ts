import { NextRequest, NextResponse } from "next/server";
import { asc, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { committees, teamMembers } from "@/db/schema";
import { requireApiRole } from "@/lib/security";

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation", "newsletter"]);
  if ("error" in auth) return auth.error;

  await ensureInitialized();
  const db = getDb();

  const rows = await db
    .select({
      id: committees.id,
      code: committees.code,
      name: committees.name,
      subtitle: committees.subtitle,
      description: committees.description,
      sortOrder: committees.sortOrder,
      memberCount: sql<number>`count(${teamMembers.id})::int`,
    })
    .from(committees)
    .leftJoin(teamMembers, sql`${teamMembers.committeeId} = ${committees.id}`)
    .groupBy(committees.id)
    .orderBy(asc(committees.sortOrder));

  return NextResponse.json({ committees: rows });
}
