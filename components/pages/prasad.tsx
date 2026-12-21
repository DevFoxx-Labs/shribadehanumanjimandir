import { GiftIcon, Location01Icon, PackageDeliveredIcon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Suspense } from "react";
import { Icon } from "@/components/icon";
import { Frame, privateMeta } from "@/components/pages/tokri";
import { PrasadOrderForm } from "@/components/prasad/order-form";
import { SitePage } from "@/components/ramdoot/site-page";
import { prasadText as t } from "@/content/commerce/prasad-text";
import { checkoutText, fill } from "@/content/commerce/text";
import { getPublicPrasad, getPublicProduct, type PublicPrasad, type PublicProduct } from "@/lib/data/public";
import { localePath, type Locale } from "@/lib/i18n";
import { formatPaise } from "@/lib/money";
import { currentDevotee, prasadContext } from "@/lib/server/commerce";
import { pageMeta } from "@/lib/seo";
import { brand } from "@/lib/site";
import { stockFor } from "@/server/prasad/catalog";
import { listOwnOrders } from "@/server/prasad/orders";
import { pickupToken } from "@/server/prasad/rules";

/**
 * Prasad (Plan G1–G3, PRD PRASAD-10…13). /prasad is a public, static catalogue (from the cached
 * getter; staff changes regenerate it). /prasad/[slug] is the order page (live stock, noindex)
 * and /khata/prasad the devotee's orders. All of it exists only while prasad is on (proxy.ts
 * 404s it otherwise, and so do the pages).
 */
const PATH = "/prasad";

export function prasadMetadata(locale: Locale): Metadata {
  return pageMeta({ locale, path: PATH, title: t.meta.title[locale], description: t.meta.description[locale] });
}
export const prasadProductMetadata = (locale: Locale): Metadata => privateMeta(locale, t.meta.title[locale]);
export const khataPrasadMetadata = (locale: Locale): Metadata => privateMeta(locale, t.account.title[locale]);

function Hero({ locale }: { locale: Locale }) {
  return (
    <section className="bg-linear-to-br from-maroon-dark via-maroon to-maroon-dark px-4 py-8 text-center text-on-dark sm:py-10">
      <h1 className="font-head text-[30px] font-bold text-gold-light sm:text-[38px]">{t.hero.title[locale]}</h1>
      <p className="mx-auto mt-2 max-w-[560px] text-[16px] leading-[1.6]">{t.hero.lead[locale]}</p>
    </section>
  );
}

function ModeNotes({ locale, prasad }: { locale: Locale; prasad: PublicPrasad }) {
  const d = prasad.delivery;
  return (
    <ul className="grid gap-2 rounded-2xl bg-cream-2 p-4 text-[14.5px] leading-[1.6] text-rd-ink-2 sm:p-5">
      {d ? (
        <li className="flex gap-2">
          <Icon icon={PackageDeliveredIcon} size={18} className="mt-0.5 shrink-0 text-sindoor-dark" />
          <span>
            {d.feePaise > 0 ? fill(t.fee[locale], { fee: formatPaise(d.feePaise, locale) }) : t.feeFree[locale]}
            {d.feePaise > 0 && d.freeAbovePaise ? ` · ${fill(t.freeAbove[locale], { amount: formatPaise(d.freeAbovePaise, locale) })}` : ""}
          </span>
        </li>
      ) : null}
      {prasad.pickup ? (
        <li className="flex gap-2">
          <Icon icon={Location01Icon} size={18} className="mt-0.5 shrink-0 text-sindoor-dark" />
          <span>
            <b className="text-rd-ink">{t.pickupWhere[locale]}:</b> {prasad.pickup.where[locale]}
          </span>
        </li>
      ) : null}
      {brand.trust.fssai ? (
        <li>
          {t.facts.fssai[locale]}: {brand.trust.fssai}
        </li>
      ) : null}
    </ul>
  );
}

