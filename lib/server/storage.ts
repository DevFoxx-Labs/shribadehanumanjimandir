import "server-only";
import { AwsClient } from "aws4fetch";

/**
 * Object storage: Cloudflare R2 (S3 API), private bucket. Files are served through our own
 * route (/media/…), so pages never load a third-party origin. Fail closed: without all four
 * R2_* variables, uploads are refused and media URLs 404.
 */
type R2 = { client: AwsClient; base: string };

function r2(): R2 | null {
  const account = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET?.trim();
  if (!account || !accessKeyId || !secretAccessKey || !bucket) return null;
  if (!/^[a-f0-9]{32}$/.test(account) || !/^[a-z0-9][a-z0-9-]{2,62}$/.test(bucket)) return null;
  return { client: new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region: "auto" }), base: `https://${account}.r2.cloudflarestorage.com/${bucket}` };
}

export function storageConfigured(): boolean {
  return r2() !== null;
}

/** Keys are server-chosen (`shringar/<random>`); this guard stops any path tricks anyway. */
function objectUrl(base: string, key: string): string {
  if (!/^[a-z]+\/[A-Za-z0-9_-]{16,64}(-\d{3,4})?\.webp$/.test(key)) throw new Error("invalid object key");
  return `${base}/${key}`;
}

export async function putObject(key: string, body: Uint8Array, contentType: string): Promise<void> {
  const s = r2();
  if (!s) throw new Error("storage not configured");
  const res = await s.client.fetch(objectUrl(s.base, key), {
    method: "PUT",
    body: body as unknown as BodyInit,
    headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=31536000, immutable" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`storage upload failed (${res.status})`);
}

export async function getObject(key: string): Promise<Response | null> {
  const s = r2();
  if (!s) return null;
  const res = await s.client.fetch(objectUrl(s.base, key), { signal: AbortSignal.timeout(10_000) });
  return res.ok ? res : null;
}
