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
import {
  getClientIp,
  isRateLimited,
  recordAttempt,
  requireApiRole,
  writeAuditLog,
} from "@/lib/security";

const schema = z.object({
  currentPassword: z.string().min(4).max(128),
  newPassword: z
    .string()
    .min(10, "New password must be at least 10 characters.")
    .max(128),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation", "newsletter"], {
    allowPendingPasswordChange: true,
  });
  if ("error" in auth) return auth.error;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid password input." },
      { status: 400 }
    );
  }

  if (parsed.data.newPassword === parsed.data.currentPassword) {
    return NextResponse.json(
      { error: "New password must be different from your current password." },
      { status: 400 }
    );
  }

  const rateKey = `pwchange:${auth.user.id}`;
  if (await isRateLimited(rateKey, 5, 15)) {
    return NextResponse.json(
      { error: "Too many failed password attempts. Try again in 15 minutes." },
      { status: 429 }
    );
  }

  const db = getDb();
  const [record] = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.id, auth.user.id))
    .limit(1);

  if (!record || !verifyPassword(parsed.data.currentPassword, record.passwordHash)) {
    await recordAttempt(rateKey, false);
    return NextResponse.json(
      { error: "Current password is incorrect.", code: "INVALID_CURRENT_PASSWORD" },
      { status: 401 }
    );
  }
  await recordAttempt(rateKey, true);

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
