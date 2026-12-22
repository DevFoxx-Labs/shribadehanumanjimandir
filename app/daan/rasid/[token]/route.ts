import { getDb } from "@/lib/server/db";
import { receiptResponse } from "@/lib/server/receipt";
import { requestMeta } from "@/lib/server/staff";
import { brand, commerceReady } from "@/lib/site";
import { loadKey } from "@/server/auth/crypto";
import { hit } from "@/server/auth/throttle";
import { checkReceiptToken, getReceipt } from "@/server/daan/donations";

/**
 * A donation receipt by signed link (Plan F3): /daan/rasid/<donationId>.<exp>.<sig>, valid 30
 * days (the donor's account makes new ones: /khata/daan). The PDF is drawn from the stored,
 * append-only receipt row. Anything wrong = the same 404, so links can't be probed.
 */
const gone = () =>
  new Response("यह रसीद-लिंक मान्य नहीं है या समाप्त हो गया है। अपने खाते (/khata/daan) से रसीद डाउनलोड करें।\nThis receipt link is not valid or has expired. Download it from your account (/khata/daan).", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "X-Content-Type-Options": "nosniff" },
  });

export async function GET(_request: Request, { params }: RouteContext<"/daan/rasid/[token]">) {
  if (!commerceReady(process.env) || !brand.features.donations) return gone();
  const db = await getDb();
  if (!db) return gone();
  let key: Buffer;
  try {
    key = loadKey(process.env.AUTH_ENCRYPTION_KEY, process.env.AUTH_ENCRYPTION_KEY_PREVIOUS);
  } catch {
    return gone();
  }
  const meta = await requestMeta();
  if (!(await hit(db, `rasid:ip:${meta.ipMasked ?? "none"}`, 60, 15 * 60, meta.now)).allowed) return new Response(null, { status: 429, headers: { "Retry-After": "900" } });
  const { token } = await params;
  const id = checkReceiptToken(key, token, meta.now);
  const receipt = id ? await getReceipt(db, id) : null;
  return receipt ? receiptResponse(receipt) : gone();
}
