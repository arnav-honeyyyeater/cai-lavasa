import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { syncInstagramPosts } from "@/lib/instagram-sync";

function verifyCronSecret(req: NextRequest): NextResponse | null {
  const expected = process.env.CRON_SECRET?.trim();
  if (!expected) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured on this server." },
      { status: 503 }
    );
  }
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  return null;
}

export async function POST(req: NextRequest) {
  const denied = verifyCronSecret(req);
  if (denied) return denied;

  const result = await syncInstagramPosts({ force: true });
  return NextResponse.json(result);
}

export async function GET(req: NextRequest) {
  return POST(req);
}
