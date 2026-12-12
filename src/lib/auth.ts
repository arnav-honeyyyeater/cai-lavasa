import crypto from "crypto";
import { cookies } from "next/headers";
import { eq, and, gt, lt } from "drizzle-orm";
import { ensureSchema, getDb } from "@/db";
import { adminSessions, adminUsers, type AdminRole } from "@/db/schema";

export const SESSION_COOKIE_NAME = "cai_admin_session";
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto
    .scryptSync(password, salt, KEY_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P })
    .toString("hex");
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, nStr, rStr, pStr, salt, expectedHex] = parts;
  const N = Number(nStr);
  const r = Number(rStr);
  const p = Number(pStr);
  if (!Number.isFinite(N) || !Number.isFinite(r) || !Number.isFinite(p)) return false;

  const derived = crypto.scryptSync(password, salt, KEY_LEN, { N, r, p });
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export interface SessionUser {
  id: string;
  username: string;
  email: string;
  displayName: string;
  role: AdminRole;
  mustChangePassword: boolean;
}

export async function createSession(params: {
  userId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<{ token: string; expiresAt: Date }> {
  await ensureSchema();
  const db = getDb();
  const token = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(token);
  const ttlHours = Math.max(1, Number(process.env.SESSION_TTL_HOURS || 12));
  const expiresAt = new Date(Date.now() + ttlHours * 3600 * 1000);

  await db.insert(adminSessions).values({
    userId: params.userId,
    tokenHash,
    ipAddress: params.ipAddress ?? null,
    userAgent: params.userAgent?.slice(0, 300) ?? null,
    expiresAt,
  });

  return { token, expiresAt };
}

export async function getSessionUserFromToken(
  token: string | undefined | null
): Promise<SessionUser | null> {
  if (!token) return null;
  await ensureSchema();
  const db = getDb();
  const tokenHash = hashSessionToken(token);
  const now = new Date();

  const rows = await db
    .select({
      id: adminUsers.id,
      username: adminUsers.username,
      email: adminUsers.email,
      displayName: adminUsers.displayName,
      role: adminUsers.role,
      mustChangePassword: adminUsers.mustChangePassword,
      isActive: adminUsers.isActive,
    })
    .from(adminSessions)
    .innerJoin(adminUsers, eq(adminSessions.userId, adminUsers.id))
    .where(and(eq(adminSessions.tokenHash, tokenHash), gt(adminSessions.expiresAt, now)))
    .limit(1);

  const row = rows[0];
  if (!row || !row.isActive) return null;
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    displayName: row.displayName,
    role: row.role,
    mustChangePassword: row.mustChangePassword,
  };
}

export async function getCurrentAdmin(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  return getSessionUserFromToken(token);
}

export async function revokeSessionByToken(token: string | undefined | null): Promise<void> {
  if (!token) return;
  await ensureSchema();
  const db = getDb();
  await db.delete(adminSessions).where(eq(adminSessions.tokenHash, hashSessionToken(token)));
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  await ensureSchema();
  const db = getDb();
  await db.delete(adminSessions).where(eq(adminSessions.userId, userId));
}

export async function pruneExpiredSessions(): Promise<void> {
  await ensureSchema();
  const db = getDb();
  await db.delete(adminSessions).where(lt(adminSessions.expiresAt, new Date()));
}

export function hasRole(user: SessionUser | null, allowed: AdminRole[]): boolean {
  if (!user) return false;
  return allowed.includes(user.role);
}

export function cookieOptions(expiresAt: Date) {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/$/, "") || "/";
  const secure =
    process.env.COOKIE_SECURE === "true" ||
    (process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false");
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: basePath || "/",
    expires: expiresAt,
  };
}
