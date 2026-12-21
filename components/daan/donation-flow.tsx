"use client";

import { ShoppingBasket01Icon, SquareLock02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Checkbox, RadioGroup } from "radix-ui";
import { useEffect, useId, useState, useTransition } from "react";
import { quoteAction } from "@/app/tokri/actions";
import { Icon } from "@/components/icon";
import { TextField } from "@/components/ramdoot/form-field";
import { Button } from "@/components/ui/button";
import { DAAN_AMOUNTS, daanText as t } from "@/content/commerce/daan-text";
import { fill } from "@/content/commerce/text";
import { addToBasket } from "@/lib/basket";
import type { PublicPurpose } from "@/lib/data/public";
import { localePath, type Locale } from "@/lib/i18n";
import { formatPaise, parseRupees } from "@/lib/money";
import { cn } from "@/lib/utils";

/**
 * Donation on one screen (Plan F1, DESIGN §4.3, PRD DAAN-10…13): purpose chips (selected =
 * maroon), amount grid (selected = sindoor border + peach; none pre-selected) or a custom
 * amount, name or anonymous, an optional dedication, 80G (PAN) only when the trust has it, the
 * Indian-source declaration (unticked; required), then the sticky "₹ X दान करें" button.
 * The server re-validates everything (quoteAction, then the checkout); the basket in this
 * browser holds the donor's choice, never a price.
 */
