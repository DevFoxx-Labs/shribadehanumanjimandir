import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { ProductFields } from "@/components/admin/prasad-fields";
import { AdminLoading, AdminScreen, Empty, Field, inputClass, NotAllowed, Panel } from "@/components/admin/ui";
import { formatPaise } from "@/lib/money";
import { requireStaff } from "@/lib/server/staff";
import { brand } from "@/lib/site";
import { fyOf } from "@/server/daan/rules";
import { getSettings, listProductsForStaff, pincodeCount } from "@/server/prasad/catalog";
import { prasadQueue } from "@/server/prasad/orders";
import { createProductAction, replacePincodesAction, saveSettingsAction } from "./actions";

export const metadata = { title: "प्रसाद · Prasad" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen />
    </Suspense>
  );
}

const rupees = (p: number | null | undefined) => (p === null || p === undefined ? undefined : (p / 100).toFixed(2).replace(/\.00$/, ""));
const link = "inline-flex min-h-12 items-center rounded-full border border-rd-line bg-white px-5 font-semibold text-sindoor-dark hover:bg-cream-2";

/** Prasad (Plan G1–G3): products, stock, delivery settings, pincode list; links to orders and the counter. */
async function Screen() {
  const s = await requireStaff();
  if (!s.may("prasad.manage") && !s.may("prasad.orders") && !s.may("prasad.pickup")) return <NotAllowed />;
  const manage = s.may("prasad.manage");
  const [products, settings, pins, queue] = await Promise.all([manage ? listProductsForStaff(s.ctx.db) : [], manage ? getSettings(s.ctx.db) : null, manage ? pincodeCount(s.ctx.db) : 0, prasadQueue(s.ctx.db)]);
  const taxInvoice = brand.trust.gst?.mode === "tax_invoice";
  return (
    <AdminScreen title="प्रसाद · Prasad">
      {!brand.features.prasadShop ? (
        <p className="rounded-xl bg-peach px-4 py-3 text-[15px] text-sindoor-dark">
          ऑनलाइन प्रसाद अभी बंद है (फ़्लैग, FSSAI या CA का GST निर्णय बाकी); यहाँ तैयारी कर सकते हैं · Online prasad is switched off (flag, FSSAI or the CA&apos;s GST decision pending); you can prepare it here.
        </p>
      ) : null}
      <Panel title="आज का काम · Today">
        <p className="text-[16px] text-rd-ink">
          भेजने हैं · To dispatch: <b>{queue.toDispatch}</b> · काउंटर हेतु तैयार करने हैं · To get ready: <b>{queue.toReady}</b> · काउंटर पर · At the counter: <b>{queue.ready}</b>
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {s.may("prasad.orders") ? (
            <Link href="/admin/prasad/orders" className={link}>
              ऑर्डर · Orders
            </Link>
          ) : null}
          {s.may("prasad.pickup") ? (
            <Link href="/admin/prasad/pickup" className={link}>
              काउंटर · Pickup counter
            </Link>
          ) : null}
          {s.may("ledger.export") ? (
            <a href={`/admin/prasad/invoices?fy=${fyOf(new Date())}`} className={link}>
              बिक्री रजिस्टर CSV (इस वर्ष) · Sales register CSV (this FY)
            </a>
          ) : null}
        </div>
      </Panel>

      {manage ? (
        <>
          <Panel title="प्रसाद सूची · Products">
            {products.length ? (
              <ul className="grid gap-3">
                {products.map(({ p, capacity, held, booked }) => (
                  <li key={p.id}>
                    <Link href={`/admin/prasad/${p.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rd-line p-3 hover:border-gold">
                      <span className="font-semibold text-rd-ink">
                        {p.titleHi} · {p.titleEn}
                      </span>
                      <span className="text-[14.5px] text-rd-ink-2">
                        {formatPaise(p.pricePaise, "hi")} · स्टॉक · stock {capacity - held - booked} · {p.published ? "प्रकाशित · Published" : "अप्रकाशित · Draft"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>अभी कोई प्रसाद नहीं · No products yet.</Empty>
            )}
          </Panel>

          <Panel title="नया प्रसाद · New product">
            <ActionForm action={createProductAction} submit="प्रसाद जोड़ें · Add product">
              <ProductFields taxInvoice={taxInvoice} />
            </ActionForm>
          </Panel>

          <Panel title="डिलीवरी व काउंटर · Delivery and pickup">
            <ActionForm action={saveSettingsAction} submit="सहेजें · Save">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex min-h-12 items-center gap-3 text-[15px] font-semibold text-rd-ink sm:col-span-2">
                  <input type="checkbox" name="deliveryOn" defaultChecked={settings?.deliveryOn} className="size-5" />
                  घर डिलीवरी चालू · Home delivery on (पिनकोड सूची भी चाहिए · needs the pincode list)
                </label>
                <Field label="डिलीवरी शुल्क प्रति पता (₹) · Delivery fee per address (₹)" hint="0 = निःशुल्क · free">
                  <input name="deliveryFee" inputMode="decimal" maxLength={8} defaultValue={rupees(settings?.deliveryFeePaise)} className={inputClass} />
                </Field>
                <Field label="इससे अधिक पर निःशुल्क (₹, वैकल्पिक) · Free above (₹, optional)">
                  <input name="freeAbove" inputMode="decimal" maxLength={10} defaultValue={rupees(settings?.freeAbovePaise)} className={inputClass} />
                </Field>
                <Field label="शुल्क SAC/HSN · Fee SAC/HSN" hint={taxInvoice ? "कर बीजक हेतु ज़रूरी · Required for a tax invoice" : "वैकल्पिक · Optional"}>
                  <input name="feeHsn" inputMode="numeric" pattern="[0-9]{4,8}" maxLength={8} defaultValue={settings?.feeHsn ?? undefined} className={inputClass} />
                </Field>
                <Field label="शुल्क GST % · Fee GST %">
                  <select name="feeGstRatePercent" defaultValue={settings?.feeGstRatePercent ?? ""} className={inputClass}>
                    <option value="">—</option>
                    {[0, 5, 12, 18, 28].map((r) => (
                      <option key={r} value={r}>
                        {r}%
                      </option>
                    ))}
                  </select>
                </Field>
                <label className="flex min-h-12 items-center gap-3 text-[15px] font-semibold text-rd-ink sm:col-span-2">
                  <input type="checkbox" name="pickupOn" defaultChecked={settings?.pickupOn} className="size-5" />
                  काउंटर से लेना चालू · Counter pickup on
                </label>
                <Field label="काउंटर कहाँ है (हिंदी) · Pickup place (Hindi)">
                  <input name="pickupWhereHi" maxLength={160} defaultValue={settings?.pickupWhereHi ?? undefined} className={inputClass} lang="hi" />
                </Field>
                <Field label="Pickup place (English)">
                  <input name="pickupWhereEn" maxLength={160} defaultValue={settings?.pickupWhereEn ?? undefined} className={inputClass} lang="en" />
                </Field>
              </div>
            </ActionForm>
          </Panel>

          <Panel title={`पिनकोड सूची · Pincode list (${pins})`}>
            <p className="mb-3 text-[14.5px] text-rd-ink-2">
              CSV: हर पंक्ति में &quot;pincode,days&quot; (दिन 1–30)। नई सूची पुरानी को पूरी तरह बदल देती है; गलत पंक्ति हो तो कुछ नहीं बदलता। · One &quot;pincode,days&quot; per line (days 1–30). A new list replaces the old one; one bad line changes nothing.
            </p>
            <ActionForm action={replacePincodesAction} submit="सूची बदलें · Replace list">
              <Field label="CSV फ़ाइल · CSV file (≤ 600 KB)">
                <input type="file" name="file" accept=".csv,text/csv,text/plain" className="min-h-12 text-[15px]" />
              </Field>
              <Field label="दिन (जिन पंक्तियों में न हों) · Days for lines without them" hint="वैकल्पिक · Optional">
                <input name="defaultDays" type="number" min={1} max={30} className={inputClass} />
              </Field>
            </ActionForm>
          </Panel>
        </>
      ) : null}
    </AdminScreen>
  );
}
