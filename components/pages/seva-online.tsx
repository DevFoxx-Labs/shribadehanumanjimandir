import { Calendar03Icon, Image01Icon, UserCheck01Icon, Video01Icon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Suspense } from "react";
import { Icon } from "@/components/icon";
import { Frame, privateMeta } from "@/components/pages/tokri";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { SevaCard } from "@/components/ramdoot/seva-card";
import { SitePage } from "@/components/ramdoot/site-page";
import { MyBookingCard } from "@/components/seva/my-booking";
import { SevaBookingFlow } from "@/components/seva/booking-flow";
import { checkoutText, fill } from "@/content/commerce/text";
import { sevaText as t } from "@/content/commerce/seva-text";
import { getPublicSeva, getPublicSevas, type PublicSeva } from "@/lib/data/public";
import { formatClock } from "@/lib/format";
import { getMessages, localePath, type Locale } from "@/lib/i18n";
import { formatPaise } from "@/lib/money";
import { currentDevotee, sevaContext } from "@/lib/server/commerce";
import { brand } from "@/lib/site";
import { listOwnBookings } from "@/server/seva/bookings";
import { selfServiceOpen } from "@/server/seva/rules";
import { entryToken } from "@/server/seva/tokens";

/**
 * Online seva (Plan E2/E4/E5/E6): the catalogue on /seva (static, from the cached getter), the
 * booking page /seva/[slug] and the devotee's bookings /khata/seva. Booking and account pages
 * are personal: noindex, no-store, 404 unless seva booking is ready (proxy.ts + sevaContext()).
 */
export const sevaBookMetadata = (locale: Locale): Metadata => privateMeta(locale, t.catalogue.title[locale]);
export const khataSevaMetadata = (locale: Locale): Metadata => privateMeta(locale, t.account.title[locale]);

const clock = (minute: number) => formatClock(`${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`);

function badges(s: PublicSeva, locale: Locale) {
  return [
    { icon: s.proofType === "video" ? Video01Icon : Image01Icon, label: (s.proofType === "video" ? t.catalogue.video : t.catalogue.photo)[locale] },
    ...(s.utsavSlug ? [{ icon: Calendar03Icon, label: t.catalogue.festival[locale] }] : []),
    ...(s.inPerson ? [{ icon: UserCheck01Icon, label: t.catalogue.inPerson[locale] }] : []),
  ];
}

/** The bookable sevas on /seva (only when seva booking is on and staff have published some). */
export async function SevaCatalogue({ locale }: { locale: Locale }) {
  if (!brand.features.sevaBooking) return null;
  const sevas = await getPublicSevas();
  if (!sevas.length) return null;
  const m = getMessages(locale);
  return (
    <section id="book" aria-labelledby="book-title" className="mx-auto max-w-[1180px] scroll-mt-24 px-4 pt-14 xl:px-0">
      <OrnateHeading id="book-title" title={t.catalogue.title[locale]} />
      <p className="mx-auto mt-3 max-w-[640px] text-center text-[16px] leading-[1.6] text-rd-ink-2">{t.catalogue.lead[locale]}</p>
      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sevas.map((s) => (
          <SevaCard
            key={s.id}
            icon="fire"
            title={s.title[locale]}
            body={s.summary[locale]}
            price={fill(t.catalogue.from[locale], { price: formatPaise(Math.min(...s.packages.map((p) => p.pricePaise)), locale) })}
            cta={t.catalogue.book[locale]}
            comingSoon={m.comingSoon}
            href={localePath(locale, `/seva/${s.slug}`)}
            badges={badges(s, locale)}
          />
        ))}
      </div>
      <ul className="mt-6 grid gap-2 rounded-2xl bg-cream-2 p-4 text-[14.5px] leading-[1.6] text-rd-ink-2 sm:grid-cols-2 sm:p-5">
        {[t.catalogue.trust.who, t.catalogue.trust.proof, t.catalogue.trust.cancel, t.catalogue.trust.noPromise].map((x) => (
          <li key={x.en}>• {x[locale]}</li>
        ))}
        <li className="sm:col-span-2">
          <b className="text-rd-ink">{m.booking.operator}:</b> {brand.trust.legalName[locale]}
        </li>
      </ul>
    </section>
  );
}

/* ---------- /seva/[slug] ---------- */

