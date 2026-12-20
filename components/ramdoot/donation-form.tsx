"use client";

import { SquareLock02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Checkbox, RadioGroup } from "radix-ui";
import { useState } from "react";
import { Art } from "@/components/ramdoot/art";
import { TextField } from "@/components/ramdoot/form-field";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Messages } from "@/messages/hi";

/**
 * DonationForm, mobile (§3, DAAN): purpose chips (selected = maroon), amount grid 3×2
 * (selected = sindoor border + peach), name + PAN, an UNTICKED optional WhatsApp opt-in
 * (DPDP: optional consent is off by default and never bundled), fixed bottom pay button.
 * Fail closed: the pay button is disabled unless FEATURE_DONATIONS is on AND a registered
 * trust is configured (PRD §1.2). The server validates amount, PAN format and consent (M8).
 */
export function DonationForm({
  purposes,
  amounts,
  m,
  enabled,
  fixedPay = true,
}: {
  purposes: { id: string; label: string }[];
  amounts: number[];
  m: Messages;
  enabled: boolean;
  fixedPay?: boolean;
}) {
  const [purpose, setPurpose] = useState(purposes[0]?.id ?? "");
  const [amount, setAmount] = useState<string>(String(amounts[1] ?? amounts[0]));
  const [optIn, setOptIn] = useState(false);
  const selected = amount === "other" ? null : Number(amount);

  return (
    <form className="pb-2" onSubmit={(e) => e.preventDefault()} noValidate>
      <Art tone="dusk" className="h-[150px]" />
      <h3 className="mt-4 font-head text-[21px] font-bold text-maroon">{m.donation.title}</h3>
      <p className="mb-3 text-[13.5px] text-rd-muted">{m.donation.lead}</p>

      <RadioGroup.Root aria-label={m.donation.purpose} value={purpose} onValueChange={setPurpose} className="mb-3 flex flex-wrap gap-1.5">
        {purposes.map((p) => (
          <RadioGroup.Item
            key={p.id}
            value={p.id}
            className="min-h-9 rounded-full border border-rd-line bg-white px-3 py-1.5 text-[13px] font-semibold transition-colors data-[state=checked]:border-maroon data-[state=checked]:bg-maroon data-[state=checked]:text-on-dark-head"
          >
            {p.label}
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>

      <RadioGroup.Root aria-label={m.donation.amount} value={amount} onValueChange={setAmount} className="my-3 grid grid-cols-3 gap-2">
        {[...amounts.map(String), "other"].map((a) => (
          <RadioGroup.Item
            key={a}
            value={a}
            className="flex h-12 items-center justify-center rounded-[12px] border-[1.5px] border-rd-line bg-white text-[16px] font-bold transition-colors data-[state=checked]:border-sindoor data-[state=checked]:bg-peach data-[state=checked]:text-sindoor-dark"
          >
            {a === "other" ? m.donation.other : formatINR(Number(a))}
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>

      <div className="grid gap-2">
        <TextField label={m.donation.name} name="name" autoComplete="name" maxLength={80} />
        <TextField label={m.donation.pan} name="pan" autoComplete="off" maxLength={10} pattern="[A-Z]{5}[0-9]{4}[A-Z]" className="uppercase" />
      </div>

      <label className="my-3 flex cursor-pointer items-start gap-2.5 text-[14px] font-medium text-rd-ink-2">
        <Checkbox.Root
          checked={optIn}
          onCheckedChange={(v) => setOptIn(v === true)}
          name="whatsapp_opt_in"
          className="mt-0.5 flex size-[22px] shrink-0 items-center justify-center rounded-[6px] border-2 border-[#c9b79f] bg-white data-[state=checked]:border-sindoor data-[state=checked]:bg-sindoor"
        >
          <Checkbox.Indicator>
            <Icon icon={Tick02Icon} size={15} strokeWidth={2.6} className="text-white" />
          </Checkbox.Indicator>
        </Checkbox.Root>
        {m.donation.whatsappOptIn}
      </label>

      <div className={cn(fixedPay && "sticky bottom-0 -mx-4 border-t border-rd-line bg-paper px-4 pb-4 pt-3")}>
        <Button type="submit" size="lg" className="w-full" disabled={!enabled || selected === null} aria-describedby={enabled ? undefined : "donation-off"}>
          <Icon icon={SquareLock02Icon} size={18} />
          {selected ? `${formatINR(selected)} ` : ""}
          {m.donation.payWith}
        </Button>
        {!enabled ? (
          <p id="donation-off" className="mt-2 text-center text-[12.5px] font-medium text-rd-muted">
            {m.donation.disabled}
          </p>
        ) : null}
      </div>
    </form>
  );
}
