import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export type StorageBucket = "public-media" | "private-docs";

export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

const ALLOWED_MIME: Record<string, { ext: string; maxBytes: number }> = {
  "image/jpeg": { ext: "jpg", maxBytes: MAX_IMAGE_UPLOAD_BYTES },
  "image/png": { ext: "png", maxBytes: MAX_IMAGE_UPLOAD_BYTES },
  "image/webp": { ext: "webp", maxBytes: MAX_IMAGE_UPLOAD_BYTES },
  "application/pdf": { ext: "pdf", maxBytes: MAX_UPLOAD_BYTES },
};

/** Inspect file magic bytes to prevent spoofed Content-Type XSS/executable uploads. */
export function detectVerifiedMime(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  if (buf.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "application/pdf";
  }
  return null;
}

export function validateUploadBuffer(buf: Buffer): { mimeType: string; ext: string } {
  const mimeType = detectVerifiedMime(buf);
  if (!mimeType || !ALLOWED_MIME[mimeType]) {
    throw new Error("Unsupported file format. Only JPEG, PNG, WebP, and PDF are allowed.");
  }
  const rule = ALLOWED_MIME[mimeType];
  if (buf.length > rule.maxBytes) {
    throw new Error(
      `File exceeds maximum allowed size (${Math.round(rule.maxBytes / (1024 * 1024))} MB).`
    );
  }
  return { mimeType, ext: rule.ext };
}

function getDriver(): "s3" | "local" {
  return process.env.STORAGE_DRIVER === "s3" ? "s3" : "local";
}

function getS3Client(): S3Client {
  return new S3Client({
    region: process.env.S3_REGION || "ap-south-1",
    endpoint: process.env.S3_ENDPOINT,
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== "false",
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
    },
  });
}

function bucketNameFor(bucket: StorageBucket): string {
  if (bucket === "public-media") return process.env.S3_BUCKET_PUBLIC || "public-media";
  return process.env.S3_BUCKET_PRIVATE || "private-docs";
}

export function localPathFor(bucket: StorageBucket, objectKey: string): string {
  if (
    !objectKey ||
    objectKey.includes("\0") ||
    objectKey.startsWith("/") ||
    objectKey.startsWith("\\") ||
    objectKey.includes("..")
  ) {
    throw new Error("Invalid object key path.");
  }
  const root = path.resolve(
    /*turbopackIgnore: true*/ process.cwd(),
    process.env.LOCAL_STORAGE_DIR || "./data/objects"
  );
  const bucketRoot = path.resolve(/*turbopackIgnore: true*/ root, bucket);
  const safeKey = objectKey.replace(/[^a-zA-Z0-9._/-]/g, "_");
  const resolved = path.resolve(/*turbopackIgnore: true*/ bucketRoot, safeKey);
  if (!resolved.startsWith(bucketRoot + path.sep)) {
    throw new Error("Invalid object key path.");
  }
  return resolved;
}

export async function putObject(params: {
  bucket: StorageBucket;
  folder: string;
  buffer: Buffer;
  originalName: string;
}): Promise<{
  bucket: StorageBucket;
  objectKey: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
}> {
  const { mimeType, ext } = validateUploadBuffer(params.buffer);
  const sha256 = crypto.createHash("sha256").update(params.buffer).digest("hex");
  const cleanFolder = params.folder.replace(/[^a-zA-Z0-9_-]/g, "") || "uploads";
  const objectKey = `${cleanFolder}/${Date.now()}-${crypto.randomUUID()}.${ext}`;

  if (getDriver() === "s3") {
    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: bucketNameFor(params.bucket),
        Key: objectKey,
        Body: params.buffer,
        ContentType: mimeType,
        Metadata: {
          "original-name": params.originalName.slice(0, 180),
          sha256,
        },
      })
    );
  } else {
    const dest = localPathFor(params.bucket, objectKey);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, params.buffer);
  }

  return {
    bucket: params.bucket,
    objectKey,
    mimeType,
    sizeBytes: params.buffer.length,
    sha256,
  };
}

export async function readObjectBytes(
  bucket: StorageBucket,
  objectKey: string
): Promise<Buffer> {
  if (getDriver() === "s3") {
    const client = getS3Client();
    const res = await client.send(
      new GetObjectCommand({
        Bucket: bucketNameFor(bucket),
        Key: objectKey,
      })
    );
    if (!res.Body) throw new Error("Object not found");
    const chunks: Uint8Array[] = [];
    for await (const chunk of res.Body as AsyncIterable<Uint8Array>) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }
  const src = localPathFor(bucket, objectKey);
  return fs.readFile(src);
}

export async function getSignedObjectUrl(
  bucket: StorageBucket,
  objectKey: string,
  expiresInSeconds = 300
): Promise<string | null> {
  if (getDriver() !== "s3") return null;
  const client = getS3Client();
  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: bucketNameFor(bucket),
      Key: objectKey,
    }),
    { expiresIn: expiresInSeconds }
  );
}

export async function deleteObject(
  bucket: StorageBucket,
  objectKey: string
): Promise<void> {
  if (getDriver() === "s3") {
    const client = getS3Client();
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucketNameFor(bucket),
        Key: objectKey,
      })
    );
    return;
  }
  const target = localPathFor(bucket, objectKey);
  await fs.unlink(target).catch(() => undefined);
}