async function BookBody({ locale, params }: { locale: Locale; params: Promise<{ slug: string }> }) {
  await sevaContext();
  const { slug } = await params;
  const seva = /^[a-z0-9-]{3,60}$/.test(slug) ? await getPublicSeva(slug) : null;
  if (!seva) notFound();
  const m = getMessages(locale);
  const facts = [
    [t.detail.deity, seva.deity[locale]],
    [t.detail.by, seva.by[locale]],
    [t.detail.where, seva.where[locale]],
    [t.detail.when, clock(seva.startMinute)],
    [t.detail.duration, fill(t.detail.minutes[locale], { n: seva.durationMinutes })],
  ] as const;
  return (
    <div className="grid gap-6">
      <section className="rd-card p-5 sm:p-6">
        <h2 className="font-head text-[24px] font-bold text-maroon">{seva.title[locale]}</h2>
        <h3 className="mt-3 font-head text-[18px] font-bold text-maroon">{t.detail.what[locale]}</h3>
        <p className="mt-1 whitespace-pre-line text-[15.5px] leading-[1.7] text-rd-ink-2">{seva.what[locale]}</p>
        <dl className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {facts.map(([label, value]) => (
            <div key={label.en} className="flex gap-2 text-[15px]">
              <dt className="font-semibold text-rd-ink">{label[locale]}:</dt>
              <dd className="text-rd-ink-2">{value}</dd>
            </div>
          ))}
        </dl>
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {badges(seva, locale).map((b) => (
            <li key={b.label} className="inline-flex items-center gap-1 rounded-full bg-cream-2 px-2.5 py-1 text-[13px] font-semibold text-rd-ink-2">
              <Icon icon={b.icon} size={15} />
              {b.label}
            </li>
          ))}
        </ul>
        {seva.inPerson ? <p className="mt-3 text-[14.5px] text-rd-ink-2">{t.detail.inPerson[locale]}</p> : null}
        <p className="mt-3 text-[14px] text-rd-muted">{t.detail.noPromise[locale]}</p>
      </section>
      <SevaBookingFlow locale={locale} seva={seva} m={m} trust={{ name: brand.trust.legalName[locale], regNo: brand.trust.registrationNo[locale] }} privacyHref={localePath(locale, "/legal/privacy")} />
    </div>
  );
}

export function SevaBookPage({ locale, params }: { locale: Locale; params: Promise<{ slug: string }> }) {
  return (
    <SitePage locale={locale} path="/seva" active="seva">
      <section className="bg-linear-to-br from-maroon-dark via-maroon to-maroon-dark px-4 py-8 text-center text-on-dark sm:py-10">
        <h1 className="font-head text-[30px] font-bold text-gold-light sm:text-[38px]">{t.catalogue.title[locale]}</h1>
        <p className="mx-auto mt-2 max-w-[560px] text-[16px] leading-[1.6]">{t.catalogue.lead[locale]}</p>
      </section>
      <div className="mx-auto w-full max-w-[1180px] px-4 py-8 xl:px-0">
        <Suspense fallback={<p className="text-rd-muted">…</p>}>
          <BookBody locale={locale} params={params} />
        </Suspense>
      </div>
    </SitePage>
  );
}

/* ---------- /khata/seva ---------- */

async function KhataSevaBody({ locale }: { locale: Locale }) {
  const ctx = await sevaContext();
  const devotee = await currentDevotee(ctx);
  if (!devotee) {
    return (
      <p className="rd-card p-5">
        {locale === "hi" ? "अपनी बुकिंग देखने के लिए मोबाइल से साइन इन करें:" : "Sign in with your mobile to see your bookings:"}{" "}
        <a href={localePath(locale, "/tokri/checkout")} className="font-semibold text-sindoor-dark underline">
          {checkoutText.title[locale]}
        </a>
      </p>
    );
  }
  const now = new Date();
  const rows = await listOwnBookings(ctx.db, devotee.id);
  if (!rows.length) return <p className="rd-card p-5 text-rd-ink-2">{t.account.empty[locale]}</p>;
  const cards = await Promise.all(
    rows.map(async (r) => {
      const b = r.b;
      const open = (b.status === "confirmed" || b.status === "scheduled") && r.inPerson;
      const qr = open ? await QRCode.toString(`${brand.url}/admin/seva/pravesh?c=${encodeURIComponent(entryToken(ctx.key, b.id, b.code))}`, { type: "svg", errorCorrectionLevel: "M", margin: 1, width: 200 }) : null;
      return {
        id: b.id,
        sevaId: b.sevaId,
        code: b.code,
        status: b.status,
        date: b.date,
        title: `${locale === "hi" ? r.sevaHi : r.sevaEn} · ${locale === "hi" ? r.packageHi : r.packageEn}`,
        amount: formatPaise(b.amountPaise, locale),
        refund: formatPaise(Math.floor((b.amountPaise * b.cancelRefundPercent) / 100), locale),
        refundPercent: b.cancelRefundPercent,
        canChange: b.status === "confirmed" && selfServiceOpen(b, now),
        canReschedule: b.status === "confirmed" && selfServiceOpen(b, now) && b.rescheduleCount < 1,
        hasProof: (b.status === "proof_sent" || b.status === "closed") && !!b.proofId,
        qr,
      };
    }),
  );
  return (
    <ul className="grid gap-4">
      {cards.map((c) => (
        <li key={c.id}>
          <MyBookingCard locale={locale} booking={c} />
        </li>
      ))}
    </ul>
  );
}

export function KhataSevaPage({ locale }: { locale: Locale }) {
  return (
    <Frame locale={locale} path="/khata/seva" title={t.account.title[locale]} lead={t.account.description[locale]}>
      <KhataSevaBody locale={locale} />
    </Frame>
  );
}
