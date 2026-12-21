"use client";

import { MinusSignIcon, PlusSignIcon, ShoppingBasket01Icon, SquareLock02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Checkbox, RadioGroup } from "radix-ui";
import { useEffect, useId, useState, useTransition } from "react";
import { checkPincodeAction } from "@/app/prasad/actions";
import { quoteAction } from "@/app/tokri/actions";
import { Icon } from "@/components/icon";
import { TextField } from "@/components/ramdoot/form-field";
import { Button } from "@/components/ui/button";
import { prasadText as t } from "@/content/commerce/prasad-text";
import { fill } from "@/content/commerce/text";
import { addToBasket } from "@/lib/basket";
import { localePath, type Locale } from "@/lib/i18n";
import { formatPaise } from "@/lib/money";

/**
 * Prasad order form (Plan G1/G2, PRD PRASAD-10…13): delivery or counter pickup (nothing
 * pre-selected), quantity within the staff's per-order limit, a pincode check, gift delivery to
 * someone else, and the food policy shown before payment. The server re-validates everything
 * (quoteAction, then the checkout); the basket in this browser holds choices, never a price.
 */
const NAME_RE = /^[\p{L}\p{M} .'-]{2,80}$/u;
const PHONE_RE = /^(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}$/;
const PIN_RE = /^[1-9][0-9]{5}$/;

type Errors = Partial<Record<"mode" | "pincode" | "giftName" | "giftPhone" | "line1" | "city" | "state" | "server", string>>;

export type OrderFormProduct = { id: string; title: string; pricePaise: number; maxPerOrder: number; delivery: boolean; pickup: boolean; left: number };

export function PrasadOrderForm({ locale, product, pickupWhere, shippingHref }: { locale: Locale; product: OrderFormProduct; pickupWhere: string | null; shippingHref: string }) {
  const router = useRouter();
  const uid = useId();
  const max = Math.max(0, Math.min(product.maxPerOrder, product.left));
  const [mode, setMode] = useState(product.delivery && !product.pickup ? "delivery" : !product.delivery && product.pickup ? "pickup" : "");
  const [qty, setQty] = useState(1);
  const [pin, setPin] = useState("");
  const [pinState, setPinState] = useState<{ served: boolean; days: number | null } | null>(null);
  const [gift, setGift] = useState(false);
  const [g, setG] = useState({ name: "", phone: "", line1: "", line2: "", city: "", state: "", message: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [added, setAdded] = useState(false);
  const [pending, start] = useTransition();
  const [checking, startCheck] = useTransition();

  // "Order again" (PRD ACC-12): mode and quantity from the link, within this product's limits.
  useEffect(() => {
    // After hydration (the static HTML has no query): read the link once, then apply it.
    const id = setTimeout(() => {
      const q = new URLSearchParams(window.location.search);
      const m = q.get("mode");
      const n = Number(q.get("qty"));
      if ((m === "delivery" && product.delivery) || (m === "pickup" && product.pickup)) setMode(m);
      if (Number.isInteger(n) && n >= 1) setQty(Math.min(n, Math.max(1, max)));
    }, 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (max === 0) return <p className="rd-card p-5 font-semibold text-sindoor-dark">{t.soldOut[locale]}</p>;

  function checkPin(code: string) {
    if (!PIN_RE.test(code)) {
      setErrors((e) => ({ ...e, pincode: t.errors.pincode[locale] }));
      return;
    }
    startCheck(async () => {
      const r = await checkPincodeAction(code);
      if (!r.ok) setErrors((e) => ({ ...e, pincode: (r.error === "throttled" ? t.errors.throttled : t.errors.pincode)[locale] }));
      else {
        setErrors((e) => ({ ...e, pincode: undefined }));
        setPinState({ served: r.served, days: r.days });
      }
    });
  }

  function validate(): Errors {
    const e: Errors = {};
    if (mode !== "delivery" && mode !== "pickup") e.mode = t.errors.mode[locale];
    if (mode === "delivery" && gift) {
      if (!NAME_RE.test(g.name.trim())) e.giftName = t.errors.giftName[locale];
      if (!PHONE_RE.test(g.phone.trim())) e.giftPhone = t.errors.giftPhone[locale];
      if (g.line1.trim().length < 3) e.line1 = t.errors.line1[locale];
      if (g.city.trim().length < 2) e.city = t.errors.city[locale];
      if (g.state.trim().length < 2) e.state = t.errors.state[locale];
      if (!PIN_RE.test(pin)) e.pincode = t.errors.pincode[locale];
      else if (pinState && !pinState.served) e.pincode = t.form.notServed[locale];
    }
    return e;
  }

  function submit(then: "basket" | "pay") {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(`${uid}-${Object.keys(e)[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const giftDetails = mode === "delivery" && gift ? { name: g.name.trim(), phone: g.phone.trim(), line1: g.line1.trim(), line2: g.line2.trim() || null, city: g.city.trim(), state: g.state.trim(), pincode: pin, message: g.message.trim() || null } : null;
    const line = { kind: "prasad" as const, ref: product.id, qty, details: { mode, ...(giftDetails ? { gift: giftDetails } : {}) } };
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

  const err = (k: keyof Errors) => (errors[k] ? <p role="alert" className="mt-1.5 text-[14px] font-semibold text-sindoor-dark">{errors[k]}</p> : null);
  const chip = "flex min-h-12 items-center justify-center rounded-[12px] border-[1.5px] border-rd-line bg-white px-3 text-[15px] font-semibold text-rd-ink transition-colors data-[state=checked]:border-sindoor data-[state=checked]:bg-peach data-[state=checked]:text-sindoor-dark data-disabled:opacity-40";

  return (
    <div className="grid gap-5">
      <section id={`${uid}-mode`} aria-labelledby={`${uid}-mh`} className="rd-card p-5 sm:p-6">
        <h2 id={`${uid}-mh`} className="mb-3 font-head text-[20px] font-bold text-maroon">{t.form.how[locale]}</h2>
        <RadioGroup.Root aria-labelledby={`${uid}-mh`} value={mode} onValueChange={(v) => { setMode(v); setAdded(false); }} className="grid gap-2 sm:grid-cols-2">
          <RadioGroup.Item value="delivery" disabled={!product.delivery} className={chip}>{t.form.delivery[locale]}</RadioGroup.Item>
          <RadioGroup.Item value="pickup" disabled={!product.pickup} className={chip}>{t.form.pickup[locale]}</RadioGroup.Item>
        </RadioGroup.Root>
        {err("mode")}
        {mode === "pickup" && pickupWhere ? <p className="mt-3 rounded-xl bg-cream-2 px-3.5 py-2.5 text-[14.5px] text-rd-ink-2"><b className="text-rd-ink">{t.pickupWhere[locale]}:</b> {pickupWhere}</p> : null}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="text-[15px] font-semibold text-rd-ink-2">{t.form.qty[locale]}</span>
          <div role="group" aria-label={t.form.qty[locale]} className="flex items-center gap-1.5">
            <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} disabled={qty <= 1} aria-label={t.form.less[locale]} className="flex size-11 items-center justify-center rounded-full border border-rd-line bg-white text-rd-ink-2 hover:bg-cream-2 disabled:opacity-40">
              <Icon icon={MinusSignIcon} size={18} />
            </button>
            <span className="min-w-7 text-center font-semibold" aria-live="polite">{qty}</span>
            <button type="button" onClick={() => setQty(Math.min(max, qty + 1))} disabled={qty >= max} aria-label={t.form.more[locale]} className="flex size-11 items-center justify-center rounded-full border border-rd-line bg-white text-rd-ink-2 hover:bg-cream-2 disabled:opacity-40">
              <Icon icon={PlusSignIcon} size={18} />
            </button>
          </div>
          <span className="text-[13.5px] text-rd-muted">{fill(t.form.max[locale], { n: max })}</span>
        </div>
      </section>

      {mode === "delivery" ? (
        <section aria-labelledby={`${uid}-dh`} className="rd-card p-5 sm:p-6">
          <h2 id={`${uid}-dh`} className="sr-only">{t.form.delivery[locale]}</h2>
          <div id={`${uid}-pincode`} className="flex items-end gap-2">
            <TextField className="flex-1" label={t.form.pincode[locale]} inputMode="numeric" autoComplete="postal-code" maxLength={6} value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, "")); setPinState(null); }} />
            <Button type="button" variant="outline" className="h-[46px]" disabled={checking} onClick={() => checkPin(pin)}>{t.form.check[locale]}</Button>
          </div>
          {pinState ? <p role="status" className={pinState.served ? "mt-2 text-[14.5px] text-tulsi" : "mt-2 text-[14.5px] font-semibold text-sindoor-dark"}>{pinState.served ? fill(t.form.served[locale], { n: pinState.days ?? "" }) : t.form.notServed[locale]}</p> : null}
          {err("pincode")}

          <label htmlFor={`${uid}-gift`} className="mt-3 flex min-h-11 cursor-pointer items-start gap-2.5 py-1.5 text-[15px] text-rd-ink-2">
            <Checkbox.Root id={`${uid}-gift`} checked={gift} onCheckedChange={(v) => setGift(v === true)} className="mt-0.5 flex size-[22px] shrink-0 items-center justify-center rounded-[6px] border-2 border-[#c9b79f] bg-white data-[state=checked]:border-sindoor data-[state=checked]:bg-sindoor">
              <Checkbox.Indicator><Icon icon={Tick02Icon} size={15} strokeWidth={2.6} className="text-white" /></Checkbox.Indicator>
            </Checkbox.Root>
            <span>{t.form.gift[locale]}</span>
          </label>
          {gift ? (
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <p className="text-[13.5px] text-rd-muted sm:col-span-2">{t.form.giftWhy[locale]}</p>
              <div id={`${uid}-giftName`}><TextField label={t.form.giftName[locale]} required autoComplete="off" maxLength={80} value={g.name} onChange={(e) => setG({ ...g, name: e.target.value })} error={errors.giftName} /></div>
              <div id={`${uid}-giftPhone`}><TextField label={t.form.giftPhone[locale]} required type="tel" inputMode="tel" autoComplete="off" maxLength={16} value={g.phone} onChange={(e) => setG({ ...g, phone: e.target.value })} error={errors.giftPhone} /></div>
              <div id={`${uid}-line1`} className="sm:col-span-2"><TextField label={t.form.line1[locale]} required autoComplete="off" maxLength={120} value={g.line1} onChange={(e) => setG({ ...g, line1: e.target.value })} error={errors.line1} /></div>
              <TextField className="sm:col-span-2" label={t.form.line2[locale]} autoComplete="off" maxLength={120} value={g.line2} onChange={(e) => setG({ ...g, line2: e.target.value })} />
              <div id={`${uid}-city`}><TextField label={t.form.city[locale]} required autoComplete="off" maxLength={60} value={g.city} onChange={(e) => setG({ ...g, city: e.target.value })} error={errors.city} /></div>
              <div id={`${uid}-state`}><TextField label={t.form.state[locale]} required autoComplete="off" maxLength={60} value={g.state} onChange={(e) => setG({ ...g, state: e.target.value })} error={errors.state} /></div>
              <TextField className="sm:col-span-2" label={t.form.message[locale]} autoComplete="off" maxLength={150} value={g.message} onChange={(e) => setG({ ...g, message: e.target.value })} />
            </div>
          ) : (
            <p className="mt-1 text-[14px] text-rd-muted">{t.form.ownAddress[locale]}</p>
          )}
        </section>
      ) : null}

      <p className="rounded-[12px] bg-cream-2 px-3.5 py-3 text-[14px] leading-[1.6] text-rd-ink-2">
        {t.form.policy[locale]}{" "}
        <a href={shippingHref} className="font-semibold text-sindoor-dark underline">{t.form.policyLink[locale]}</a>
      </p>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <Button size="lg" variant="gold" className="w-full" disabled={pending} onClick={() => submit("pay")}>
          <Icon icon={SquareLock02Icon} size={18} />
          {t.form.buy[locale]} · {formatPaise(product.pricePaise * qty, locale)}
        </Button>
        <Button size="lg" variant="outline" className="w-full" disabled={pending} onClick={() => submit("basket")}>
          <Icon icon={ShoppingBasket01Icon} size={18} />
          {t.form.add[locale]}
        </Button>
      </div>
      {errors.server ? <p role="alert" className="text-[14px] font-semibold text-sindoor-dark">{errors.server}</p> : null}
      {added ? (
        <p role="status" className="rounded-xl bg-[#e9f4ec] px-3.5 py-2.5 text-[15px] text-tulsi">
          {t.form.added[locale]}{" "}
          <Link href={localePath(locale, "/tokri")} className="font-semibold underline">{t.form.viewBasket[locale]}</Link>
        </p>
      ) : null}
    </div>
  );
}
