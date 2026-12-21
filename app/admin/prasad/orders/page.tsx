import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { AdminLoading, AdminScreen, Empty, Field, inputClass, NotAllowed, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/staff";
import { listOrdersForStaff } from "@/server/prasad/orders";
import { cancelOrderAction, deliveredAction, dispatchAction, packAction, readyAction } from "../actions";

export const metadata = { title: "प्रसाद ऑर्डर · Prasad orders" };

export default function Page({ searchParams }: PageProps<"/admin/prasad/orders">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen searchParams={searchParams} />
    </Suspense>
  );
}

const statusText: Record<string, string> = {
  placed: "नया · New",
  packed: "पैक · Packed",
  dispatched: "भेजा · Dispatched",
  delivered: "पहुँचा · Delivered",
  ready: "काउंटर पर · Ready",
  collected: "दिया गया · Collected",
  cancelled: "रद्द · Cancelled",
  refunded: "धनवापसी · Refunded",
};
const filters: { label: string; q: string }[] = [
  { label: "खुले · Open", q: "" },
  { label: "डिलीवरी · Delivery", q: "?mode=delivery" },
  { label: "काउंटर · Pickup", q: "?mode=pickup" },
  { label: "भेजे गए · Dispatched", q: "?status=dispatched" },
  { label: "पूरे · Delivered", q: "?status=delivered" },
  { label: "रद्द · Cancelled", q: "?status=cancelled" },
];
type ShipTo = { name?: string; phone?: string; line1?: string; line2?: string | null; city?: string; state?: string; pincode?: string } | null;

/**
 * Prasad order queue (Plan G2/G3): packing list with the ship-to and gift message, then
 * dispatch (courier + tracking → the devotee is told), delivered, ready at the counter, or
 * cancel with a reason (full refund). Each button is one service move the DB trigger allows.
 */
async function Screen({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await requireStaff();
  if (!s.may("prasad.orders")) return <NotAllowed />;
  const q = await searchParams;
  const status = typeof q.status === "string" ? q.status : null;
  const mode = typeof q.mode === "string" ? q.mode : null;
  const rows = await listOrdersForStaff(s.ctx.db, s.actor, { status, mode });
  const cancel = s.may("prasad.cancel");
  return (
    <AdminScreen title="प्रसाद ऑर्डर · Prasad orders">
      <nav aria-label="फ़िल्टर · Filters" className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <Link key={f.q} href={`/admin/prasad/orders${f.q}`} className="inline-flex min-h-11 items-center rounded-full border border-rd-line bg-white px-4 text-[14.5px] font-semibold text-sindoor-dark hover:bg-cream-2">
            {f.label}
          </Link>
        ))}
      </nav>
      {rows.length ? (
        rows.map((o) => {
          const to = o.shipTo as ShipTo;
          return (
            <Panel key={o.id} title={`${o.code} · ${statusText[o.status] ?? o.status}`}>
              <div className="grid gap-2 text-[15.5px] text-rd-ink">
                <p>
                  <b>{o.titleHi}</b> × {o.qty} · {o.mode === "delivery" ? "डिलीवरी · Delivery" : "काउंटर · Pickup"}
                  {o.etaDays ? ` · ${o.etaDays} दिन · days` : ""}
                </p>
                <p className="text-[14px] text-rd-ink-2">{o.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
                {to ? (
                  <address className="not-italic">
                    {o.gift ? <b>उपहार · Gift → </b> : null}
                    {to.name} · {to.line1}
                    {to.line2 ? `, ${to.line2}` : ""}, {to.city}, {to.state} {to.pincode}
                    {to.phone ? ` · ${to.phone}` : ""}
                  </address>
                ) : null}
                {o.giftMessage ? <p className="rounded-lg bg-cream-2 px-3 py-2">“{o.giftMessage}”</p> : null}
                {o.courier ? (
                  <p>
                    {o.courier} · {o.tracking}
                  </p>
                ) : null}
              </div>
              <div className="mt-4 grid gap-3">
                {o.status === "placed" ? (
                  <ActionForm action={packAction} submit="पैक हुआ · Mark packed" variant="quiet">
                    <input type="hidden" name="id" value={o.id} />
                  </ActionForm>
                ) : null}
                {o.mode === "delivery" && (o.status === "placed" || o.status === "packed") ? (
                  <ActionForm action={dispatchAction} submit="भेजा गया · Mark dispatched">
                    <input type="hidden" name="id" value={o.id} />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="कूरियर · Courier">
                        <input name="courier" required minLength={2} maxLength={40} className={inputClass} />
                      </Field>
                      <Field label="ट्रैकिंग सं. · Tracking no.">
                        <input name="tracking" required pattern="[A-Za-z0-9\-]{4,40}" maxLength={40} className={inputClass} lang="en" />
                      </Field>
                    </div>
                  </ActionForm>
                ) : null}
                {o.status === "dispatched" ? (
                  <ActionForm action={deliveredAction} submit="पहुँच गया · Mark delivered">
                    <input type="hidden" name="id" value={o.id} />
                  </ActionForm>
                ) : null}
                {o.mode === "pickup" && (o.status === "placed" || o.status === "packed") ? (
                  <ActionForm action={readyAction} submit="काउंटर पर तैयार · Mark ready">
                    <input type="hidden" name="id" value={o.id} />
                  </ActionForm>
                ) : null}
                {cancel && (o.status === "placed" || o.status === "packed" || (o.mode === "pickup" && o.status === "ready")) ? (
                  <details>
                    <summary className="min-h-11 cursor-pointer py-2 font-semibold text-sindoor-dark">रद्द करें (पूरी धनवापसी) · Cancel (full refund)</summary>
                    <ActionForm action={cancelOrderAction} submit="रद्द करें · Cancel order" variant="quiet">
                      <input type="hidden" name="id" value={o.id} />
                      <Field label="कारण · Reason" hint="5–200">
                        <input name="reason" required minLength={5} maxLength={200} className={inputClass} />
                      </Field>
                    </ActionForm>
                  </details>
                ) : null}
              </div>
            </Panel>
          );
        })
      ) : (
        <Empty>कोई ऑर्डर नहीं · No orders here.</Empty>
      )}
    </AdminScreen>
  );
}
