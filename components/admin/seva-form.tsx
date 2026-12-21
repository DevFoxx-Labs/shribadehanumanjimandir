import { Field, inputClass } from "@/components/admin/ui";
import { utsavList } from "@/content/temple/utsav";
import type { SevaRow } from "@/server/seva/catalog";
import { maskToWeekdays } from "@/server/seva/rules";

/**
 * The fields of a seva (PRD SEVA-10), for create and edit. Everything a devotee is shown before
 * paying comes from here: what is done, who, where, when, days, capacity, cut-offs, proof and
 * the cancellation rule. No default rule is pre-filled: the temple decides each one.
 */
const weekdayNames = ["रवि · Sun", "सोम · Mon", "मंगल · Tue", "बुध · Wed", "गुरु · Thu", "शुक्र · Fri", "शनि · Sat"];
const area = `${inputClass} py-2.5`;

export function SevaFields({ seva }: { seva?: SevaRow }) {
  const days = seva ? maskToWeekdays(seva.weekdayMask) : [];
  const hhmm = seva ? `${String(Math.floor(seva.startMinute / 60)).padStart(2, "0")}:${String(seva.startMinute % 60).padStart(2, "0")}` : "";
  return (
    <>
      <Field label="पता (slug) · Web address" hint="a-z, 0-9, - : जैसे chola-arpan → /seva/chola-arpan">
        <input name="slug" required defaultValue={seva?.slug} pattern="[a-z0-9][a-z0-9-]{1,58}[a-z0-9]" maxLength={60} className={inputClass} lang="en" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="हिंदी नाम · Hindi title">
          <input name="titleHi" required maxLength={80} defaultValue={seva?.titleHi} className={inputClass} lang="hi" />
        </Field>
        <Field label="अंग्रेज़ी नाम · English title">
          <input name="titleEn" required maxLength={80} defaultValue={seva?.titleEn} className={inputClass} lang="en" />
        </Field>
        <Field label="हिंदी सार (एक पंक्ति) · Hindi summary">
          <input name="summaryHi" required maxLength={200} defaultValue={seva?.summaryHi} className={inputClass} lang="hi" />
        </Field>
        <Field label="अंग्रेज़ी सार · English summary">
          <input name="summaryEn" required maxLength={200} defaultValue={seva?.summaryEn} className={inputClass} lang="en" />
        </Field>
        <Field label="किसके लिए (देवता/अवसर) · For (deity/occasion), हिंदी">
          <input name="deityHi" required maxLength={80} defaultValue={seva?.deityHi} className={inputClass} lang="hi" />
        </Field>
        <Field label="For (deity/occasion), English">
          <input name="deityEn" required maxLength={80} defaultValue={seva?.deityEn} className={inputClass} lang="en" />
        </Field>
      </div>
      <Field label="क्या होता है (ठीक-ठीक), हिंदी · What exactly is done, Hindi" hint="कोई फल-गारंटी न लिखें · Never promise a result">
        <textarea name="whatHi" required maxLength={1200} rows={4} defaultValue={seva?.whatHi} className={area} lang="hi" />
      </Field>
      <Field label="What exactly is done, English">
        <textarea name="whatEn" required maxLength={1200} rows={4} defaultValue={seva?.whatEn} className={area} lang="en" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="कौन करते हैं · Performed by (हिंदी)">
          <input name="byHi" required maxLength={120} defaultValue={seva?.byHi} className={inputClass} lang="hi" />
        </Field>
        <Field label="Performed by (English)">
          <input name="byEn" required maxLength={120} defaultValue={seva?.byEn} className={inputClass} lang="en" />
        </Field>
        <Field label="कहाँ · Where (हिंदी)">
          <input name="whereHi" required maxLength={120} defaultValue={seva?.whereHi} className={inputClass} lang="hi" />
        </Field>
        <Field label="Where (English)">
          <input name="whereEn" required maxLength={120} defaultValue={seva?.whereEn} className={inputClass} lang="en" />
        </Field>
        <Field label="आरंभ समय (IST) · Start time">
          <input name="startTime" type="time" required defaultValue={hhmm} className={inputClass} />
        </Field>
        <Field label="अवधि (मिनट) · Duration (minutes)">
          <input name="durationMinutes" type="number" required min={5} max={1440} defaultValue={seva?.durationMinutes} className={inputClass} />
        </Field>
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-[14.5px] font-semibold text-rd-ink">किन दिनों · Days (या नीचे उत्सव चुनें · or link a festival below)</legend>
        <div className="flex flex-wrap gap-2">
          {weekdayNames.map((n, i) => (
            <label key={n} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-rd-line bg-white px-3">
              <input type="checkbox" name="weekdays" value={i} defaultChecked={days.includes(i)} className="size-5 accent-sindoor" />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="उत्सव से जुड़ी सेवा · Festival-linked (only on that festival's dates)">
        <select name="utsavSlug" defaultValue={seva?.utsavSlug ?? ""} className={inputClass}>
          <option value="">— नहीं · None —</option>
          {utsavList.filter((u) => !u.weekly).map((u) => (
            <option key={u.slug} value={u.slug}>
              {u.title.hi} · {u.title.en}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="प्रतिदिन अधिकतम बुकिंग · Daily capacity">
          <input name="dailyCapacity" type="number" required min={1} max={10000} defaultValue={seva?.dailyCapacity} className={inputClass} />
        </Field>
        <Field label="बुकिंग बंद: आरंभ से कितने घंटे पहले · Booking cut-off (hours before)">
          <input name="bookingCutoffHours" type="number" required min={0} max={720} defaultValue={seva?.bookingCutoffHours} className={inputClass} />
        </Field>
        <Field label="प्रमाण · Proof type">
          <select name="proofType" required defaultValue={seva?.proofType ?? ""} className={inputClass}>
            <option value="" disabled>
              — चुनें · Choose —
            </option>
            <option value="video">वीडियो · Video</option>
            <option value="photo">फ़ोटो · Photo</option>
          </select>
        </Field>
        <Field label="प्रमाण भेजने की सीमा (घंटे, आरंभ के बाद) · Proof SLA (hours after start)">
          <input name="proofSlaHours" type="number" required min={1} max={720} defaultValue={seva?.proofSlaHours} className={inputClass} />
        </Field>
        <Field label="स्वयं रद्द/तिथि बदलना: आरंभ से कितने घंटे पहले तक · Self-service until (hours before)">
          <input name="cancelCutoffHours" type="number" required min={0} max={720} defaultValue={seva?.cancelCutoffHours} className={inputClass} />
        </Field>
        <Field label="रद्द करने पर वापसी % · Refund % on cancellation" hint="भुगतान से पहले भक्त को दिखता है · Shown to the devotee before payment">
          <input name="cancelRefundPercent" type="number" required min={0} max={100} defaultValue={seva?.cancelRefundPercent} className={inputClass} />
        </Field>
      </div>
      <label className="inline-flex min-h-11 items-center gap-2.5 text-[15px] font-semibold text-rd-ink">
        <input type="checkbox" name="inPerson" defaultChecked={seva?.inPerson} className="size-5 accent-sindoor" />
        भक्त मंदिर में उपस्थित हो सकते हैं (काउंटर QR) · Devotee may attend in person (counter QR)
      </label>
    </>
  );
}
