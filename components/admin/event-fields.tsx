import { Field, inputClass } from "@/components/admin/ui";
import { utsavList } from "@/content/temple/utsav";

export type EventDefaults = {
  slug: string;
  kind: string;
  titleHi: string;
  titleEn: string;
  descriptionHi: string;
  descriptionEn: string;
  placeHi: string;
  placeEn: string;
  utsavSlug: string;
  startsAt: string;
  endsAt: string;
  closesAt: string;
  capacity: string;
  waitlistMax: string;
};

export const emptyEvent: EventDefaults = { slug: "", kind: "", titleHi: "", titleEn: "", descriptionHi: "", descriptionEn: "", placeHi: "", placeEn: "", utsavSlug: "", startsAt: "", endsAt: "", closesAt: "", capacity: "", waitlistMax: "0" };

/**
 * The event form (Plan I batch 2). Every value is typed by staff: no defaults for times, places
 * or seats. Times are IST. With sign-ups, the address and times are fixed (`locked`).
 */
export function EventFields({ d, locked = false }: { d: EventDefaults; locked?: boolean }) {
  const lockNote = locked ? "लोगों ने पंजीकरण किया है: बदलना हो तो आयोजन रद्द करें · People have signed up: to change this, cancel the event" : undefined;
  return (
    <>
      <Field label="पता (slug) · Address" hint={lockNote ?? "a–z, 0–9, - · e.g. hanuman-jayanti-bhandara-2027"}>
        <input name="slug" defaultValue={d.slug} required pattern="[a-z0-9\-]{3,60}" maxLength={60} readOnly={locked} autoComplete="off" spellCheck={false} className={inputClass} />
      </Field>
      <Field label="प्रकार · Kind">
        <select name="kind" defaultValue={d.kind} required className={inputClass}>
          <option value="" disabled>
            चुनें · Choose
          </option>
          <option value="volunteer">सेवा (स्वयंसेवक) · Volunteer seva</option>
          <option value="participant">सहभागिता · Participation</option>
        </select>
      </Field>
      <Field label="हिंदी शीर्षक · Hindi title">
        <input name="titleHi" defaultValue={d.titleHi} required maxLength={120} lang="hi" className={inputClass} />
      </Field>
      <Field label="अंग्रेज़ी शीर्षक · English title">
        <input name="titleEn" defaultValue={d.titleEn} required maxLength={120} lang="en" className={inputClass} />
      </Field>
      <Field label="हिंदी विवरण · Hindi description" hint="क्या करना है, क्या लाना है, किससे संपर्क · What to do, what to bring, whom to ask">
        <textarea name="descriptionHi" defaultValue={d.descriptionHi} required maxLength={1500} rows={4} lang="hi" className={`${inputClass} py-2.5`} />
      </Field>
      <Field label="अंग्रेज़ी विवरण · English description">
        <textarea name="descriptionEn" defaultValue={d.descriptionEn} required maxLength={1500} rows={4} lang="en" className={`${inputClass} py-2.5`} />
      </Field>
      <Field label="हिंदी स्थान · Hindi place" hint="वैकल्पिक · optional">
        <input name="placeHi" defaultValue={d.placeHi} maxLength={160} lang="hi" className={inputClass} />
      </Field>
      <Field label="अंग्रेज़ी स्थान · English place">
        <input name="placeEn" defaultValue={d.placeEn} maxLength={160} lang="en" className={inputClass} />
      </Field>
      <Field label="उत्सव (वैकल्पिक) · Festival (optional)">
        <select name="utsavSlug" defaultValue={d.utsavSlug} className={inputClass}>
          <option value="">— कोई नहीं · None —</option>
          {utsavList.map((u) => (
            <option key={u.slug} value={u.slug}>
              {u.title.hi} · {u.title.en}
            </option>
          ))}
        </select>
      </Field>
      <Field label="आरंभ (IST) · Starts (IST)" hint={lockNote}>
        <input name="startsAt" type="datetime-local" defaultValue={d.startsAt} required readOnly={locked} className={inputClass} />
      </Field>
      <Field label="समाप्ति (IST, वैकल्पिक) · Ends (IST, optional)" hint={lockNote}>
        <input name="endsAt" type="datetime-local" defaultValue={d.endsAt} readOnly={locked} className={inputClass} />
      </Field>
      <Field label="पंजीकरण बंद (IST) · Sign-ups close (IST)" hint={lockNote ?? "आरंभ से पहले या उसी समय · At or before the start"}>
        <input name="closesAt" type="datetime-local" defaultValue={d.closesAt} required readOnly={locked} className={inputClass} />
      </Field>
      <Field label="स्थान · Places" hint="1–5000; बढ़ाने पर प्रतीक्षा सूची से लोग अपने-आप पक्के होंगे · raising it confirms people from the waitlist">
        <input name="capacity" type="number" inputMode="numeric" min={1} max={5000} defaultValue={d.capacity} required className={inputClass} />
      </Field>
      <Field label="प्रतीक्षा सूची · Waitlist places" hint="0 = प्रतीक्षा सूची नहीं · 0 = no waitlist">
        <input name="waitlistMax" type="number" inputMode="numeric" min={0} max={5000} defaultValue={d.waitlistMax} required className={inputClass} />
      </Field>
    </>
  );
}
