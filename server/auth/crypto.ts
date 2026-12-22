/**
 * Seals small secrets at rest (TOTP secrets, full PANs) with AES-256-GCM. The key is
 * `AUTH_ENCRYPTION_KEY`: 32 random bytes, base64. Missing or wrong length → throws (fail closed).
 * Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
 *
 * Rotation (docs/runbooks/key-rotation.md): put the new key in AUTH_ENCRYPTION_KEY and the old
 * one(s) in AUTH_ENCRYPTION_KEY_PREVIOUS (comma-separated). Sealing and signing use only the
 * current key; `open()` also tries the previous ones, because sealed PANs sit in append-only
 * rows that can never be re-sealed. Signed links made with an old key simply stop working.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";

/** Previous keys that `open()` may also try, attached to the current key's Buffer. */
const previousKeys = new WeakMap<Buffer, readonly Buffer[]>();

function oneKey(value: string, name: string): Buffer {
  const key = Buffer.from(value.trim(), "base64");
  if (key.length !== 32) throw new Error(`${name} must be 32 random bytes, base64-encoded`);
  return key;
}

/**
 * The current key, plus any previous keys from `previous` (comma-separated). A malformed
 * previous key throws too (fail closed: a typo must not silently lose the old secrets).
 */
export function loadKey(value: string | undefined, previous?: string | undefined): Buffer {
  const key = oneKey(value ?? "", "AUTH_ENCRYPTION_KEY");
  const old = (previous ?? "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean)
    .map((v) => oneKey(v, "AUTH_ENCRYPTION_KEY_PREVIOUS"))
    .filter((k) => !k.equals(key));
  if (old.length) previousKeys.set(key, old);
  return key;
}

export function seal(plain: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), ct.toString("base64url")].join(".");
}

function openOne(iv: string, tag: string, ct: string, key: Buffer): string {
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ct, "base64url")), decipher.final()]).toString("utf8");
}

/** Opens with the current key, else a previous one. `stale` = it needed a previous key. */
export function openWithKeyring(sealed: string, key: Buffer): { plain: string; stale: boolean } {
  const [v, iv, tag, ct] = sealed.split(".");
  if (v !== "v1" || !iv || !tag || !ct) throw new Error("unknown sealed format");
  try {
    return { plain: openOne(iv, tag, ct, key), stale: false };
  } catch (first) {
    for (const old of previousKeys.get(key) ?? []) {
      try {
        return { plain: openOne(iv, tag, ct, old), stale: true };
      } catch {
        // try the next one
      }
    }
    throw first;
  }
}

export function open(sealed: string, key: Buffer): string {
  return openWithKeyring(sealed, key).plain;
}

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
export const randomToken = () => randomBytes(32).toString("base64url");

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** IPv4 → last octet zeroed; IPv6 → first 3 groups. Logs never hold a full address. */
export function maskIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  const v = ip.trim();
  if (/^\d+\.\d+\.\d+\.\d+$/.test(v)) return v.replace(/\.\d+$/, ".0");
  if (v.includes(":")) return `${v.split(":").slice(0, 3).join(":")}::`;
  return null;
}
