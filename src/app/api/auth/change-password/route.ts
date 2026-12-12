import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { adminUsers } from "@/db/schema";
import {
  cookieOptions,
  createSession,
  hashPassword,
  revokeAllUserSessions,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "@/lib/auth";
import { getClientIp, requireApiRole, writeAuditLog } from "@/lib/security";

const schema = z.object({
  currentPassword: z.string().min(4).max(128),
  newPassword: z
    .string()
    .min(10, "New password must be at least 10 characters.")
    .max(128),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation", "newsletter"]);
  if ("error" in auth) return auth.error;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid password input." },
      { status: 400 }
    );
  }

  const db = getDb();
  const [record] = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.id, auth.user.id))
    .limit(1);

  if (!record || !verifyPassword(parsed.data.currentPassword, record.passwordHash)) {
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
  }

  await db
    .update(adminUsers)
    .set({
      passwordHash: hashPassword(parsed.data.newPassword),
      mustChangePassword: false,
      updatedAt: new Date(),
    })
    .where(eq(adminUsers.id, auth.user.id));

  await revokeAllUserSessions(auth.user.id);
  const ip = getClientIp(req);
  const { token, expiresAt } = await createSession({
    userId: auth.user.id,
    ipAddress: ip,
    userAgent: req.headers.get("user-agent"),
  });

  await writeAuditLog({
    actor: auth.user,
    action: "auth.password_changed",
    entityType: "admin_user",
    entityId: auth.user.id,
    ipAddress: ip,
  });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, token, cookieOptions(expiresAt));
  return res;
}
