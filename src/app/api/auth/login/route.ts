import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { adminUsers } from "@/db/schema";
import {
  cookieOptions,
  createSession,
  pruneExpiredSessions,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "@/lib/auth";
import {
  getClientIp,
  isRateLimited,
  recordAttempt,
  verifySameOrigin,
  writeAuditLog,
} from "@/lib/security";

const loginSchema = z.object({
  username: z.string().trim().min(2).max(64),
  password: z.string().min(4).max(128),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const parsed = loginSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid username and password." }, { status: 400 });
  }

  await ensureInitialized();
  const db = getDb();
  const ip = getClientIp(req);
  const username = parsed.data.username.toLowerCase();
  const rateKey = `login:${ip}:${username}`;
  const userRateKey = `login-user:${username}`;

  // Lock out both per-IP+username and globally per username to blunt X-Forwarded-For spoofing
  if (
    (await isRateLimited(rateKey, 5, 15)) ||
    (await isRateLimited(userRateKey, 15, 15))
  ) {
    return NextResponse.json(
      { error: "Too many failed login attempts. Try again in 15 minutes." },
      { status: 429 }
    );
  }

  const rows = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.username, username))
    .limit(1);
  const user = rows[0];

  if (!user || !user.isActive || !verifyPassword(parsed.data.password, user.passwordHash)) {
    await Promise.all([recordAttempt(rateKey, false), recordAttempt(userRateKey, false)]);
    await writeAuditLog({
      action: "auth.login_failed",
      entityType: "admin_user",
      entityId: user?.id ?? null,
      metadata: { username },
      ipAddress: ip,
    });
    return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
  }

  await recordAttempt(rateKey, true);
  void pruneExpiredSessions().catch(() => undefined);
  const { token, expiresAt } = await createSession({
    userId: user.id,
    ipAddress: ip,
    userAgent: req.headers.get("user-agent"),
  });

  await writeAuditLog({
    actor: {
      id: user.id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    },
    action: "auth.login_success",
    entityType: "admin_user",
    entityId: user.id,
    ipAddress: ip,
  });

  const res = NextResponse.json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    },
  });
  res.cookies.set(SESSION_COOKIE_NAME, token, cookieOptions(expiresAt));
  return res;
}
