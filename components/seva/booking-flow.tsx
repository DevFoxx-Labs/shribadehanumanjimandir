"use client";

import { Add01Icon, Cancel01Icon, ShoppingBasket01Icon, SquareLock02Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, useTransition } from "react";
import { sevaDaysAction } from "@/app/seva/actions";
import { quoteAction } from "@/app/tokri/actions";
import { Icon } from "@/components/icon";
import { BookingSummary } from "@/components/ramdoot/booking-summary";
import { SevaDayPicker } from "@/components/ramdoot/date-picker";
import { TextAreaField, TextField } from "@/components/ramdoot/form-field";
import { PackageSelector } from "@/components/ramdoot/package-selector";
import { Button } from "@/components/ui/button";
import { fill } from "@/content/commerce/text";
import { sevaText as t } from "@/content/commerce/seva-text";
import { addToBasket } from "@/lib/basket";
import type { PublicSeva } from "@/lib/data/public";
import { localePath, type Locale } from "@/lib/i18n";
import { formatPaise } from "@/lib/money";
import type { Messages } from "@/messages/hi";

/**
 * Seva booking (Plan E2, DESIGN §4.2): ① package (none pre-selected) → ② date (live days from
 * the server; full = "भर गया", past the cut-off = not shown) → ③ sankalp, then the summary with
 * the cancellation rule shown before payment. Both buttons first ask the server to price and
 * check the line (quoteAction); the basket in this browser then holds the choice, never a price.
 */
