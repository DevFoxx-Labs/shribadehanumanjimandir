/**
 * Signed links (Plan E4, E6). HMAC-SHA256 with the server key (AUTH_ENCRYPTION_KEY), checked in
 * constant time; no DB row needed, nothing guessable.
 *  - Proof link: /seva/praman/<bookingId>.<exp>.<sig>, valid 7 days, bound to the proof id so a
 *    re-upload or purge ends old links. Re-issued from the devotee's account until day 90.
 *  - Entry pass: <code>.<sig> in the counter QR (SEVA-16). Not a darshan queue pass.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const PROOF_LINK_MS = 7 * 24 * 60 * 60 * 1000;
export const PROOF_KEEP_MS = 90 * 24 * 60 * 60 * 1000;

function mac(key: Buffer, data: string, len: number): string {
  return createHmac("sha256", key).update(data).digest("base64url").slice(0, len);
}

function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function proofToken(key: Buffer, bookingId: string, proofId: string, expiresAt: Date): string {
  const exp = Math.floor(expiresAt.getTime() / 1000);
  return `${bookingId}.${exp}.${mac(key, `proof:v1:${bookingId}:${proofId}:${exp}`, 32)}`;
}

/** Splits a token; the signature is checked by `proofTokenValid` once the proof id is known. */
export function parseProofToken(token: string): { bookingId: string; exp: number; sig: string } | null {
  const m = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(\d{10})\.([A-Za-z0-9_-]{32})$/.exec(token);
  return m ? { bookingId: m[1], exp: Number(m[2]), sig: m[3] } : null;
}

export function proofTokenValid(key: Buffer, t: { bookingId: string; exp: number; sig: string }, proofId: string, now: Date): boolean {
  return t.exp * 1000 > now.getTime() && same(t.sig, mac(key, `proof:v1:${t.bookingId}:${proofId}:${t.exp}`, 32));
}

export function entryToken(key: Buffer, bookingId: string, code: string): string {
  return `${code}.${mac(key, `entry:v1:${bookingId}:${code}`, 16)}`;
}

export function parseEntryToken(token: string): { code: string; sig: string } | null {
  const m = /^(BH-[A-HJ-NP-Z2-9]{8})\.([A-Za-z0-9_-]{16})$/.exec(token);
  return m ? { code: m[1], sig: m[2] } : null;
}

export function entryTokenValid(key: Buffer, bookingId: string, t: { code: string; sig: string }): boolean {
  return same(t.sig, mac(key, `entry:v1:${bookingId}:${t.code}`, 16));
}
