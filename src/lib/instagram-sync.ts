import { eq } from "drizzle-orm";
import { ensureSchema, getDb } from "@/db";
import { mediaObjects, newsItems, syncState } from "@/db/schema";
import { putObject } from "@/lib/storage";
import { isSafePublicFetchUrl, sanitizeExternalUrl, writeAuditLog } from "@/lib/security";
import type { SessionUser } from "@/lib/auth";

export interface NormalizedIgPost {
  instagramPostId: string;
  caption: string;
  permalink: string;
  imageUrl: string | null;
  publishedAt: Date;
}

export interface InstagramSyncResult {
  status: "ok" | "skipped" | "error";
  provider: "graph" | "feed" | "public" | "none";
  message: string;
  imported: number;
  updated: number;
  lastSyncedAt: string;
}

const IG_SYNC_KEY = "instagram";
const gSync = globalThis as unknown as { __caiIgSyncLock?: number };

function cleanTypography(raw: string): string {
  return raw
    .replace(/\*\*/g, "")
    .replace(/\s*[—–]\s*/g, ": ")
    .replace(/\r/g, "")
    .trim();
}

function inferCategory(text: string): string {
  const lower = text.toLowerCase();
  if (/vidyalai|outreach|school drive/.test(lower)) return "Outreach";
  if (/session|workshop|hands-on|bootcamp|ideathon/.test(lower)) return "Workshop";
  if (/inaugur|new beginning|campus|christ/.test(lower)) return "Campus";
  if (/research|qwen|model|open-weight|architecture|moe/.test(lower)) return "Research";
  return "AI Updates";
}

