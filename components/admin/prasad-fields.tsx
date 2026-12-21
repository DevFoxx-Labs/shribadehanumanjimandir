import { Field, inputClass } from "@/components/admin/ui";
import type { ProductRow } from "@/server/prasad/catalog";

/**
 * Product fields for /admin/prasad (Plan G1, PRASAD-10). Every value is the temple's own: no
 * defaults are invented. Food needs weight, ingredients and shelf life (FSS labelling); the
 * sanctum note is shown to devotees only when staff write it (it must be true).
 */
const rupees = (p: number | undefined) => (p === undefined ? undefined : (p / 100).toFixed(2).replace(/\.00$/, ""));

export function ProductFields({ p, taxInvoice }: { p?: ProductRow; taxInvoice: boolean }) {
  const check = "size-5 accent-[var(--color-sindoor)]";
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="पता (slug) · URL slug" hint="a-z, 0-9, - · जैसे besan-laddoo">
        <input name="slug" required pattern="[a-z0-9][a-z0-9-]{1,58}[a-z0-9]" maxLength={60} defaultValue={p?.slug} className={inputClass} lang="en" />
      </Field>
      <Field label="क्रम · Order">
        <input name="position" type="number" min={0} max={99} defaultValue={p?.position ?? 0} className={inputClass} />
      </Field>
      <Field label="हिंदी नाम · Hindi name">
        <input name="titleHi" required maxLength={60} defaultValue={p?.titleHi} className={inputClass} lang="hi" />
      </Field>
      <Field label="English name">
        <input name="titleEn" required maxLength={60} defaultValue={p?.titleEn} className={inputClass} lang="en" />
      </Field>
      <Field label="विवरण (हिंदी)">
        <textarea name="summaryHi" required maxLength={300} defaultValue={p?.summaryHi} className={`${inputClass} min-h-24 py-2`} lang="hi" />
      </Field>
      <Field label="Description (English)">
        <textarea name="summaryEn" required maxLength={300} defaultValue={p?.summaryEn} className={`${inputClass} min-h-24 py-2`} lang="en" />
      </Field>
      <Field label="मूल्य (₹, GST सहित) · Price (₹, incl. GST)">
        <input name="price" required inputMode="decimal" maxLength={10} defaultValue={rupees(p?.pricePaise)} className={inputClass} />
      </Field>
      <Field label="प्रति ऑर्डर अधिकतम · Max per order" hint="1–20">
        <input name="maxPerOrder" type="number" required min={1} max={20} defaultValue={p?.maxPerOrder} className={inputClass} />
      </Field>
      <label className="flex min-h-12 items-center gap-3 text-[15px] font-semibold text-rd-ink">
        <input type="checkbox" name="delivery" defaultChecked={p?.delivery} className={check} />
        घर डिलीवरी · Home delivery
      </label>
      <label className="flex min-h-12 items-center gap-3 text-[15px] font-semibold text-rd-ink">
        <input type="checkbox" name="pickup" defaultChecked={p?.pickup} className={check} />
        काउंटर से लेना · Counter pickup
      </label>
      <label className="flex min-h-12 items-center gap-3 text-[15px] font-semibold text-rd-ink sm:col-span-2">
        <input type="checkbox" name="isFood" defaultChecked={p ? p.isFood : true} className={check} />
        खाद्य वस्तु (वज़न, सामग्री, अवधि ज़रूरी) · Food item (weight, ingredients, shelf life required)
      </label>
      <Field label="वज़न (ग्राम) · Weight (g)">
        <input name="weightGrams" type="number" min={1} max={100000} defaultValue={p?.weightGrams ?? undefined} className={inputClass} />
      </Field>
      <Field label="उपयोग अवधि (दिन) · Shelf life (days)">
        <input name="shelfLifeDays" type="number" min={1} max={3650} defaultValue={p?.shelfLifeDays ?? undefined} className={inputClass} />
      </Field>
      <Field label="सामग्री (हिंदी)">
        <input name="ingredientsHi" maxLength={300} defaultValue={p?.ingredientsHi ?? undefined} className={inputClass} lang="hi" />
      </Field>
      <Field label="Ingredients (English)">
        <input name="ingredientsEn" maxLength={300} defaultValue={p?.ingredientsEn ?? undefined} className={inputClass} lang="en" />
      </Field>
      <Field label="गर्भगृह नोट (हिंदी, वैकल्पिक)" hint="केवल सत्य हो तो · Only if true">
        <input name="sanctumNoteHi" maxLength={120} defaultValue={p?.sanctumNoteHi ?? undefined} className={inputClass} lang="hi" />
      </Field>
      <Field label="Sanctum note (English, optional)">
        <input name="sanctumNoteEn" maxLength={120} defaultValue={p?.sanctumNoteEn ?? undefined} className={inputClass} lang="en" />
      </Field>
      <Field label="HSN कोड · HSN code" hint={taxInvoice ? "कर बीजक हेतु ज़रूरी (CA से) · Required for a tax invoice (from the CA)" : "वैकल्पिक · Optional"}>
        <input name="hsn" inputMode="numeric" pattern="[0-9]{4,8}" maxLength={8} defaultValue={p?.hsn ?? undefined} className={inputClass} />
      </Field>
      <Field label="GST दर % · GST rate %" hint="0, 5, 12, 18, 28 (CA से · from the CA)">
        <select name="gstRatePercent" defaultValue={p?.gstRatePercent ?? ""} className={inputClass}>
          <option value="">—</option>
          {[0, 5, 12, 18, 28].map((r) => (
            <option key={r} value={r}>
              {r}%
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}
