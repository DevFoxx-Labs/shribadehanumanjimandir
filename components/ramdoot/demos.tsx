"use client";

import { Checkbox } from "radix-ui";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { useState, useSyncExternalStore, type CSSProperties } from "react";
import { BookingSummary } from "@/components/ramdoot/booking-summary";
import { istDayKey, SevaDayPicker, WeekdayDatePicker, type DayKey } from "@/components/ramdoot/date-picker";
import { TextAreaField, TextField } from "@/components/ramdoot/form-field";
import { PackageSelector } from "@/components/ramdoot/package-selector";
import { ReaderToolbar, type TextSize } from "@/components/ramdoot/reader-toolbar";
import { VerseCard, type ReaderMode } from "@/components/ramdoot/verse-card";
import { Icon } from "@/components/icon";
import { demoAddOns, demoPackages, demoVerses } from "@/content/ramdoot/demo";
import { formatINR, formatLongDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { useNow } from "@/lib/use-now";
import type { Messages } from "@/messages/hi";

/* Gallery-only wiring of the stateful components. Pages in M4/M7 compose them the same way. */

function StepCard({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="rd-card p-5 sm:p-[22px]">
      <h3 className="mb-3.5 flex items-center gap-2.5 font-head text-[19px] font-bold text-maroon sm:text-[21px]">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sindoor font-body text-[14px] font-bold text-white">{n}</span>
        {title}
      </h3>
      {children}
    </div>
  );
}

export function BookingDemo({
  locale,
  m,
  steps,
  trust,
  enabled,
}: {
  locale: Locale;
  m: Messages;
  steps: { package: string; date: string; sankalp: string; addons: string; name: string; gotra: string; family: string; whatsapp: string; wish: string; gotraPh: string; familyPh: string; wishPh: string; dateRow: string; devotee: string; prasadRow: string };
  trust: { name: string; regNo: string; has80G: boolean };
  enabled: boolean;
}) {
  const now = useNow();
  const [pkg, setPkg] = useState("special");
  const [day, setDay] = useState<DayKey | null>(null);
  const [addons, setAddons] = useState<Record<string, boolean>>({ prasad: true });
  const [name, setName] = useState("");

  const startDay = now ? istDayKey(now) : null;
  const chosen = demoPackages.find((p) => p.id === pkg)!;
  const addonTotal = demoAddOns.filter((a) => addons[a.id]).reduce((s, a) => s + a.price, 0);
  const rows = [
    { label: chosen.title[locale], value: formatINR(chosen.price) },
    ...demoAddOns.filter((a) => addons[a.id]).map((a) => ({ label: a.label[locale].split(" (")[0], value: formatINR(a.price) })),
    { label: steps.dateRow, value: day ? formatLongDate(new Date(`${day}T12:00:00+05:30`), locale).replace(/ \d{4}$/, "") : "—" },
    { label: steps.devotee, value: name.trim() || "—" },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-7">
      <div className="grid gap-4">
        <StepCard n={1} title={steps.package}>
          <PackageSelector
            label={steps.package}
            value={pkg}
            onValueChange={setPkg}
            options={demoPackages.map((p) => ({ id: p.id, title: p.title[locale], body: p.body[locale], price: formatINR(p.price), popular: "popular" in p && p.popular ? m.seva.popular : undefined }))}
          />
        </StepCard>
        <StepCard n={2} title={steps.date}>
          {startDay ? (
            <WeekdayDatePicker label={steps.date} startDay={startDay} allowedWeekdays={[2, 6]} value={day} onValueChange={setDay} locale={locale} labels={{ special: m.date.special, today: m.date.today }} />
          ) : (
            <div aria-hidden className="grid h-[168px] grid-cols-4 gap-2 sm:h-[76px] sm:grid-cols-7">
              {Array.from({ length: 7 }, (_, i) => <div key={i} className="rounded-[12px] border border-rd-line bg-white" />)}
            </div>
          )}
          <p className="mt-2.5 text-[13.5px] text-rd-muted">{m.date.note}</p>
        </StepCard>
        <StepCard n={3} title={steps.sankalp}>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <TextField label={steps.name} required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
            <TextField label={steps.gotra} placeholder={steps.gotraPh} maxLength={60} />
            <TextField label={steps.family} placeholder={steps.familyPh} maxLength={200} />
            <TextField label={steps.whatsapp} required type="tel" inputMode="tel" autoComplete="tel" placeholder="+91" maxLength={16} />
            <TextAreaField className="sm:col-span-2" label={steps.wish} placeholder={steps.wishPh} maxLength={500} />
          </div>
        </StepCard>
        <StepCard n={4} title={steps.addons}>
          <ul className="grid gap-2">
            {demoAddOns.map((a) => (
              <li key={a.id}>
                <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-[12px] border border-rd-line bg-white px-3.5 py-3 text-[15px] font-medium">
                  <Checkbox.Root
                    checked={!!addons[a.id]}
                    onCheckedChange={(v) => setAddons((s) => ({ ...s, [a.id]: v === true }))}
                    className="flex size-[22px] shrink-0 items-center justify-center rounded-[6px] border-2 border-[#c9b79f] bg-white data-[state=checked]:border-sindoor data-[state=checked]:bg-sindoor"
                  >
                    <Checkbox.Indicator>
                      <Icon icon={Tick02Icon} size={15} strokeWidth={2.6} className="text-white" />
                    </Checkbox.Indicator>
                  </Checkbox.Root>
                  {a.label[locale]}
                  <b className="ml-auto font-bold">+ {formatINR(a.price)}</b>
                </label>
              </li>
            ))}
          </ul>
        </StepCard>
      </div>
      <div>
        <BookingSummary rows={rows} total={formatINR(chosen.price + addonTotal)} m={m} trust={trust} enabled={enabled} />
      </div>
    </div>
  );
}

const sizeScale: Record<TextSize, number> = { md: 1, lg: 1.125, xl: 1.25 };
const noopSubscribe = () => () => {};

export function ReaderDemo({ locale, m }: { locale: Locale; m: Messages }) {
  const [mode, setMode] = useState<ReaderMode>("meaning");
  const [size, setSize] = useState<TextSize>("md");
  const [night, setNight] = useState(false);
  // false on the server and during hydration, then the real value — no hydration mismatch.
  const canShare = useSyncExternalStore(noopSubscribe, () => "share" in navigator, () => false);
  return (
    <div className={night ? "rounded-[18px] bg-brown p-3 sm:p-4" : undefined}>
      <ReaderToolbar
        mode={mode}
        onModeChange={setMode}
        size={size}
        onSizeChange={setSize}
        night={night}
        onNightChange={setNight}
        onShare={canShare ? () => navigator.share({ title: document.title, url: location.href }).catch(() => {}) : undefined}
        m={m}
        sticky={false}
      />
      <div className="mt-4 grid gap-3.5 pl-3.5" style={{ zoom: sizeScale[size] } as CSSProperties}>
        {demoVerses.map((v, i) => (
          <VerseCard
            key={v.n}
            n={v.n}
            kind={v.kind[locale]}
            lines={v.text}
            meaning={mode === "english" ? v.meaning.en : v.meaning[locale]}
            meaningLabel={mode === "english" ? "Meaning:" : m.reader.meaning}
            active={i === 2}
            activeLabel={m.reader.playingNow}
            mode={mode}
            night={night}
          />
        ))}
      </div>
    </div>
  );
}

/** SevaDayPicker states (Plan E2): open days, few places left, a full day ("भर गया"). */
export function SevaDayPickerDemo({ locale }: { locale: Locale }) {
  const now = useNow();
  const [day, setDay] = useState<DayKey | null>(null);
  if (!now) return <div aria-hidden className="h-[84px] rounded-[12px] border border-rd-line bg-white" />;
  const start = new Date(now.getTime());
  const days = [2, 4, 9, 11, 16, 18].map((n, i) => ({ date: istDayKey(new Date(start.getTime() + n * 86_400_000)), left: [12, 3, 0, 20, 1, 8][i] }));
  return (
    <SevaDayPicker
      label={locale === "hi" ? "तिथि चुनें" : "Choose a date"}
      days={days}
      value={day}
      onValueChange={setDay}
      locale={locale}
      labels={{ full: locale === "hi" ? "भर गया" : "Full", left: (n) => (locale === "hi" ? `${n} स्थान` : `${n} left`) }}
    />
  );
}