export function parseInstagramCaption(
  rawCaption: string,
  fallbackDate: Date
): { title: string; summary: string; category: string } {
  const cleaned = cleanTypography(rawCaption);
  const lines = cleaned
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^[#@]/.test(l));

  const bodyLines = lines.map((line) =>
    line
      .replace(/(^|\s)#[A-Za-z0-9_]+/g, "")
      .replace(/(^|\s)@[A-Za-z0-9_.]+/g, "")
      .replace(/\s{2,}/g, " ")
      .trim()
  ).filter(Boolean);

  const rawTitle =
    bodyLines[0] ||
    `Centre for AI Update (${fallbackDate.toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })})`;

  const title = rawTitle.length > 115 ? `${rawTitle.slice(0, 112).trim()}...` : rawTitle;
  const rest = bodyLines.slice(1).join(" ").trim() || rawTitle;
  const summary = rest.length > 340 ? `${rest.slice(0, 337).trim()}...` : rest;

  return {
    title,
    summary,
    category: inferCategory(`${title} ${summary}`),
  };
}

async function fetchWithTimeout(url: string, init?: RequestInit, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal, cache: "no-store" });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFromGraphApi(token: string): Promise<NormalizedIgPost[]> {
  const url = `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp&limit=12&access_token=${encodeURIComponent(token)}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) {
    throw new Error(`Instagram Graph API returned HTTP ${res.status}.`);
  }
  const json = (await res.json()) as {
    data?: Array<{
      id?: string;
      caption?: string;
      media_type?: string;
      media_url?: string;
      thumbnail_url?: string;
      permalink?: string;
      timestamp?: string;
    }>;
  };
  return (json.data ?? [])
    .filter((item) => item.id && item.permalink)
    .map((item) => ({
      instagramPostId: String(item.id),
      caption: item.caption ?? "",
      permalink: String(item.permalink),
      imageUrl: item.media_type === "VIDEO" ? (item.thumbnail_url ?? item.media_url ?? null) : (item.media_url ?? item.thumbnail_url ?? null),
      publishedAt: item.timestamp ? new Date(item.timestamp) : new Date(),
    }));
}

async function fetchFromFeedBridge(feedUrl: string): Promise<NormalizedIgPost[]> {
  const res = await fetchWithTimeout(feedUrl, {
    headers: { Accept: "application/json, application/rss+xml, application/xml, text/xml" },
  });
  if (!res.ok) {
    throw new Error(`Feed URL returned HTTP ${res.status}.`);
  }
  const text = await res.text();
  // Support JSON feeds (e.g. Behold / RSS.app JSON / custom JSON array or { posts/items })
  try {
    const json = JSON.parse(text) as unknown;
    const list: Record<string, unknown>[] = Array.isArray(json)
      ? json
      : Array.isArray((json as Record<string, unknown>)?.posts)
        ? ((json as Record<string, unknown>).posts as Record<string, unknown>[])
        : Array.isArray((json as Record<string, unknown>)?.items)
          ? ((json as Record<string, unknown>).items as Record<string, unknown>[])
          : [];
    return list
      .map((row): NormalizedIgPost | null => {
        const permalink = String(row.permalink ?? row.url ?? row.link ?? "").trim();
        const id = String(row.id ?? row.shortcode ?? permalink).trim();
        if (!id || !permalink) return null;
        const caption = String(row.caption ?? row.prunedCaption ?? row.title ?? row.content_text ?? "");
        const imageUrl =
          typeof row.mediaUrl === "string"
            ? row.mediaUrl
            : typeof row.media_url === "string"
              ? row.media_url
              : typeof row.thumbnailUrl === "string"
                ? row.thumbnailUrl
                : typeof row.image === "string"
                  ? row.image
                  : null;
        const ts = String(row.timestamp ?? row.date_published ?? row.pubDate ?? "");
        const publishedAt = ts && !Number.isNaN(Date.parse(ts)) ? new Date(ts) : new Date();
        return { instagramPostId: id, caption, permalink, imageUrl, publishedAt };
      })
      .filter((x): x is NormalizedIgPost => x !== null)
      .slice(0, 12);
  } catch {
    throw new Error("Feed bridge must return a JSON feed (Behold or RSS.app JSON URL).");
  }
}

async function fetchPublicProfileFallback(username: string): Promise<NormalizedIgPost[] | null> {
  const url = `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`;
  const res = await fetchWithTimeout(url, {
    headers: {
      "x-ig-app-id": "936619743392459",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      Accept: "application/json",
    },
  });
  if (!res.ok) return null;
  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("application/json")) return null;
  const json = (await res.json().catch(() => null)) as {
    data?: {
      user?: {
        edge_owner_to_timeline_media?: {
          edges?: Array<{
            node?: {
              id?: string;
              shortcode?: string;
              is_video?: boolean;
              display_url?: string;
              thumbnail_src?: string;
              taken_at_timestamp?: number;
              edge_media_to_caption?: { edges?: Array<{ node?: { text?: string } }> };
            };
          }>;
        };
      };
    };
  } | null;

  const edges = json?.data?.user?.edge_owner_to_timeline_media?.edges;
  if (!edges || edges.length === 0) return null;

  return edges
    .map((e) => e.node)
    .filter((n): n is NonNullable<typeof n> => Boolean(n?.shortcode))
    .slice(0, 12)
    .map((n) => ({
      instagramPostId: String(n.shortcode),
      caption: n.edge_media_to_caption?.edges?.[0]?.node?.text ?? "",
      permalink: `https://www.instagram.com/${username}/${n.is_video ? "reel" : "p"}/${n.shortcode}/`,
      imageUrl: n.thumbnail_src ?? n.display_url ?? null,
      publishedAt: n.taken_at_timestamp ? new Date(n.taken_at_timestamp * 1000) : new Date(),
    }));
}