const NAME_RE = /^[\p{L}\p{M} .'-]{2,80}$/u;
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

type Errors = Partial<Record<"purpose" | "amount" | "name" | "dedication" | "pan" | "declaration" | "server", string>>;

function Tick({ checked, onChange, id, children, describedBy }: { checked: boolean; onChange: (v: boolean) => void; id: string; children: React.ReactNode; describedBy?: string }) {
  return (
    <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-2.5 py-1.5 text-[15px] text-rd-ink-2">
      <Checkbox.Root
        id={id}
        checked={checked}
        onCheckedChange={(v) => onChange(v === true)}
        aria-describedby={describedBy}
        className="mt-0.5 flex size-[22px] shrink-0 items-center justify-center rounded-[6px] border-2 border-[#c9b79f] bg-white data-[state=checked]:border-sindoor data-[state=checked]:bg-sindoor"
      >
        <Checkbox.Indicator>
          <Icon icon={Tick02Icon} size={15} strokeWidth={2.6} className="text-white" />
        </Checkbox.Indicator>
      </Checkbox.Root>
      <span>{children}</span>
    </label>
  );
}

export function DonationFlow({
  locale,
  purposes,
  allow80G,
  limits,
  privacyHref,
}: {
  locale: Locale;
  purposes: PublicPurpose[];
  allow80G: boolean;
  limits: { minPaise: number; maxPaise: number };
  privacyHref: string;
}) {
  const router = useRouter();
  const uid = useId();
  const [purpose, setPurpose] = useState("");
  const [chip, setChip] = useState("");
  const [custom, setCustom] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [name, setName] = useState("");
  const [dedicate, setDedicate] = useState(false);
  const [dedication, setDedication] = useState("");
  const [want80G, setWant80G] = useState(false);
  const [pan, setPan] = useState("");
  const [declared, setDeclared] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [added, setAdded] = useState(false);
  const [pending, start] = useTransition();

  // "Donate again" (PRD ACC-12): purpose and amount prefilled from the link, checked against the
  // live purposes and digits only. Name, PAN and the declaration are never prefilled.
  useEffect(() => {
    // After hydration (the static HTML has no query): read the link once, then apply it.
    const id = setTimeout(() => {
      const q = new URLSearchParams(window.location.search);
      const p = q.get("purpose");
      const a = q.get("amount");
      if (p && purposes.some((x) => x.id === p)) setPurpose(p);
      if (a && /^[1-9][0-9]{0,6}$/.test(a)) {
        setChip("other");
        setCustom(a);
      }
    }, 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rupees = chip === "other" ? custom.trim() : chip;
  const paise = rupees ? parseRupees(rupees) : null;
  const inRange = paise !== null && paise >= limits.minPaise && paise <= limits.maxPaise;
  const chosen = purposes.find((p) => p.id === purpose) ?? null;
  const range = { min: (limits.minPaise / 100).toLocaleString("en-IN"), max: (limits.maxPaise / 100).toLocaleString("en-IN") };
  const payLabel = inRange && paise ? fill(t.pay[locale], { amount: formatPaise(paise, locale) }) : t.payEmpty[locale];

  function validate(): Errors {
    const e: Errors = {};
    if (!chosen) e.purpose = t.errors.purpose[locale];
    if (!rupees) e.amount = t.errors.amount[locale];
    else if (!inRange) e.amount = fill(t.errors.range[locale], range);
    if (!anonymous && !NAME_RE.test(name.trim())) e.name = t.errors.name[locale];
    if (dedicate && dedication.trim() && !NAME_RE.test(dedication.trim())) e.dedication = t.errors.dedication[locale];
    if (allow80G && want80G && !anonymous && !PAN_RE.test(pan.trim().toUpperCase())) e.pan = t.errors.pan[locale];
    if (!declared) e.declaration = t.errors.declaration[locale];
    return e;
  }

  function submit(then: "basket" | "pay") {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(`${uid}-${Object.keys(e)[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const with80G = allow80G && want80G && !anonymous;
    const line = {
      kind: "daan" as const,
      ref: purpose,
      qty: 1,
      details: {
        rupees,
        anonymous,
        name: anonymous ? null : name.trim(),
        dedication: dedicate && dedication.trim() ? dedication.trim() : null,
        want80G: with80G,
        pan: with80G ? pan.trim().toUpperCase() : null,
        declaration: true as const,
      },
    };
    start(async () => {
      const q = await quoteAction([line]);
      if (!q.ok) {
        setErrors({ server: (q.error === "throttled" ? t.errors.throttled : t.errors.unavailable)[locale] });
        return;
      }
      addToBasket(line);
      if (then === "pay") router.push(localePath(locale, "/tokri/checkout"));
      else setAdded(true);
    });
  }

  if (!purposes.length) return <p className="rd-card p-5 text-[16px] text-rd-ink-2">{t.none[locale]}</p>;

  const err = (k: keyof Errors) => (errors[k] ? <p role="alert" className="mt-1.5 text-[14px] font-semibold text-sindoor-dark">{errors[k]}</p> : null);

  return (
    <div className="grid gap-5 pb-24 lg:pb-0">
      <section id={`${uid}-purpose`} aria-labelledby={`${uid}-ph`} className="rd-card p-5 sm:p-6">
        <h2 id={`${uid}-ph`} className="mb-3 font-head text-[20px] font-bold text-maroon">{t.purpose[locale]}</h2>
        <RadioGroup.Root
          aria-labelledby={`${uid}-ph`}
          value={purpose}
          onValueChange={(v) => {
            setPurpose(v);
            setAdded(false);
          }}
          className="flex flex-wrap gap-2"
        >
          {purposes.map((p) => (
            <RadioGroup.Item
              key={p.id}
              value={p.id}
              className="min-h-11 rounded-full border border-rd-line bg-white px-4 py-2 text-[15px] font-semibold text-rd-ink transition-colors data-[state=checked]:border-maroon data-[state=checked]:bg-maroon data-[state=checked]:text-on-dark-head"
            >
              {p.title[locale]}
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
        {chosen ? (
          <p className="mt-3 rounded-xl bg-cream-2 px-3.5 py-2.5 text-[14.5px] leading-[1.6] text-rd-ink-2">
            <b className="text-rd-ink">{t.where[locale]}:</b> {chosen.where[locale]}
          </p>
        ) : null}
        {err("purpose")}
      </section>

      <section id={`${uid}-amount`} aria-labelledby={`${uid}-ah`} className="rd-card p-5 sm:p-6">
        <h2 id={`${uid}-ah`} className="mb-3 font-head text-[20px] font-bold text-maroon">{t.amount[locale]}</h2>
        <RadioGroup.Root
          aria-labelledby={`${uid}-ah`}
          value={chip}
          onValueChange={(v) => {
            setChip(v);
            setAdded(false);
          }}
          className="grid grid-cols-3 gap-2"
        >
          {[...DAAN_AMOUNTS.map(String), "other"].map((a) => (
            <RadioGroup.Item
              key={a}
              value={a}
              className="flex h-12 items-center justify-center rounded-[12px] border-[1.5px] border-rd-line bg-white text-[16px] font-bold text-rd-ink transition-colors data-[state=checked]:border-sindoor data-[state=checked]:bg-peach data-[state=checked]:text-sindoor-dark"
            >
              {a === "other" ? t.other[locale] : formatPaise(Number(a) * 100, locale)}
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
        {chip === "other" ? (
          <TextField className="mt-3" label={t.otherLabel[locale]} inputMode="decimal" autoComplete="off" maxLength={12} value={custom} onChange={(e) => setCustom(e.target.value)} hint={fill(t.limits[locale], range)} />
        ) : null}
        {err("amount")}
      </section>

      <section aria-labelledby={`${uid}-yh`} className="rd-card p-5 sm:p-6">
        <h2 id={`${uid}-yh`} className="mb-3 font-head text-[20px] font-bold text-maroon">{t.you[locale]}</h2>
        <Tick
          id={`${uid}-anon`}
          checked={anonymous}
          onChange={(v) => {
            setAnonymous(v);
            if (v) setWant80G(false);
          }}
        >
          {t.anonymous[locale]}
        </Tick>
        {!anonymous ? (
          <div id={`${uid}-name`} className="mt-2">
            <TextField label={t.name[locale]} required autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
          </div>
        ) : null}
        <div className="mt-2">
          <Tick id={`${uid}-ded`} checked={dedicate} onChange={setDedicate}>
            {t.dedicate[locale]}
          </Tick>
          {dedicate ? (
            <div id={`${uid}-dedication`}>
              <TextField label={t.dedication[locale]} placeholder={t.dedicationPh[locale]} maxLength={80} value={dedication} onChange={(e) => setDedication(e.target.value)} error={errors.dedication} />
            </div>
          ) : null}
        </div>
        {allow80G ? (
          <div className="mt-2">
            {anonymous ? (
              <p className="text-[14px] text-rd-muted">{t.no80GAnon[locale]}</p>
            ) : (
              <>
                <Tick id={`${uid}-80g`} checked={want80G} onChange={setWant80G}>
                  {t.want80G[locale]}
                </Tick>
                {want80G ? (
                  <div id={`${uid}-pan`}>
                    <TextField label={t.pan[locale]} required autoComplete="off" autoCapitalize="characters" maxLength={10} value={pan} onChange={(e) => setPan(e.target.value.toUpperCase())} hint={t.panHint[locale]} error={errors.pan} className="uppercase" />
                  </div>
                ) : null}
              </>
            )}
          </div>
        ) : null}
        <div id={`${uid}-declaration`} className="mt-3 rounded-xl border border-rd-line bg-white px-3.5 py-2">
          <Tick id={`${uid}-decl`} checked={declared} onChange={setDeclared}>
            {t.declaration[locale]}
          </Tick>
          {err("declaration")}
        </div>
        <p className="mt-3 rounded-[12px] bg-cream-2 px-3.5 py-3 text-[13.5px] leading-[1.6] text-rd-ink-2">
          {t.notice[locale].split("{privacy}")[0]}
          <a href={privacyHref} className="font-semibold text-sindoor-dark underline">
            {t.privacy[locale]}
          </a>
          {t.notice[locale].split("{privacy}")[1]}
        </p>
      </section>

      <div className="grid gap-2.5">
        <Button size="lg" variant="gold" className="hidden w-full lg:inline-flex" disabled={pending} onClick={() => submit("pay")}>
          <Icon icon={SquareLock02Icon} size={18} />
          {payLabel}
        </Button>
        <Button size="lg" variant="outline" className="w-full" disabled={pending} onClick={() => submit("basket")}>
          <Icon icon={ShoppingBasket01Icon} size={18} />
          {t.addToBasket[locale]}
        </Button>
        {errors.server ? <p role="alert" className="text-[14px] font-semibold text-sindoor-dark">{errors.server}</p> : null}
        {added ? (
          <p role="status" className="rounded-xl bg-[#e9f4ec] px-3.5 py-2.5 text-[15px] text-tulsi">
            {t.added[locale]}{" "}
            <Link href={localePath(locale, "/tokri")} className="font-semibold underline">
              {t.viewBasket[locale]}
            </Link>
          </p>
        ) : null}
      </div>

      {/* Mobile: the gold donate button stays in reach (DESIGN §4.3). */}
      <div className={cn("fixed inset-x-0 bottom-[calc(78px+env(safe-area-inset-bottom))] z-30 border-t border-rd-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden")}>
        <Button size="lg" variant="gold" className="w-full" disabled={pending} onClick={() => submit("pay")}>
          <Icon icon={SquareLock02Icon} size={18} />
          {payLabel}
        </Button>
      </div>
    </div>
  );
}
