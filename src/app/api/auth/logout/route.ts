import { NextRequest, NextResponse } from "next/server";
import {
  cookieOptions,
  getSessionUserFromToken,
  revokeSessionByToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { getClientIp, verifySameOrigin, writeAuditLog } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = await getSessionUserFromToken(token);
  await revokeSessionByToken(token);

  if (user) {
    await writeAuditLog({
      actor: user,
      action: "auth.logout",
      entityType: "admin_user",
      entityId: user.id,
      ipAddress: getClientIp(req),
    });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", cookieOptions(new Date(0)));
  return res;
}
