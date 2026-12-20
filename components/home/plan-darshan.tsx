import { Clock01Icon, Fire03Icon, Location01Icon, MapsLocation01Icon, Sun03Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import type { ReactNode } from "react";
import { Icon } from "@/components/icon";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { CrowdBadge } from "@/components/ramdoot/live-info";
import { getTimingConfig } from "@/lib/data/public";
import { TempleNow } from "@/components/ramdoot/temple-now";
import { facts } from "@/content/facts";
import { planDarshan } from "@/content/temple/home";
import { aartiLabels, templeTimings } from "@/content/temple/timings";
import { formatClock, formatRange } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { brand } from "@/lib/site";

function Card({ id, icon, title, children }: { id?: string; icon: IconSvgElement; title: string; children: ReactNode }) {
  return (
    <article id={id} className="rd-card flex scroll-mt-24 flex-col p-5">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-linear-to-b from-marigold to-saffron text-brown">
          <Icon icon={icon} size={21} />
        </span>
        <h3 className="font-head text-[18.5px] font-bold text-maroon">{title}</h3>
      </div>
      <div className="mt-4 flex flex-1 flex-col text-[15.5px] leading-[1.6] text-rd-ink-2">{children}</div>
    </article>
  );
}

/**
 * "दर्शन की योजना बनाएँ": timings, aarti, best time and location. Every time comes from
 * content/temple/timings.ts through the formatters; the address from env (placeholder until set).
 */
export async function PlanDarshan({ locale }: { locale: Locale }) {
  const p = planDarshan;
  const config = await getTimingConfig();
  const slots = templeTimings.base.darshan;
  const c = brand.contact;
  return (
    <section id="plan-darshan" aria-labelledby="plan-title" className="mx-auto max-w-[1180px] scroll-mt-20 px-4 pt-16 sm:pt-20 xl:px-0">
      <OrnateHeading id="plan-title" title={p.title[locale]} />
      <div className="mx-auto mt-6 max-w-[760px]">
        <TempleNow locale={locale} labels={p.status} config={config} />
        <div className="mt-3 text-center">
          <CrowdBadge locale={locale} />
        </div>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card icon={Clock01Icon} title={p.timingsTitle[locale]}>
          <p className="font-semibold text-rd-ink">{p.openDaily[locale]}</p>
          {slots.map((s) => (
            <p key={s.id} className="mt-1 font-head text-[20px] font-bold text-sindoor-dark">{formatRange(s.start, s.end)}</p>
          ))}
          <p className="mt-auto pt-3 text-[13.5px] text-rd-muted">{p.festivalNote[locale]}</p>
        </Card>
        <Card id="aarti-schedule" icon={Fire03Icon} title={p.aartiTitle[locale]}>
          <dl className="grid gap-2">
            {templeTimings.base.aarti.map((a) => (
              <div key={a.id} className="flex items-baseline justify-between gap-3 border-b border-dashed border-rd-line pb-2 last:border-0">
                <dt>{aartiLabels[a.id]?.[locale] ?? a.id}</dt>
                <dd className="font-head text-[18px] font-bold text-sindoor-dark">{formatClock(a.time)}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card icon={Sun03Icon} title={p.bestTimeTitle[locale]}>
          <ul className="grid gap-2">
            {p.bestTime.map((b) => (
              <li key={b.en} className="flex gap-2">
                <span aria-hidden className="text-gold">✦</span>
                {b[locale]}
              </li>
            ))}
          </ul>
        </Card>
        <Card id="location" icon={Location01Icon} title={p.locationTitle[locale]}>
          <p className="font-semibold text-rd-ink">{facts.area[locale]}</p>
          <address className="mt-1 not-italic">{c.address[locale]}</address>
          {/* The map link appears only once the official Maps URL is configured (no dead control). */}
          {c.mapsUrl ? (
            <a
              href={c.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-auto inline-flex min-h-11 items-center gap-2 pt-3 font-semibold text-sindoor-dark hover:underline"
            >
              <Icon icon={MapsLocation01Icon} size={18} />
              {p.viewMap[locale]}
            </a>
          ) : null}
        </Card>
      </div>
    </section>
  );
}
