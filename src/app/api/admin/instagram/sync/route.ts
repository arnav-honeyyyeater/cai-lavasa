import { NextRequest, NextResponse } from "next/server";
import { getClientIp, requireApiRole } from "@/lib/security";
import { getInstagramSyncStatus, syncInstagramPosts } from "@/lib/instagram-sync";

export async function GET(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "newsletter"]);
  if ("error" in auth) return auth.error;

  const status = await getInstagramSyncStatus();
  return NextResponse.json(status);
}

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "newsletter"]);
  if ("error" in auth) return auth.error;

  const result = await syncInstagramPosts({
    force: true,
    actor: auth.user,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json(result);
}
