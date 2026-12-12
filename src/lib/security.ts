import { NextRequest, NextResponse } from "next/server";
import { and, eq, gt, sql } from "drizzle-orm";
import { ensureSchema, getDb } from "@/db";
import { auditLogs, loginAttempts, type AdminRole } from "@/db/schema";
import { getSessionUserFromToken, hasRole, SESSION_COOKIE_NAME, type SessionUser } from "./auth";

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim().slice(0, 64);
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim().slice(0, 64);
  return "127.0.0.1";
}

/** Reject cross-origin mutating API calls even if SameSite cookies are bypassed. */
export function verifySameOrigin(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;
  const origin = req.headers.get("origin");
  if (!origin) return true; // same-origin non-browser or server call
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!host) return false;
  try {
    const parsed = new URL(origin);
    return parsed.host === host;
  } catch {
    return false;
  }
}

export async function isRateLimited(
  identifier: string,
  maxFailures = 5,
  windowMinutes = 15
): Promise<boolean> {
  await ensureSchema();
  const db = getDb();
  const since = new Date(Date.now() - windowMinutes * 60_000);
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(loginAttempts)
    .where(
      and(
        eq(loginAttempts.identifier, identifier),
        eq(loginAttempts.succeeded, false),
        gt(loginAttempts.attemptedAt, since)
      )
    );
  return (rows[0]?.count ?? 0) >= maxFailures;
}

export async function recordAttempt(identifier: string, succeeded: boolean): Promise<void> {
  await ensureSchema();
  const db = getDb();
  await db.insert(loginAttempts).values({ identifier, succeeded });
}

export async function writeAuditLog(params: {
  actor?: SessionUser | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}): Promise<void> {
  await ensureSchema();
  const db = getDb();
  await db.insert(auditLogs).values({
    actorId: params.actor?.id ?? null,
    actorRole: params.actor?.role ?? null,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId ?? null,
    metadata: params.metadata ?? {},
    ipAddress: params.ipAddress ?? null,
  });
}

export async function requireApiRole(
  req: NextRequest,
  allowed: AdminRole[]
): Promise<{ user: SessionUser } | { error: NextResponse }> {
  if (!verifySameOrigin(req)) {
    return {
      error: NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 }),
    };
  }
  const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = await getSessionUserFromToken(cookieToken);

  if (!user) {
    return {
      error: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    };
  }
  if (!hasRole(user, allowed)) {
    return {
      error: NextResponse.json(
        { error: "You do not have permission to perform this action." },
        { status: 403 }
      ),
    };
  }
  return { user };
}

export function sanitizeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol === "https:" || u.protocol === "http:") return u.toString();
    return null;
  } catch {
    return null;
  }
}

export function csvEscape(value: string | number | null | undefined): string {
  const s = String(value ?? "");
  // Prevent CSV formula injection in Excel/Sheets
  const guarded = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  if (/[",\r\n]/.test(guarded)) {
    return `"${guarded.replace(/"/g, '""')}"`;
  }
  return guarded;
}
