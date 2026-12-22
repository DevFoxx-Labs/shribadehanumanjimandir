import { getDb } from "@/lib/server/db";
import { requestMeta } from "@/lib/server/staff";
import { streamProof } from "@/lib/server/storage";
import { brand, commerceReady } from "@/lib/site";
import { loadKey } from "@/server/auth/crypto";
import { hit } from "@/server/auth/throttle";
import { resolveProofLink } from "@/server/seva/proofs";

/**
 * Proof of a seva (Plan E4, PRD SEVA-13): /seva/praman/<bookingId>.<exp>.<sig>. The signed link
 * (7 days, re-issued from the account until day 90) is the only key; the object streams from
 * the private bucket through our own origin, so no third-party URL reaches the devotee. Served
 * with our stored type, nosniff, no caching, never indexed. Anything wrong = the same 404.
 */
const gone = () =>
  new Response("यह लिंक मान्य नहीं है या समाप्त हो गया है। अपनी बुकिंग (/khata/seva) से नया लिंक लें।\nThis link is not valid or has expired. Get a fresh one from your bookings (/khata/seva).", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "X-Content-Type-Options": "nosniff" },
  });

export async function GET(request: Request, { params }: RouteContext<"/seva/praman/[token]">) {
  if (!commerceReady(process.env) || !brand.features.sevaBooking) return gone();
  const db = await getDb();
  if (!db) return gone();
  let key: Buffer;
  try {
    key = loadKey(process.env.AUTH_ENCRYPTION_KEY, process.env.AUTH_ENCRYPTION_KEY_PREVIOUS);
  } catch {
    return gone();
  }
  const meta = await requestMeta();
  // Video players ask in many ranges; this only stops link-guessing floods.
  if (!(await hit(db, `praman:ip:${meta.ipMasked ?? "none"}`, 600, 15 * 60, meta.now)).allowed) return new Response(null, { status: 429, headers: { "Retry-After": "900" } });
  const { token } = await params;
  const proof = await resolveProofLink(db, key, token, meta.now);
  if (!proof) return gone();
  const upstream = await streamProof(proof.objectKey, request.headers.get("range"));
  if (!upstream?.body) return gone();
  const headers = new Headers({
    "Content-Type": proof.contentType,
    "Content-Disposition": "inline",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; sandbox",
    "Accept-Ranges": "bytes",
  });
  for (const h of ["content-length", "content-range"]) {
    const v = upstream.headers.get(h);
    if (v) headers.set(h, v);
  }
  return new Response(upstream.body, { status: upstream.status === 206 ? 206 : 200, headers });
}
