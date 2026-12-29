import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { mediaObjects } from "@/db/schema";
import { MAX_UPLOAD_BYTES, putObject, type StorageBucket } from "@/lib/storage";
import { getClientIp, requireApiRole, writeAuditLog } from "@/lib/security";

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(req, ["root", "documentation", "newsletter"]);
  if ("error" in auth) return auth.error;

  const form = await req.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "Multipart form data required." }, { status: 400 });
  }

  const file = form.get("file");
  const requestedBucket = String(form.get("bucket") || "public-media");
  const folder = String(form.get("folder") || "uploads");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "File field is required." }, { status: 400 });
  }
  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "File must be between 1 byte and 25 MB." },
      { status: 400 }
    );
  }

  const bucket: StorageBucket =
    requestedBucket === "private-docs" ? "private-docs" : "public-media";

  // Enforce bucket permissions per role
  if (bucket === "private-docs" && auth.user.role === "newsletter") {
    return NextResponse.json({ error: "Forbidden bucket for newsletter role." }, { status: 403 });
  }
  if (bucket === "public-media" && auth.user.role === "documentation") {
    return NextResponse.json(
      { error: "Documentation account may only upload to private-docs." },
      { status: 403 }
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await putObject({
      bucket,
      folder,
      buffer,
      originalName: file.name || "upload",
    });

    const db = getDb();
    const [row] = await db
      .insert(mediaObjects)
      .values({
        bucket: stored.bucket,
        objectKey: stored.objectKey,
        originalName: file.name.slice(0, 180) || "upload",
        mimeType: stored.mimeType,
        sizeBytes: stored.sizeBytes,
        sha256: stored.sha256,
        uploadedBy: auth.user.id,
      })
      .returning();

    await writeAuditLog({
      actor: auth.user,
      action: "media.upload",
      entityType: "media_object",
      entityId: row.id,
      metadata: { bucket, mimeType: stored.mimeType, sizeBytes: stored.sizeBytes },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({
      object: row,
      url: `/api/media/${row.id}`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