async function persistRemoteCover(
  imageUrl: string | null,
  postId: string,
  actorId?: string | null
): Promise<string | null> {
  if (!imageUrl || !isSafePublicFetchUrl(imageUrl)) return null;
  const safe = sanitizeExternalUrl(imageUrl);
  if (!safe) return null;
  try {
    const res = await fetchWithTimeout(safe, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (!res.ok) return null;
    const buffer = Buffer.from(await res.arrayBuffer());
    const stored = await putObject({
      bucket: "public-media",
      folder: "instagram",
      buffer,
      originalName: `ig-${postId}.jpg`,
    });
    const db = getDb();
    const [media] = await db
      .insert(mediaObjects)
      .values({
        bucket: stored.bucket,
        objectKey: stored.objectKey,
        originalName: `ig-${postId}`.slice(0, 120),
        mimeType: stored.mimeType,
        sizeBytes: stored.sizeBytes,
        sha256: stored.sha256,
        uploadedBy: actorId ?? null,
      })
      .returning({ id: mediaObjects.id });
    return media?.id ?? null;
  } catch {
    return null;
  }
}

export async function getInstagramSyncStatus() {
  await ensureSchema();
  const db = getDb();
  const [row] = await db.select().from(syncState).where(eq(syncState.key, IG_SYNC_KEY)).limit(1);
  const hasGraph = Boolean(process.env.INSTAGRAM_ACCESS_TOKEN?.trim());
  const hasFeed = Boolean(process.env.INSTAGRAM_FEED_URL?.trim());
  const provider = hasGraph ? "graph" : hasFeed ? "feed" : "none";
  return {
    handle: `@${process.env.INSTAGRAM_USERNAME?.trim() || "cai.christlavasa"}`,
    provider,
    configured: hasGraph || hasFeed,
    lastSyncedAt: row?.lastSyncedAt?.toISOString() ?? null,
    lastStatus: row?.lastStatus ?? "idle",
    lastMessage:
      row?.lastMessage ??
      (hasGraph || hasFeed
        ? "Auto-sync configured and ready."
        : "Using verified local @cai.christlavasa archive. Add INSTAGRAM_ACCESS_TOKEN or INSTAGRAM_FEED_URL in .env to enable live polling."),
    syncedCount: row?.syncedCount ?? 0,
  };
}

export async function syncInstagramPosts(options?: {
  force?: boolean;
  actor?: SessionUser;
  ipAddress?: string | null;
}): Promise<InstagramSyncResult> {
  await ensureSchema();
  const db = getDb();
  const now = new Date();
  const username = process.env.INSTAGRAM_USERNAME?.trim() || "cai.christlavasa";
  const graphToken = process.env.INSTAGRAM_ACCESS_TOKEN?.trim();
  const feedUrl = process.env.INSTAGRAM_FEED_URL?.trim();
  const provider: InstagramSyncResult["provider"] = graphToken
    ? "graph"
    : feedUrl
      ? "feed"
      : "public";

  let posts: NormalizedIgPost[] | null = null;
  let resultStatus: InstagramSyncResult["status"] = "ok";
  let resultMessage = "";

  try {
    if (graphToken) {
      posts = await fetchFromGraphApi(graphToken);
    } else if (feedUrl) {
      posts = await fetchFromFeedBridge(feedUrl);
    } else {
      posts = await fetchPublicProfileFallback(username);
      if (!posts) {
        resultStatus = "skipped";
        resultMessage =
          "Instagram public endpoint requires authentication. Add INSTAGRAM_ACCESS_TOKEN (Meta Graph API) or INSTAGRAM_FEED_URL in .env for automatic background sync.";
      }
    }
  } catch (err) {
    resultStatus = "error";
    resultMessage = err instanceof Error ? err.message : "Instagram sync failed.";
  }

  let imported = 0;
  let updated = 0;

  if (posts && posts.length > 0) {
    const autoPublish = process.env.INSTAGRAM_AUTO_PUBLISH !== "false";
    for (const post of posts) {
      const parsed = parseInstagramCaption(post.caption, post.publishedAt);
      const safePermalink = sanitizeExternalUrl(post.permalink);
      const [existing] = await db
        .select({ id: newsItems.id, coverObjectId: newsItems.coverObjectId })
        .from(newsItems)
        .where(eq(newsItems.instagramPostId, post.instagramPostId))
        .limit(1);

      if (existing) {
        const coverObjectId =
          existing.coverObjectId ??
          (await persistRemoteCover(
            post.imageUrl,
            post.instagramPostId,
            options?.actor?.id ?? null
          ));
        await db
          .update(newsItems)
          .set({
            title: parsed.title,
            summary: parsed.summary,
            category: parsed.category,
            externalUrl: safePermalink,
            coverObjectId,
            publishedAt: post.publishedAt,
            updatedAt: now,
          })
          .where(eq(newsItems.id, existing.id));
        updated += 1;
      } else {
        const coverObjectId = await persistRemoteCover(
          post.imageUrl,
          post.instagramPostId,
          options?.actor?.id ?? null
        );
        await db.insert(newsItems).values({
          title: parsed.title,
          summary: parsed.summary,
          category: parsed.category,
          sourceLabel: `@${username}`,
          sourceType: "instagram",
          instagramPostId: post.instagramPostId,
          externalUrl: safePermalink,
          coverObjectId,
          published: autoPublish,
          publishedAt: post.publishedAt,
          sortOrder: 0,
          createdBy: options?.actor?.id ?? null,
        });
        imported += 1;
      }
    }
    resultStatus = "ok";
    resultMessage = `Synced ${posts.length} posts from @${username} (${imported} new, ${updated} updated).`;
  } else if (posts && posts.length === 0 && resultStatus === "ok") {
    resultMessage = `Connected to @${username}; no new posts returned.`;
  }

  await db
    .insert(syncState)
    .values({
      key: IG_SYNC_KEY,
      lastSyncedAt: now,
      lastStatus: resultStatus,
      lastMessage: resultMessage,
      syncedCount: imported,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: syncState.key,
      set: {
        lastSyncedAt: now,
        lastStatus: resultStatus,
        lastMessage: resultMessage,
        syncedCount: imported,
        updatedAt: now,
      },
    });

  if (options?.actor) {
    await writeAuditLog({
      actor: options.actor,
      action: "instagram.sync",
      entityType: "sync_state",
      entityId: IG_SYNC_KEY,
      metadata: { status: resultStatus, provider, imported, updated },
      ipAddress: options.ipAddress ?? null,
    });
  }

  return {
    status: resultStatus,
    provider,
    message: resultMessage,
    imported,
    updated,
    lastSyncedAt: now.toISOString(),
  };
}

/** Triggers background Instagram sync (Graph API, feed URL, or public profile) when interval elapsed. */
export async function maybeTriggerBackgroundInstagramSync(options?: {
  awaitResult?: boolean;
  timeoutMs?: number;
}): Promise<void> {
  if (process.env.NODE_ENV === "test" || process.env.VITEST) return;

  const nowMs = Date.now();
  const intervalMinutes = Math.max(1, Number(process.env.INSTAGRAM_SYNC_INTERVAL_MINUTES || 5));
  const intervalMs = intervalMinutes * 60 * 1000;

  if (gSync.__caiIgSyncLock && nowMs - gSync.__caiIgSyncLock < 60_000) return;

  try {
    await ensureSchema();
    const db = getDb();
    const [row] = await db.select().from(syncState).where(eq(syncState.key, IG_SYNC_KEY)).limit(1);
    const lastMs = row?.lastSyncedAt ? row.lastSyncedAt.getTime() : 0;
    if (nowMs - lastMs < intervalMs) return;

    gSync.__caiIgSyncLock = nowMs;
    const syncPromise = syncInstagramPosts().catch(() => undefined);
    if (options?.awaitResult) {
      const timeoutMs = options.timeoutMs ?? 2500;
      await Promise.race([
        syncPromise,
        new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
      ]);
    } else {
      void syncPromise;
    }
  } catch {
    // Background sync must never fail public page rendering
  }
}