export async function PrasadPage({ locale }: { locale: Locale }) {
  if (!brand.features.prasadShop) notFound();
  const prasad = await getPublicPrasad();
  return (
    <SitePage locale={locale} path={PATH}>
      <Hero locale={locale} />
      <div className="mx-auto grid w-full max-w-[1180px] gap-6 px-4 py-8 xl:px-0">
        {prasad.products.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {prasad.products.map((p) => (
              <li key={p.id} className="rd-card flex flex-col gap-3 p-5">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-peach text-sindoor-dark" aria-hidden>
                  <Icon icon={GiftIcon} size={24} />
                </span>
                <h2 className="font-head text-[20px] font-bold text-maroon">{p.title[locale]}</h2>
                <p className="flex-1 text-[15px] leading-[1.6] text-rd-ink-2">{p.summary[locale]}</p>
                <ul className="flex flex-wrap gap-1.5 text-[13px] font-semibold text-rd-ink-2">
                  {p.delivery ? <li className="rounded-full bg-cream-2 px-2.5 py-1">{t.deliveryChip[locale]}</li> : null}
                  {p.pickup ? <li className="rounded-full bg-cream-2 px-2.5 py-1">{t.pickupChip[locale]}</li> : null}
                  {p.weightGrams ? <li className="rounded-full bg-cream-2 px-2.5 py-1">{fill(t.facts.grams[locale], { n: p.weightGrams })}</li> : null}
                </ul>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-head text-[20px] font-bold text-maroon">{formatPaise(p.pricePaise, locale)}</span>
                  <Link href={localePath(locale, `/prasad/${p.slug}`)} className="inline-flex min-h-12 items-center rounded-full bg-sindoor px-5 font-semibold text-white hover:bg-sindoor-dark">
                    {t.view[locale]}
                    <span className="sr-only">: {p.title[locale]}</span>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rd-card p-5 text-[16px] text-rd-ink-2">{t.none[locale]}</p>
        )}
        <ModeNotes locale={locale} prasad={prasad} />
      </div>
    </SitePage>
  );
}

/* ---------- /prasad/[slug] ---------- */

function Facts({ locale, p }: { locale: Locale; p: PublicProduct }) {
  const rows = [
    p.weightGrams ? [t.facts.weight, fill(t.facts.grams[locale], { n: p.weightGrams })] : null,
    p.ingredients ? [t.facts.ingredients, p.ingredients[locale]] : null,
    p.shelfLifeDays ? [t.facts.shelfLife, fill(t.facts.days[locale], { n: p.shelfLifeDays })] : null,
    p.isFood && brand.trust.fssai ? [t.facts.fssai, brand.trust.fssai] : null,
  ].filter((r): r is [{ hi: string; en: string }, string] => r !== null);
  return (
    <dl className="mt-4 grid gap-2">
      {rows.map(([label, value]) => (
        <div key={label.en} className="flex flex-wrap gap-x-2 text-[15px]">
          <dt className="font-semibold text-rd-ink">{label[locale]}:</dt>
          <dd className="text-rd-ink-2">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

async function ProductBody({ locale, params }: { locale: Locale; params: Promise<{ slug: string }> }) {
  const ctx = await prasadContext();
  const { slug } = await params;
  const found = /^[a-z0-9-]{3,60}$/.test(slug) ? await getPublicProduct(slug) : null;
  if (!found) notFound();
  const { product: p, prasad } = found;
  const left = (await stockFor(ctx.db, [p.id]))[p.id] ?? 0;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
      <section className="rd-card h-fit p-5 sm:p-6">
        <h2 className="font-head text-[24px] font-bold text-maroon">{p.title[locale]}</h2>
        <p className="mt-1 font-head text-[22px] font-bold text-sindoor-dark">{formatPaise(p.pricePaise, locale)}</p>
        <p className="mt-3 whitespace-pre-line text-[15.5px] leading-[1.7] text-rd-ink-2">{p.summary[locale]}</p>
        {p.sanctumNote ? <p className="mt-3 rounded-xl bg-cream-2 px-3.5 py-2.5 text-[14.5px] text-rd-ink-2">{p.sanctumNote[locale]}</p> : null}
        <Facts locale={locale} p={p} />
        {left > 0 && left <= 10 ? <p className="mt-3 text-[14px] font-semibold text-sindoor-dark">{fill(t.left[locale], { n: left })}</p> : null}
        <div className="mt-4">
          <ModeNotes locale={locale} prasad={prasad} />
        </div>
      </section>
      <PrasadOrderForm
        locale={locale}
        product={{ id: p.id, title: p.title[locale], pricePaise: p.pricePaise, maxPerOrder: p.maxPerOrder, delivery: p.delivery, pickup: p.pickup, left }}
        pickupWhere={prasad.pickup?.where[locale] ?? null}
        shippingHref={localePath(locale, "/legal/shipping")}
      />
    </div>
  );
}

export function PrasadProductPage({ locale, params }: { locale: Locale; params: Promise<{ slug: string }> }) {
  return (
    <SitePage locale={locale} path={PATH}>
      <Hero locale={locale} />
      <div className="mx-auto w-full max-w-[1180px] px-4 py-8 xl:px-0">
        <Suspense fallback={<p className="text-rd-muted">…</p>}>
          <ProductBody locale={locale} params={params} />
        </Suspense>
      </div>
    </SitePage>
  );
}

/* ---------- /khata/prasad ---------- */

async function KhataPrasadBody({ locale }: { locale: Locale }) {
  const ctx = await prasadContext();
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
  const rows = await listOwnOrders(ctx.db, devotee.id);
  if (!rows.length) return <p className="rd-card p-5 text-rd-ink-2">{t.account.empty[locale]}</p>;
  const date = (d: Date) => new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(d);
  const cards = await Promise.all(
    rows.map(async ({ o, invoice }) => ({
      o,
      invoice,
      qr: o.mode === "pickup" && (o.status === "placed" || o.status === "packed" || o.status === "ready") ? await QRCode.toString(`${brand.url}/admin/prasad/pickup?c=${encodeURIComponent(pickupToken(ctx.key, o.id, o.code))}`, { type: "svg", errorCorrectionLevel: "M", margin: 1, width: 200 }) : null,
    })),
  );
  return (
    <ul className="grid gap-4">
      {cards.map(({ o, invoice, qr }) => {
        const ship = o.shipTo as { name?: string } | null;
        return (
          <li key={o.id} className="rd-card grid gap-2 p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-head text-[18px] font-bold text-maroon">
                {locale === "hi" ? o.titleHi : o.titleEn} × {o.qty}
              </p>
              <span className="rounded-full bg-cream-2 px-3 py-1 text-[13.5px] font-semibold text-rd-ink-2">{t.account.status[o.status][locale]}</span>
            </div>
            <p className="text-[14px] text-rd-ink-2">
              {t.account.code[locale]}: <b className="text-rd-ink">{o.code}</b> · {date(o.createdAt)} · {formatPaise(o.amountPaise, locale)}
              {o.gift && ship?.name ? ` · ${fill(t.account.giftTo[locale], { name: ship.name })}` : ""}
            </p>
            {o.status === "dispatched" && o.courier && o.tracking ? <p className="text-[14.5px] text-rd-ink-2">{fill(t.account.tracking[locale], { courier: o.courier, tracking: o.tracking })}</p> : null}
            {o.mode === "delivery" && (o.status === "placed" || o.status === "packed") && o.etaDays ? <p className="text-[14px] text-rd-muted">{fill(t.account.eta[locale], { n: o.etaDays })}</p> : null}
            {qr ? (
              <figure className="mt-1 grid justify-items-start gap-1">
                {/* Server-made SVG from the qrcode package (no user content inside). */}
                <div className="size-[200px] rounded-xl bg-white p-1" dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label={`${t.account.qr[locale]}: ${o.code}`} />
                <figcaption className="text-[13.5px] text-rd-muted">{t.account.qr[locale]}</figcaption>
              </figure>
            ) : null}
            {invoice ? (
              <a href={`/khata/prasad/bill/${invoice.id}`} className="inline-flex min-h-12 w-fit items-center rounded-full border border-sindoor-dark px-5 font-semibold text-sindoor-dark hover:bg-cream-2">
                {t.account.bill[locale]} · {invoice.invoiceNo}
              </a>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function KhataPrasadPage({ locale }: { locale: Locale }) {
  return (
    <Frame locale={locale} path="/khata/prasad" title={t.account.title[locale]} lead={t.account.description[locale]}>
      <KhataPrasadBody locale={locale} />
    </Frame>
  );
}
