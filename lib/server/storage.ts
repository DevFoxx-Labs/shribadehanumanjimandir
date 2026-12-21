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

/* ---------- Seva proofs (Plan E3/E4): private, never public-cacheable ---------- */

const proofKey = /^proofs\/[A-Za-z0-9_-]{32}\.(mp4|mov|jpg|png|webp)$/;

function proofUrl(base: string, key: string): string {
  if (!proofKey.test(key)) throw new Error("invalid object key");
  return `${base}/${key}`;
}

/** The R2 origin the admin page's CSP must allow for the direct browser upload (connect-src). */
export function storageOrigin(): string | null {
  const s = r2();
  return s ? new URL(s.base).origin : null;
}

/** What server/seva/proofs.ts needs; null when R2 isn't configured (uploads refused). */
export function proofStorage(): import("@/server/seva/proofs").ProofStorage | null {
  const s = r2();
  if (!s) return null;
  return {
    async presignPut(key, contentType, expiresSeconds) {
      const url = new URL(proofUrl(s.base, key));
      url.searchParams.set("X-Amz-Expires", String(expiresSeconds));
      const signed = await s.client.sign(url.toString(), { method: "PUT", headers: { "Content-Type": contentType }, aws: { signQuery: true } });
      return signed.url;
    },
    async head(key) {
      const res = await s.client.fetch(proofUrl(s.base, key), { method: "HEAD", signal: AbortSignal.timeout(10_000) });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`storage head failed (${res.status})`);
      return { size: Number(res.headers.get("content-length") ?? 0), contentType: res.headers.get("content-type") };
    },
    async readStart(key, bytes) {
      const res = await s.client.fetch(proofUrl(s.base, key), { headers: { Range: `bytes=0-${bytes - 1}` }, signal: AbortSignal.timeout(10_000) });
      if (!res.ok) return null;
      return new Uint8Array(await res.arrayBuffer()).slice(0, bytes);
    },
    async remove(key) {
      const res = await s.client.fetch(proofUrl(s.base, key), { method: "DELETE", signal: AbortSignal.timeout(10_000) });
      if (!res.ok && res.status !== 404) throw new Error(`storage delete failed (${res.status})`);
    },
  };
}

/** Streams a proof to the devotee (Range passed through so videos can seek). */
export async function streamProof(key: string, range: string | null): Promise<Response | null> {
  const s = r2();
  if (!s) return null;
  const headers: Record<string, string> = {};
  if (range && /^bytes=\d*-\d*$/.test(range)) headers.Range = range;
  const res = await s.client.fetch(proofUrl(s.base, key), { headers, signal: AbortSignal.timeout(30_000) });
  return res.ok || res.status === 206 ? res : null;
}
