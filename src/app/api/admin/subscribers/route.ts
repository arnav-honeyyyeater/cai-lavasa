import { NextRequest, NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { csvEscape, requireApiRole } from "@/lib/security";

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "newsletter"]);
  if ("error" in auth) return auth.error;

  const db = getDb();
  const rows = await db
    .select()
    .from(newsletterSubscribers)
    .orderBy(desc(newsletterSubscribers.subscribedAt));

  if (req.nextUrl.searchParams.get("format") === "csv") {
    const header = "email,active,subscribed_at";
    const lines = rows.map(
      (r) =>
        `${csvEscape(r.email)},${r.isActive ? "true" : "false"},${csvEscape(
          r.subscribedAt.toISOString()
        )}`
    );
    return new NextResponse([header, ...lines].join("\r\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="cai-lavasa-subscribers.csv"',
      },
    });
  }

  return NextResponse.json({ subscribers: rows, count: rows.length });
}
