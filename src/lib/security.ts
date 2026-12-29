import { NextRequest, NextResponse } from "next/server";
import { and, eq, gt, sql } from "drizzle-orm";
import { ensureSchema, getDb } from "@/db";
import { auditLogs, loginAttempts, type AdminRole } from "@/db/schema";
import { getSessionUserFromToken, hasRole, SESSION_COOKIE_NAME, type SessionUser } from "./auth";

function parseTrustedProxyHops(): number {
  const raw = process.env.TRUSTED_PROXY_HOPS?.trim();
  if (!raw) return 1;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(10, parsed);
}

/**
 * Extracts client IP from the trusted rightmost hop of X-Forwarded-For so
 * attackers cannot bypass rate limits by prepending spoofed header entries.
 */
export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (hops.length > 0) {
      const trustedHops = parseTrustedProxyHops();
      const idx = Math.max(0, hops.length - trustedHops);
      return hops[idx].slice(0, 64);
    }
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "127.0.0.1";
}

/** Reject cross-origin mutating API calls even if SameSite cookies are bypassed. */
export function verifySameOrigin(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;

  const secFetchSite = req.headers.get("sec-fetch-site")?.toLowerCase();
  if (secFetchSite === "cross-site") return false;

  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const origin = req.headers.get("origin");
  if (origin) {
    if (origin === "null" || !host) return false;
    try {
      const parsed = new URL(origin);
      return parsed.host === host;
    } catch {
      return false;
    }
  }

  const referer = req.headers.get("referer");
  if (referer) {
    if (!host) return false;
    try {
      const parsed = new URL(referer);
      return parsed.host === host;
    } catch {
      return false;
    }
  }

  return true; // same-origin non-browser or server call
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

/** Rate limiter counting ALL attempts in the window regardless of `succeeded` (for public API endpoints). */
export async function isRequestRateLimited(
  identifier: string,
  maxRequests = 30,
  windowMinutes = 10
): Promise<boolean> {
  await ensureSchema();
  const db = getDb();
  const since = new Date(Date.now() - windowMinutes * 60_000);
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(loginAttempts)
    .where(and(eq(loginAttempts.identifier, identifier), gt(loginAttempts.attemptedAt, since)));
  return (rows[0]?.count ?? 0) >= maxRequests;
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
  allowed: AdminRole[],
  options?: { allowPendingPasswordChange?: boolean }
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
  if (user.mustChangePassword && !options?.allowPendingPasswordChange) {
    return {
      error: NextResponse.json(
        {
          error: "Password rotation required before accessing admin resources.",
          code: "PASSWORD_CHANGE_REQUIRED",
        },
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

/** Blocks SSRF against loopback, private RFC1918, link-local, metadata, and non-HTTPS URLs. */
export function isSafePublicFetchUrl(raw: string | null | undefined): boolean {
  if (!raw || !raw.trim()) return false;
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return false;
  }
  if (u.protocol !== "https:") return false;
  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return false;
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "::" ||
    host.startsWith("fe80:") ||
    host.startsWith("fc") ||
    host.startsWith("fd") ||
    host.startsWith("::ffff:")
  ) {
    return false;
  }
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (a === 0 || a === 10 || a === 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
  }
  return true;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string | null | undefined): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

export function csvEscape(value: string | number | null | undefined): string {
  const s = String(value ?? "");
  // Prevent CSV formula injection in Excel/Sheets even with leading whitespace
  const guarded = /^\s*[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  if (/[",\r\n]/.test(guarded)) {
    return `"${guarded.replace(/"/g, '""')}"`;
  }
  return guarded;
}
