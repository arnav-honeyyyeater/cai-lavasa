import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { mediaObjects } from "@/db/schema";

/** Verifies a referenced media UUID exists, belongs to public-media, and matches expected MIME type. */
export async function verifyPublicMediaId(
  id: string | null | undefined,
  kind: "image" | "pdf" | "any" = "any"
): Promise<string | null> {
  if (!id) return null;
  const db = getDb();
  const [obj] = await db
    .select({ id: mediaObjects.id, bucket: mediaObjects.bucket, mimeType: mediaObjects.mimeType })
    .from(mediaObjects)
    .where(eq(mediaObjects.id, id))
    .limit(1);

  if (!obj) return "Referenced media object does not exist.";
  if (obj.bucket !== "public-media") {
    return "Private media objects cannot be attached to public content.";
  }
  if (kind === "image" && !obj.mimeType.startsWith("image/")) {
    return "Referenced media object must be an image (JPEG, PNG, or WebP).";
  }
  if (kind === "pdf" && obj.mimeType !== "application/pdf") {
    return "Referenced media object must be a PDF document.";
  }
  return null;
}
