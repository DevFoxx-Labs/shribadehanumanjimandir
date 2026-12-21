import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DonationFlow } from "@/components/daan/donation-flow";
import { Frame, privateMeta } from "@/components/pages/tokri";
import { SitePage } from "@/components/ramdoot/site-page";
import { daanText as t } from "@/content/commerce/daan-text";
import { checkoutText } from "@/content/commerce/text";
import { getPublicPurposes } from "@/lib/data/public";
import { getMessages, localePath, type Locale } from "@/lib/i18n";
import { NavLink } from "@/components/ramdoot/nav-link";
import { formatPaise } from "@/lib/money";
import { currentDevotee, daanContext } from "@/lib/server/commerce";
import { pageMeta } from "@/lib/seo";
import { brand } from "@/lib/site";
import { listOwnDonations } from "@/server/daan/donations";
import { ownTenbe } from "@/server/daan/tenbe";
import { DAAN_MAX_PAISE, DAAN_MIN_PAISE } from "@/server/daan/rules";

/**
 * Donations (Plan F1, PRD DAAN-10…13). /daan is a public, static page (purposes from the cached
 * getter; staff changes regenerate it). It exists only while donations are on (proxy.ts 404s
 * it otherwise, and so does the page itself). /khata/daan lists the donor's receipts.
 */
const PATH = "/daan";

export function daanMetadata(locale: Locale): Metadata {
  return pageMeta({ locale, path: PATH, title: t.meta.title[locale], description: t.meta.description[locale] });
}

export const khataDaanMetadata = (locale: Locale): Metadata => privateMeta(locale, t.account.title[locale]);

export async function DaanPage({ locale }: { locale: Locale }) {
  if (!brand.features.donations) notFound();
  const purposes = await getPublicPurposes();
  const tr = brand.trust;
  return (
    <SitePage locale={locale} path={PATH} active="daan">
      <section className="bg-linear-to-br from-maroon-dark via-maroon to-maroon-dark px-4 py-8 text-center text-on-dark sm:py-10">
        <h1 className="font-head text-[30px] font-bold text-gold-light sm:text-[38px]">{t.hero.title[locale]}</h1>
        <p className="mx-auto mt-2 max-w-[560px] text-[16px] leading-[1.6]">{t.hero.lead[locale]}</p>
      </section>
      <div className="mx-auto grid w-full max-w-[1180px] gap-6 px-4 py-8 lg:grid-cols-[1.6fr_1fr] xl:px-0">
        <DonationFlow locale={locale} purposes={purposes} allow80G={tr.has80G} limits={{ minPaise: DAAN_MIN_PAISE, maxPaise: DAAN_MAX_PAISE }} privacyHref={localePath(locale, "/legal/privacy")} />
        <aside aria-label={t.trust.receivedBy[locale]} className="rd-card h-fit p-5 text-[14.5px] leading-[1.6] text-rd-ink-2">
          <p>
            <b className="text-rd-ink">{t.trust.receivedBy[locale]}:</b> {tr.legalName[locale]}
          </p>
          <p>
            <b className="text-rd-ink">{t.trust.reg[locale]}:</b> {tr.registrationNo[locale]} · PAN: {tr.pan[locale]}
          </p>
          {tr.has80G ? <p className="mt-2">{t.trust.eightyG[locale]}</p> : null}
          <p className="mt-2">{t.trust.noForeign[locale]}</p>
          <p className="mt-2">{t.trust.noReturn[locale]}</p>
          <p className="mt-3">
            <NavLink route="paardarshita" locale={locale} comingSoon={getMessages(locale).comingSoon} className="inline-flex min-h-11 items-center font-semibold text-sindoor-dark underline">
              {getMessages(locale).nav.paardarshita} →
            </NavLink>
          </p>
        </aside>
      </div>
    </SitePage>
  );
}

async function KhataDaanBody({ locale }: { locale: Locale }) {
  const ctx = await daanContext();
  const devotee = await currentDevotee(ctx);
  if (!devotee) {
    return (
      <p className="rd-card p-5">
        {t.account.signIn[locale]}{" "}
        <a href={localePath(locale, "/tokri/checkout")} className="font-semibold text-sindoor-dark underline">
          {checkoutText.title[locale]}
        </a>
      </p>
    );
  }
  const [rows, tenbe] = await Promise.all([listOwnDonations(ctx.db, devotee.id), ownTenbe(ctx.db, devotee.id)]);
  if (!rows.length) return <p className="rd-card p-5 text-rd-ink-2">{t.account.empty[locale]}</p>;
  const date = (d: Date) => new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(d);
  return (
    <div className="grid gap-6">
      {tenbe.length ? (
        <section aria-labelledby="tenbe-title" className="rd-card p-4 sm:p-5">
          <h2 id="tenbe-title" className="font-head text-[19px] font-bold text-maroon">
            {t.account.tenbe.title[locale]}
          </h2>
          <p className="mt-1 text-[14.5px] text-rd-ink-2">{t.account.tenbe.lead[locale]}</p>
          <ul className="mt-3 grid gap-2">
            {tenbe.map((c) => (
              <li key={`${c.fy}:${c.pan}`} className="flex flex-wrap items-center justify-between gap-3 border-t border-rd-line pt-2">
                <p className="text-[15px] text-rd-ink">
                  {t.account.tenbe.year[locale]} {c.fy} · PAN {c.pan} · <b className={c.certificateId ? "text-tulsi" : "text-rd-muted"}>{c.certificateId ? t.account.tenbe.ready[locale] : t.account.tenbe.pending[locale]}</b>
                </p>
                {c.certificateId ? (
                  <a href={`/khata/daan/10be/${c.certificateId}`} download className="inline-flex min-h-12 items-center rounded-full border border-sindoor-dark px-5 font-semibold text-sindoor-dark hover:bg-cream-2">
                    {t.account.tenbe.download[locale]}
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <ul className="grid gap-3">
      {rows.map((r) => (
        <li key={r.id} className="rd-card flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
          <div className="min-w-0">
            <p className="font-head text-[18px] font-bold text-maroon">
              {formatPaise(r.amountPaise, locale)} · {locale === "hi" ? r.purposeHi : r.purposeEn}
            </p>
            <p className="text-[14px] text-rd-ink-2">
              {r.receiptNo} · {date(r.createdAt)}
              {r.anonymous ? ` · ${t.account.anonymous[locale]}` : ""}
              {r.is80G ? ` · ${t.account.eightyG[locale]}` : ""}
              {r.cancelledAt ? <b className="text-sindoor-dark"> · {t.account.cancelled[locale]}</b> : null}
            </p>
          </div>
          <a href={`/khata/daan/rasid/${r.id}`} className="inline-flex min-h-12 items-center rounded-full border border-sindoor-dark px-5 font-semibold text-sindoor-dark hover:bg-cream-2">
            {t.account.download[locale]}
          </a>
        </li>
      ))}
      </ul>
    </div>
  );
}

export function KhataDaanPage({ locale }: { locale: Locale }) {
  return (
    <Frame locale={locale} path="/khata/daan" title={t.account.title[locale]} lead={t.account.description[locale]}>
      <KhataDaanBody locale={locale} />
    </Frame>
  );
}
