import { NextResponse } from "next/server";
import { getInstagramSyncStatus, maybeTriggerBackgroundInstagramSync } from "@/lib/instagram-sync";
import { getPublicNewsArchive } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export async function GET() {
  await maybeTriggerBackgroundInstagramSync({ awaitResult: true, timeoutMs: 2500 });
  const [items, syncStatus] = await Promise.all([
    getPublicNewsArchive(),
    getInstagramSyncStatus(),
  ]);

  return NextResponse.json(
    {
      items,
      handle: syncStatus.handle,
      syncedAt: syncStatus.lastSyncedAt,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
