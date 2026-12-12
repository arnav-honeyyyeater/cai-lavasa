import { NextRequest, NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs } from "@/db/schema";
import { requireApiRole } from "@/lib/security";

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root"]);
  if ("error" in auth) return auth.error;

  const db = getDb();
  const logs = await db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(100);

  return NextResponse.json({ logs });
}
