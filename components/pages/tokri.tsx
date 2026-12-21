import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { BasketView } from "@/components/commerce/basket-view";
import { CheckoutFlow } from "@/components/commerce/checkout-flow";
import { KhataTabs } from "@/components/khata/khata-tabs";
import { WhatsappConsentToggle } from "@/components/commerce/consent-settings";
import { PaymentStatus } from "@/components/commerce/payment-status";
import { SitePage } from "@/components/ramdoot/site-page";
import { basketText, checkoutText, kindLabel, safalText, sahmatiText } from "@/content/commerce/text";
import { localePath, type Locale } from "@/lib/i18n";
import { formatPaise } from "@/lib/money";
import { commerceContext, currentDevotee } from "@/lib/server/commerce";
import { brand } from "@/lib/site";
import { getOwnCheckout } from "@/server/commerce/checkout";
import { consentHistory, hasConsent } from "@/server/devotee/consent";
import { maskPhone } from "@/server/devotee/phone";
import { bookingsForCheckout } from "@/server/seva/bookings";
import { donationsForCheckout } from "@/server/daan/donations";
import { ordersForCheckout } from "@/server/prasad/orders";
import { prasadText } from "@/content/commerce/prasad-text";
import { daanText } from "@/content/commerce/daan-text";

/**
 * Basket, checkout, payment status and consent pages (Plan D7, DESIGN §4.5). Personal and
 * transactional: never indexed, never cached, and a plain 404 unless commerce is ready (proxy.ts
 * first, then commerceContext() here). The gateway script loads only on checkout, on Pay.
 */
export const privateMeta = (locale: Locale, title: string): Metadata => ({
  title: { absolute: `${title} · ${brand.name[locale]}` },
  robots: { index: false, follow: false, nocache: true },
});

export const tokriMetadata = (locale: Locale) => privateMeta(locale, basketText.title[locale]);
export const checkoutMetadata = (locale: Locale) => privateMeta(locale, checkoutText.title[locale]);
export const safalMetadata = (locale: Locale) => privateMeta(locale, safalText.title[locale]);
export const sahmatiMetadata = (locale: Locale) => privateMeta(locale, sahmatiText.title[locale]);

export function Frame({ locale, path, title, lead, children }: { locale: Locale; path: string; title: string; lead: string; children: ReactNode }) {
  return (
    <SitePage locale={locale} path={path}>
      <section className="bg-linear-to-br from-maroon-dark via-maroon to-maroon-dark px-4 py-8 text-center text-on-dark sm:py-10">
        <h1 className="font-head text-[30px] font-bold text-gold-light sm:text-[38px]">{title}</h1>
        <p className="mx-auto mt-2 max-w-[560px] text-[16px] leading-[1.6]">{lead}</p>
      </section>
      <div className="mx-auto w-full max-w-[760px] px-4 py-8">
        {path === "/khata" || path.startsWith("/khata/") ? <KhataTabs locale={locale} path={path} /> : null}
        <Suspense fallback={<p className="text-rd-muted">…</p>}>{children}</Suspense>
      </div>
    </SitePage>
  );
}

async function BasketBody({ locale }: { locale: Locale }) {
  await commerceContext();
  return <BasketView locale={locale} checkoutHref={localePath(locale, "/tokri/checkout")} />;
}

export function TokriPage({ locale }: { locale: Locale }) {
  return (
    <Frame locale={locale} path="/tokri" title={basketText.title[locale]} lead={basketText.description[locale]}>
      <BasketBody locale={locale} />
    </Frame>
  );
}

async function CheckoutBody({ locale }: { locale: Locale }) {
  const ctx = await commerceContext();
  const devotee = await currentDevotee(ctx);
  return (
    <CheckoutFlow
      locale={locale}
      signedIn={devotee ? maskPhone(devotee.phone) : null}
      termsHref={localePath(locale, "/legal/terms")}
      privacyHref={localePath(locale, "/legal/privacy")}
      basketHref={localePath(locale, "/tokri")}
      safalBase={localePath(locale, "/tokri/safal")}
    />
  );
}

export function TokriCheckoutPage({ locale }: { locale: Locale }) {
  return (
    <Frame locale={locale} path="/tokri/checkout" title={checkoutText.title[locale]} lead={checkoutText.description[locale]}>
      <CheckoutBody locale={locale} />
    </Frame>
  );
}