const NAME_RE = /^[\p{L}\p{M} .'-]{2,60}$/u;
const MAX_FAMILY = 5;

function validPhone(v: string): boolean {
  const d = v.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(d);
}

type Errors = Partial<Record<"package" | "date" | "name" | "whatsapp" | "family" | "server", string>>;

function StepCard({ n, title, id, children }: { n: number; title: string; id: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="rd-card p-5 sm:p-[22px]">
      <h2 id={id} className="mb-3.5 flex items-center gap-2.5 font-head text-[19px] font-bold text-maroon sm:text-[21px]">
        <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sindoor font-body text-[14px] font-bold text-white">
          {n}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function SevaBookingFlow({ locale, seva, m, trust, privacyHref }: { locale: Locale; seva: PublicSeva; m: Messages; trust: { name: string; regNo: string }; privacyHref: string }) {
  const router = useRouter();
  const uid = useId();
  const [pkg, setPkg] = useState("");
  const [day, setDay] = useState<string | null>(null);
  const [days, setDays] = useState<{ date: string; left: number }[] | null>(null);
  const [daysError, setDaysError] = useState(false);
  const [name, setName] = useState("");
  const [family, setFamily] = useState<string[]>([]);
  const [gotra, setGotra] = useState("");
  const [wish, setWish] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [added, setAdded] = useState(false);

  // "Book again" (PRD ACC-12): the same package from the link, if it is still offered. The date
  // and the sankalp are chosen fresh.
  useEffect(() => {
    // After hydration (the static HTML has no query): read the link once, then apply it.
    const id = setTimeout(() => {
      const p = new URLSearchParams(window.location.search).get("package");
      if (p && seva.packages.some((x) => x.id === p)) setPkg(p);
    }, 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [pending, start] = useTransition();
  const [loadKey, setLoadKey] = useState(0);

  useEffect(() => {
    let live = true;
    sevaDaysAction(seva.id)
      .then((r) => {
        if (!live) return;
        if (r.ok) {
          setDays(r.days);
          setDaysError(false);
        } else setDaysError(true);
      })
      .catch(() => live && setDaysError(true));
    return () => {
      live = false;
    };
  }, [seva.id, loadKey]);

  const chosen = seva.packages.find((p) => p.id === pkg) ?? null;
  const fmtDay = (d: string) => new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(new Date(`${d}T12:00:00+05:30`));
  const rows = [
    { label: t.summary.package[locale], value: chosen ? `${chosen.title[locale]} · ${formatPaise(chosen.pricePaise, locale)}` : "—" },
    { label: t.summary.date[locale], value: day ? fmtDay(day) : "—" },
    { label: t.summary.devotee[locale], value: name.trim() || "—" },
  ];
  const proof = fill((seva.proofType === "video" ? t.detail.proofVideo : t.detail.proofPhoto)[locale], { h: String(seva.proofSlaHours) });
  const rule = seva.cancelRefundPercent > 0 ? fill(t.summary.cancelRule[locale], { h: String(seva.cancelCutoffHours), p: String(seva.cancelRefundPercent) }) : fill(t.summary.noRefund[locale], { h: String(seva.cancelCutoffHours) });

  function validate(): Errors {
    const e: Errors = {};
    if (!chosen) e.package = t.form.errors.package[locale];
    if (!day) e.date = t.form.errors.date[locale];
    if (!NAME_RE.test(name.trim())) e.name = t.form.errors.name[locale];
    if (!validPhone(whatsapp)) e.whatsapp = t.form.errors.whatsapp[locale];
    if (family.some((f) => !NAME_RE.test(f.trim()))) e.family = t.form.errors.family[locale];
    return e;
  }

  function submit(then: "basket" | "pay") {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(`${uid}-${Object.keys(e)[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const line = {
      kind: "seva" as const,
      ref: pkg,
      qty: 1,
      details: { date: day, name: name.trim(), family: family.map((f) => f.trim()).filter(Boolean), gotra: gotra.trim() || null, wish: wish.trim() || null, whatsapp: whatsapp.trim() },
    };
    start(async () => {
      const q = await quoteAction([line]);
      if (!q.ok) {
        setErrors({ server: (q.error === "throttled" ? t.form.errors.throttled : t.form.errors.unavailable)[locale] });
        setLoadKey((k) => k + 1); // the day may have filled up meanwhile: reload the days
        return;
      }
      addToBasket(line);
      if (then === "pay") router.push(localePath(locale, "/tokri/checkout"));
      else setAdded(true);
    });
  }

  return (
    <div className="grid gap-6 pb-24 lg:grid-cols-[1.6fr_1fr] lg:gap-7 lg:pb-0">
      <div className="grid content-start gap-4">
        <StepCard n={1} title={t.steps.package[locale]} id={`${uid}-package`}>
          <PackageSelector
            label={t.steps.package[locale]}
            value={pkg}
            onValueChange={(v) => {
              setPkg(v);
              setAdded(false);
            }}
            options={seva.packages.map((p) => ({ id: p.id, title: p.title[locale], body: p.inclusions[locale], price: formatPaise(p.pricePaise, locale), popular: p.popular ? m.seva.popular : undefined }))}
          />
          {errors.package ? <p role="alert" className="mt-2 text-[14px] font-semibold text-sindoor-dark">{errors.package}</p> : null}
        </StepCard>

        <StepCard n={2} title={t.steps.date[locale]} id={`${uid}-date`}>
          {days ? (
            days.length ? (
              <SevaDayPicker
                label={t.steps.date[locale]}
                days={days}
                value={day}
                onValueChange={(v) => {
                  setDay(v);
                  setAdded(false);
                }}
                locale={locale}
                labels={{ full: t.date.full[locale], left: (n) => fill(t.date.left[locale], { n: String(n) }) }}
              />
            ) : (
              <p className="text-[15px] text-rd-ink-2">{t.date.none[locale]}</p>
            )
          ) : daysError ? (
            <p role="alert" className="flex flex-wrap items-center gap-3 text-[15px] text-sindoor-dark">
              {t.date.error[locale]}
              <Button variant="outline" size="md" onClick={() => setLoadKey((k) => k + 1)}>
                {t.date.retry[locale]}
              </Button>
            </p>
          ) : (
            <div aria-busy className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
              <span className="sr-only">{t.date.loading[locale]}</span>
              {Array.from({ length: 7 }, (_, i) => (
                <div key={i} aria-hidden className="h-[84px] rounded-[12px] border border-rd-line bg-white" />
              ))}
            </div>
          )}
          <p className="mt-2.5 text-[13.5px] text-rd-muted">{fill(t.date.window[locale], { h: String(seva.bookingCutoffHours) })}</p>
          {errors.date ? <p role="alert" className="mt-1 text-[14px] font-semibold text-sindoor-dark">{errors.date}</p> : null}
        </StepCard>

        <StepCard n={3} title={t.steps.sankalp[locale]} id={`${uid}-name`}>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <TextField label={t.form.name[locale]} required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={60} error={errors.name} />
            <div id={`${uid}-whatsapp`}>
            <TextField
              label={t.form.whatsapp[locale]}
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="98XXXXXXXX"
              maxLength={16}
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              hint={t.form.whatsappHint[locale]}
              error={errors.whatsapp}
            />
            </div>
            <div className="sm:col-span-2" id={`${uid}-family`}>
              <p className="mb-1.5 text-[13.5px] font-semibold text-rd-ink-2">{t.form.family[locale]}</p>
              <ul className="grid gap-2">
                {family.map((f, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <input
                      aria-label={`${t.form.family[locale]} ${i + 1}`}
                      value={f}
                      maxLength={60}
                      placeholder={t.form.familyPh[locale]}
                      onChange={(e) => setFamily((all) => all.map((x, j) => (j === i ? e.target.value : x)))}
                      className="min-h-12 flex-1 rounded-[12px] border-[1.5px] border-rd-line bg-white px-3.5 text-[16px] focus-visible:border-sindoor focus-visible:outline-none"
                    />
                    <button
                      type="button"
                      aria-label={`${t.form.removeFamily[locale]} ${i + 1}`}
                      onClick={() => setFamily((all) => all.filter((_, j) => j !== i))}
                      className="grid size-12 place-items-center rounded-full text-sindoor-dark hover:bg-cream-2"
                    >
                      <Icon icon={Cancel01Icon} size={20} />
                    </button>
                  </li>
                ))}
              </ul>
              {family.length < MAX_FAMILY ? (
                <Button type="button" variant="outline" size="md" className="mt-2" onClick={() => setFamily((all) => [...all, ""])}>
                  <Icon icon={Add01Icon} size={16} />
                  {t.form.addFamily[locale]}
                </Button>
              ) : null}
              {errors.family ? <p role="alert" className="mt-1 text-[14px] font-semibold text-sindoor-dark">{errors.family}</p> : null}
            </div>
            <TextField label={t.form.gotra[locale]} value={gotra} onChange={(e) => setGotra(e.target.value)} maxLength={40} />
            <TextAreaField className="sm:col-span-2" label={t.form.wish[locale]} placeholder={t.form.wishPh[locale]} maxLength={200} value={wish} onChange={(e) => setWish(e.target.value)} hint={`${wish.length}/200`} />
          </div>
          <p className="mt-4 rounded-[12px] bg-cream-2 px-3.5 py-3 text-[13.5px] leading-[1.6] text-rd-ink-2">
            {t.form.notice[locale].split("{privacy}")[0]}
            <a href={privacyHref} className="font-semibold text-sindoor-dark underline">
              {t.form.privacy[locale]}
            </a>
            {t.form.notice[locale].split("{privacy}")[1]}
          </p>
        </StepCard>
      </div>

      <div>
        <BookingSummary
          rows={rows}
          total={chosen ? formatPaise(chosen.pricePaise, locale) : "—"}
          m={m}
          trust={{ ...trust, has80G: false }}
          enabled
          proof={proof}
          notes={
            <>
              <p>{rule}</p>
              <p className="mt-1.5 text-rd-muted">{t.detail.noPromise[locale]}</p>
            </>
          }
          actions={
            <div className="grid gap-2.5">
              <Button size="lg" className="w-full" disabled={pending} onClick={() => submit("pay")}>
                <Icon icon={SquareLock02Icon} size={18} />
                {t.summary.payNow[locale]}
              </Button>
              <Button size="lg" variant="outline" className="w-full" disabled={pending} onClick={() => submit("basket")}>
                <Icon icon={ShoppingBasket01Icon} size={18} />
                {t.summary.addToBasket[locale]}
              </Button>
              {errors.server ? <p role="alert" className="text-[14px] font-semibold text-sindoor-dark">{errors.server}</p> : null}
              {added ? (
                <p role="status" className="rounded-xl bg-[#e9f4ec] px-3.5 py-2.5 text-[15px] text-tulsi">
                  {t.summary.added[locale]}{" "}
                  <Link href={localePath(locale, "/tokri")} className="font-semibold underline">
                    {t.summary.viewBasket[locale]}
                  </Link>
                </p>
              ) : null}
            </div>
          }
        />
      </div>

      {/* Mobile: total + continue stay in reach (DESIGN §4.2). */}
      <div className="fixed inset-x-0 bottom-[calc(78px+env(safe-area-inset-bottom))] z-30 flex items-center justify-between gap-3 border-t border-rd-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <span className="font-head text-[20px] font-bold text-maroon">{chosen ? formatPaise(chosen.pricePaise, locale) : "—"}</span>
        <Button size="lg" disabled={pending} onClick={() => submit("pay")}>
          {t.summary.payNow[locale]}
        </Button>
      </div>
    </div>
  );
}
