import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { ensureSchema } from "@/db";
import { mediaObjects } from "@/db/schema";
import { getSessionUserFromToken, hasRole, SESSION_COOKIE_NAME } from "@/lib/auth";
import { readObjectBytes, type StorageBucket } from "@/lib/storage";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid media id." }, { status: 400 });
  }

  await ensureSchema();
  const db = getDb();
  const [obj] = await db
    .select()
    .from(mediaObjects)
    .where(eq(mediaObjects.id, id))
    .limit(1);

  if (!obj) {
    return NextResponse.json({ error: "Media object not found." }, { status: 404 });
  }

  if (obj.bucket === "private-docs") {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const user = await getSessionUserFromToken(token);
    if (!hasRole(user, ["root", "documentation"])) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
  }

  try {
    const bytes = await readObjectBytes(obj.bucket as StorageBucket, obj.objectKey);
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": obj.mimeType,
        "Content-Length": String(bytes.length),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control":
          obj.bucket === "public-media"
            ? "public, max-age=31536000, immutable"
            : "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Stored object unavailable." }, { status: 404 });
  }
}