async function SafalBody({ locale, params }: { locale: Locale; params: Promise<{ id: string }> }) {
  const ctx = await commerceContext();
  const { id } = await params;
  const devotee = await currentDevotee(ctx);
  // Someone else's (or no) checkout: the same 404 as a wrong id.
  const own = devotee ? await getOwnCheckout(ctx.db, devotee.id, id) : null;
  if (!own) notFound();
  const { checkout, lines } = own;
  const paid = checkout.status === "paid";
  const bookingRows = paid && devotee ? await bookingsForCheckout(ctx.db, devotee.id, checkout.id) : [];
  const receiptRows = paid && devotee ? await donationsForCheckout(ctx.db, devotee.id, checkout.id) : [];
  const prasad = paid && devotee ? await ordersForCheckout(ctx.db, devotee.id, checkout.id) : { orders: [], invoice: null };
  return (
    <div className="grid gap-5">
      <p role="status" className={paid ? "rounded-xl bg-[#e9f4ec] px-4 py-3 text-[17px] font-semibold text-tulsi" : "rounded-xl bg-cream-2 px-4 py-3 text-[16px]"}>
        {paid ? safalText.paid[locale] : checkout.status === "expired" ? safalText.expired[locale] : safalText.waiting[locale]}
      </p>
      <PaymentStatus paid={paid} waitingLong={safalText.waitingLong[locale]} />
      <ul className="grid gap-3">
        {lines.map((l) => (
          <li key={l.id} className="rd-card flex flex-wrap items-center justify-between gap-2 p-4">
            <div>
              <p className="font-semibold">
                {kindLabel[l.kind as "seva"]?.[locale]} · {locale === "hi" ? l.titleHi : l.titleEn} × {l.qty}
              </p>
              <p className="text-[14.5px] text-rd-ink-2">{safalText.lineStatus[l.status][locale]}</p>
            </div>
            <span className="font-semibold text-maroon">{formatPaise(l.amountPaise, locale)}</span>
          </li>
        ))}
      </ul>
      <p className="flex justify-between font-head text-[20px] font-bold text-maroon">
        <span>{basketText.total[locale]}</span>
        <span>{formatPaise(checkout.totalPaise, locale)}</span>
      </p>
      {paid ? <p className="text-[15px] text-rd-ink-2">{safalText.documentsNext[locale]}</p> : null}
      {bookingRows.length ? (
        <p className="rounded-xl bg-cream-2 px-4 py-3 text-[15px] text-rd-ink">
          {locale === "hi" ? "बुकिंग कोड" : "Booking code"}: <b className="tracking-wide">{bookingRows.map((b) => b.code).join(", ")}</b> ·{" "}
          <a href={localePath(locale, "/khata/seva")} className="font-semibold text-sindoor-dark underline">
            {locale === "hi" ? "मेरी पूजा बुकिंग" : "My puja bookings"}
          </a>
        </p>
      ) : null}
      {receiptRows.length ? (
        <p className="rounded-xl bg-cream-2 px-4 py-3 text-[15px] text-rd-ink">
          {daanText.safal[locale]}: <b className="tracking-wide">{receiptRows.map((r) => r.receiptNo).join(", ")}</b> ·{" "}
          <a href={localePath(locale, "/khata/daan")} className="font-semibold text-sindoor-dark underline">
            {daanText.account.title[locale]}
          </a>
        </p>
      ) : null}
      {prasad.orders.length ? (
        <p className="rounded-xl bg-cream-2 px-4 py-3 text-[15px] text-rd-ink">
          {prasadText.account.code[locale]}: <b className="tracking-wide">{prasad.orders.map((o) => o.code).join(", ")}</b>
          {prasad.invoice ? <> · {prasad.invoice.invoiceNo}</> : null} ·{" "}
          <a href={localePath(locale, "/khata/prasad")} className="font-semibold text-sindoor-dark underline">
            {prasadText.account.title[locale]}
          </a>
        </p>
      ) : null}
      <p className="text-[13.5px] text-rd-muted">
        {safalText.reference[locale]}: {checkout.id.slice(0, 8).toUpperCase()} ·{" "}
        <a href={localePath(locale, "/khata/sahmati")} className="font-semibold text-sindoor-dark underline">
          {safalText.consents[locale]}
        </a>
      </p>
    </div>
  );
}

export function TokriSafalPage({ locale, params }: { locale: Locale; params: Promise<{ id: string }> }) {
  return (
    <Frame locale={locale} path="/tokri" title={safalText.title[locale]} lead="">
      <SafalBody locale={locale} params={params} />
    </Frame>
  );
}

const dateTime = (d: Date, locale: Locale) => d.toLocaleString(locale === "hi" ? "hi-IN" : "en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

async function SahmatiBody({ locale }: { locale: Locale }) {
  const ctx = await commerceContext();
  const devotee = await currentDevotee(ctx);
  if (!devotee) {
    return (
      <p className="rd-card p-5">
        {sahmatiText.signInFirst[locale]}{" "}
        <a href={localePath(locale, "/tokri/checkout")} className="font-semibold text-sindoor-dark underline">
          {checkoutText.title[locale]}
        </a>
      </p>
    );
  }
  const [history, whatsapp] = await Promise.all([consentHistory(ctx.db, devotee.id), hasConsent(ctx.db, devotee.id, "whatsapp_updates")]);
  return (
    <div className="grid gap-5">
      <section className="rd-card p-5">
        <WhatsappConsentToggle locale={locale} on={whatsapp} />
      </section>
      <section className="rd-card p-5">
        <h2 className="font-head text-[20px] font-bold text-maroon">{sahmatiText.history[locale]}</h2>
        <ul className="mt-3 grid gap-2">
          {history.map((h, i) => (
            <li key={i} className="border-b border-rd-line pb-2 text-[15px] last:border-b-0">
              <strong>{sahmatiText.purpose[h.purpose]?.[locale] ?? h.purpose}</strong>: {sahmatiText.status[h.status]?.[locale]} · {dateTime(h.createdAt, locale)} · {sahmatiText.method[h.method]?.[locale] ?? h.method}
              <span className="block text-[13px] text-rd-muted">{h.noticeVersion}</span>
            </li>
          ))}
        </ul>
      </section>
      <p className="text-[14.5px] text-rd-ink-2">
        {sahmatiText.required[locale]}{" "}
        <a href={localePath(locale, "/legal/grievance")} className="font-semibold text-sindoor-dark underline">
          {locale === "hi" ? "शिकायत अधिकारी" : "Grievance Officer"}
        </a>
      </p>
    </div>
  );
}

export function KhataSahmatiPage({ locale }: { locale: Locale }) {
  return (
    <Frame locale={locale} path="/khata/sahmati" title={sahmatiText.title[locale]} lead={sahmatiText.description[locale]}>
      <SahmatiBody locale={locale} />
    </Frame>
  );
}
