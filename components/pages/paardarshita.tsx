import type { Metadata } from "next";
import { buttonVariants } from "@/components/ui/button";
import { NavLink } from "@/components/ramdoot/nav-link";
import { PageHero } from "@/components/ramdoot/page-hero";
import { SitePage } from "@/components/ramdoot/site-page";
import { JsonLd, pageGraph } from "@/components/seo/json-ld";
import { fill } from "@/content/commerce/text";
import { pictures } from "@/content/temple/images";
import { paardarshitaText as t } from "@/content/temple/paardarshita";
import { getPublicIncome } from "@/lib/data/public";
import { getMessages, type Locale } from "@/lib/i18n";
import { formatPaise } from "@/lib/money";
import { pageMeta } from "@/lib/seo";
import type { PublicIncome } from "@/server/daan/transparency";

const PATH = "/paardarshita";

export const paardarshitaMetadata = (locale: Locale): Metadata => pageMeta({ locale, path: PATH, title: t.meta.title[locale], description: t.meta.description[locale] });

const monthName = (ym: string, locale: Locale, withYear: boolean) =>
  new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { month: "long", ...(withYear ? { year: "numeric" } : {}), timeZone: "UTC" }).format(new Date(`${ym}-01T00:00:00Z`));

function monthRange(from: string, to: string, locale: Locale) {
  if (from === to) return monthName(from, locale, true);
  return `${monthName(from, locale, from.slice(0, 4) !== to.slice(0, 4))} – ${monthName(to, locale, true)}`;
}

function Row({ label, receipts, totalPaise, locale }: { label: string; receipts: number; totalPaise: number; locale: Locale }) {
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-t border-rd-line py-2.5">
      <span className="min-w-0 text-[15.5px] text-rd-ink">
        {label} <span className="text-[13.5px] text-rd-muted">· {fill(t.receipts[locale], { n: receipts.toLocaleString(locale === "hi" ? "hi-IN" : "en-IN") })}</span>
      </span>
      <span className="font-semibold tabular-nums text-maroon">{formatPaise(totalPaise, locale)}</span>
    </li>
  );
}

function Year({ data, current, locale }: { data: PublicIncome; current: boolean; locale: Locale }) {
  return (
    <section aria-labelledby={`fy-${data.fy}`} className="rd-card p-5 sm:p-6">
      <h2 id={`fy-${data.fy}`} className="font-head text-[22px] font-bold text-maroon">
        {fill(t.year[locale], { fy: data.fy })} {current ? <span className="text-[16px] font-normal text-rd-muted">{t.toDate[locale]}</span> : null}
      </h2>
      {!data.enough ? (
        <p className="mt-2 text-[15px] text-rd-ink-2">{t.notEnough[locale]}</p>
      ) : (
        <>
          <p className="mt-3 text-[14px] text-rd-muted">{t.total[locale]}</p>
          <p className="font-head text-[30px] font-bold tabular-nums text-sindoor-dark">{formatPaise(data.totalPaise, locale)}</p>
          <p className="text-[14px] text-rd-ink-2">{fill(t.receipts[locale], { n: data.receipts.toLocaleString(locale === "hi" ? "hi-IN" : "en-IN") })}</p>
          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="font-head text-[18px] font-bold text-rd-ink">{t.byFund[locale]}</h3>
              <ul className="mt-1">
                {data.funds.map((f) => (
                  <Row key={f.titleEn} label={locale === "hi" ? f.titleHi : f.titleEn} receipts={f.receipts} totalPaise={f.totalPaise} locale={locale} />
                ))}
                {data.other ? <Row label={fill(t.other[locale], { n: data.other.funds })} receipts={data.other.receipts} totalPaise={data.other.totalPaise} locale={locale} /> : null}
              </ul>
              {data.leftOutFunds > 0 ? <p className="mt-2 text-[13.5px] text-rd-muted">{fill(t.leftOut[locale], { n: data.leftOutFunds })}</p> : null}
            </div>
            <div>
              <h3 className="font-head text-[18px] font-bold text-rd-ink">{t.byMonth[locale]}</h3>
              <ul className="mt-1">
                {data.months.map((m) => (
                  <Row key={m.from} label={monthRange(m.from, m.to, locale)} receipts={m.receipts} totalPaise={m.totalPaise} locale={locale} />
                ))}
              </ul>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

/**
 * दान का हिसाब (Plan I batch 3; owner decision: income by fund only). Static and cached for
 * hours; figures only from issued receipts, small groups merged or left out. 404 unless
 * FEATURE_TRANSPARENCY and donations are on (proxy.ts).
 */
export async function PaardarshitaPage({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const income = await getPublicIncome();
  const crumbs = [{ name: t.meta.title[locale], path: PATH }];
  const at = income ? new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date(income.at)) : null;
  return (
    <SitePage locale={locale} path={PATH} active="daan">
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs)} />
      <PageHero locale={locale} m={m} title={t.meta.title[locale]} lead={t.lead[locale]} image={{ src: pictures.aartiLamps.src, alt: pictures.aartiLamps.alt[locale] }} crumbs={crumbs} />
      <div className="mx-auto grid max-w-[1180px] gap-5 px-4 pt-10 xl:px-0">
        {income ? income.years.map((y, i) => <Year key={y.fy} data={y} current={i === 0} locale={locale} />) : <p className="rd-card p-6 text-center text-[16px] text-rd-ink-2">{t.unavailable[locale]}</p>}
        {at ? <p className="text-[13.5px] text-rd-muted">{fill(t.updated[locale], { at })}</p> : null}
        <section aria-labelledby="notes" className="rd-card p-5 sm:p-6">
          <h2 id="notes" className="font-head text-[19px] font-bold text-maroon">
            {t.notesTitle[locale]}
          </h2>
          <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-[15px] text-rd-ink-2">
            {t.notes.map((n) => (
              <li key={n.en}>{n[locale]}</li>
            ))}
          </ul>
          <p className="mt-4">
            <NavLink route="daan" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "primary" })}>
              {t.give[locale]}
            </NavLink>
          </p>
        </section>
      </div>
    </SitePage>
  );
}
