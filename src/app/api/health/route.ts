import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { ensureSchema, getDb } from "@/db";

export async function GET() {
  try {
    await ensureSchema();
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    return NextResponse.json({ status: "ok", timestamp: new Date().toISOString() });
  } catch (err) {
    console.error("Health check failed:", err);
    return NextResponse.json({ status: "error" }, { status: 503 });
  }
}
