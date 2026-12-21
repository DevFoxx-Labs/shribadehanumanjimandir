import {
  Airplane01Icon,
  ArrowRight02Icon,
  BedIcon,
  BulbIcon,
  Bus01Icon,
  Calendar03Icon,
  CancelCircleIcon,
  CheckListIcon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Fire03Icon,
  Location01Icon,
  MapsLocation01Icon,
  Route01Icon,
  Train01Icon,
  WheelchairIcon,
  Car03Icon,
  Building01Icon,
} from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Image from "next/image";
import { Icon } from "@/components/icon";
import { contentIcons } from "@/components/ramdoot/content-icons";
import { NavLink } from "@/components/ramdoot/nav-link";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { CtaBand, Invocation, PanelCard, SectionNav, TickList } from "@/components/ramdoot/page-blocks";
import { PageHero } from "@/components/ramdoot/page-hero";
import { SitePage } from "@/components/ramdoot/site-page";
import { buttonVariants } from "@/components/ui/button";
import { JsonLd, pageGraph } from "@/components/seo/json-ld";
import { VisitPlanner } from "@/components/yatra/visit-planner";
import { distanceText, facts, unconfirmedTag, type Distance, type Facility } from "@/content/facts";
import { pictures } from "@/content/temple/images";
import { aartiLabels, templeTimings } from "@/content/temple/timings";
import { yatra as y } from "@/content/temple/yatra";
import { getTimingConfig } from "@/lib/data/public";
import { formatClock, formatRange } from "@/lib/format";
import { getMessages, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { brand } from "@/lib/site";

const PATH = "/yatra";

export function yatraMetadata(locale: Locale): Metadata {
  return pageMeta({ locale, path: PATH, title: y.meta.title[locale], description: y.meta.description[locale] });
}

function DistanceLine({ d, locale }: { d: Distance; locale: Locale }) {
  return (
    <p className="mt-1 text-[14.5px] leading-[1.55]">
      {d.from[locale]}: <span className="font-semibold text-rd-ink">{distanceText(d, locale)}</span>
      {d.travel ? ` (${d.travel[locale]})` : null}
    </p>
  );
}

/**
 * यात्री मार्गदर्शिका (Plan B6, owner's Visitor Guide design 2026-12-20). Anchors: #timings,
 * #location, #reach, #facilities, #guidelines, #best-time, #stay, #nearby, #yojana (Plan I visit
 * planner), #tips. Distances and
 * facilities show "to be confirmed" until the temple office confirms them (content/facts.ts).
 */
export async function YatraPage({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const config = await getTimingConfig();
  const crumbs = [{ name: y.hero.title[locale], path: PATH }];
  const slots = templeTimings.base.darshan;
  const c = brand.contact;
  const dist = Object.fromEntries(facts.distances.map((d) => [d.id, d])) as Record<string, Distance>;
  const facilities = (facts.facilities as readonly Facility[]).filter((f) => f.available !== false);
  const sandhya = templeTimings.base.aarti.find((a) => a.id === "sandhya");

  return (
    <SitePage locale={locale} path={PATH} active="yatra">
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs)} />
      <PageHero locale={locale} m={m} title={y.hero.title[locale]} lead={y.hero.lead[locale]} image={{ src: pictures.darshanWide.src, alt: pictures.darshanWide.alt[locale] }} crumbs={crumbs} />
      <SectionNav
        label={y.nav.label[locale]}
        items={[
          { id: "timings", label: y.nav.timings[locale], icon: Clock01Icon },
          { id: "location", label: y.nav.location[locale], icon: Location01Icon },
          { id: "reach", label: y.nav.reach[locale], icon: Car03Icon },
          { id: "facilities", label: y.nav.facilities[locale], icon: Building01Icon },
          { id: "guidelines", label: y.nav.guidelines[locale], icon: CheckListIcon },
          { id: "nearby", label: y.nav.nearby[locale], icon: MapsLocation01Icon },
          { id: "yojana", label: y.planner.navLabel[locale], icon: Route01Icon },
          { id: "tips", label: y.nav.tips[locale], icon: BulbIcon },
        ]}
      />

      <section aria-labelledby="intro-title" className="mx-auto grid max-w-[1180px] items-center gap-8 px-4 pt-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 xl:px-0">
        <Image src={pictures.gate.src} alt={pictures.gate.alt[locale]} sizes="(min-width: 1024px) 500px, 100vw" className="aspect-16/9 h-auto w-full rounded-[22px] border border-rd-line object-cover shadow-rd-card" />
        <div>
          <OrnateHeading id="intro-title" title={y.intro.title[locale]} align="start" />
          <p className="mt-3 text-[16.5px] leading-[1.75] text-rd-ink-2">{y.intro.body[locale]}</p>
          <ul className="mt-6 grid grid-cols-3 gap-3">
            {y.intro.highlights.map((h) => (
              <li key={h.label.en} className="flex flex-col items-center gap-2 text-center text-[14px] font-semibold leading-snug text-rd-ink">
                <Icon icon={contentIcons[h.icon]} size={30} className="text-saffron" />
                {h.label[locale]}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1180px] gap-5 px-4 pt-10 lg:grid-cols-2 xl:px-0">
        <PanelCard id="timings" icon={Clock01Icon} title={y.timings.title[locale]}>
          <div className="grid gap-4 sm:grid-cols-2 sm:items-center">
            <div className="rounded-2xl bg-peach px-4 py-4 text-center ring-1 ring-gold/40">
              <p className="font-semibold text-sindoor-dark">{y.timings.openDaily[locale]}</p>
              {slots.map((s) => (
                <p key={s.id} className="font-head text-[21px] font-bold text-sindoor-dark">{formatRange(s.start, s.end)}</p>
              ))}
            </div>
            <dl className="grid gap-2">
              {templeTimings.base.aarti.map((a) => (
                <div key={a.id} className="flex items-baseline justify-between gap-3">
                  <dt className="flex items-center gap-2"><Icon icon={Fire03Icon} size={18} className="text-saffron" />{aartiLabels[a.id]?.[locale] ?? a.id}</dt>
                  <dd className="font-head text-[18px] font-bold text-rd-ink">{formatClock(a.time)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </PanelCard>

        <PanelCard id="location" icon={Location01Icon} title={y.location.title[locale]}>
          <p className="font-semibold text-rd-ink">{brand.name[locale]}</p>
          <p>{facts.area[locale]}</p>
          <address className="not-italic">{c.address[locale]}</address>
          {c.mapsUrl ? (
            <a href={c.mapsUrl} target="_blank" rel="noopener noreferrer" className={`${buttonVariants({ variant: "outline", size: "md" })} mt-4`}>
              <Icon icon={MapsLocation01Icon} size={18} />
              {y.location.viewMap[locale]}
            </a>
          ) : null}
        </PanelCard>

        <PanelCard id="reach" icon={Car03Icon} title={y.reach.title[locale]}>
          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <h3 className="flex items-center gap-2 font-head text-[17px] font-bold text-maroon"><Icon icon={Airplane01Icon} size={20} className="text-saffron" />{y.reach.air[locale]}</h3>
              {dist.airport ? <DistanceLine d={dist.airport} locale={locale} /> : null}
            </div>
            <div>
              <h3 className="flex items-center gap-2 font-head text-[17px] font-bold text-maroon"><Icon icon={Train01Icon} size={20} className="text-saffron" />{y.reach.rail[locale]}</h3>
              {["prayagraj-junction", "prayagraj-sangam-station"].map((id) => (dist[id] ? <DistanceLine key={id} d={dist[id]} locale={locale} /> : null))}
            </div>
            <div>
              <h3 className="flex items-center gap-2 font-head text-[17px] font-bold text-maroon"><Icon icon={Bus01Icon} size={20} className="text-saffron" />{y.reach.road[locale]}</h3>
              {dist["civil-lines-bus"] ? <DistanceLine d={dist["civil-lines-bus"]} locale={locale} /> : null}
              <p className="mt-1 text-[14px] leading-[1.55]">{y.reach.roadNote[locale]}</p>
            </div>
          </div>
        </PanelCard>

        <PanelCard id="facilities" icon={WheelchairIcon} title={y.facilities.title[locale]}>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {facilities.map((f) => (
              <li key={f.id} className="flex flex-col items-center rounded-2xl border border-rd-line bg-cream px-2 py-3 text-center">
                <span className="text-[14.5px] font-semibold leading-snug text-rd-ink">{f.label[locale]}</span>
                {f.detail ? <span className="text-[13px]">{f.detail[locale]}</span> : null}
                {f.available === null ? <span className="mt-1 rounded-full bg-cream-2 px-2 py-0.5 text-[12px] text-rd-muted">{unconfirmedTag[locale]}</span> : null}
              </li>
            ))}
          </ul>
        </PanelCard>
      </div>

      <div className="mx-auto grid max-w-[1180px] gap-5 px-4 pt-5 lg:grid-cols-[1.4fr_1fr] xl:px-0">
        <PanelCard id="guidelines" icon={CheckListIcon} title={y.guidelines.title[locale]}>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <h3 className="mb-3 flex items-center gap-2 rounded-xl bg-[#e9f4ec] px-3 py-2 font-head text-[17px] font-bold text-tulsi"><Icon icon={CheckmarkCircle02Icon} size={20} />{y.guidelines.dos[locale]}</h3>
              <TickList items={y.guidelines.doList.map((x) => x[locale])} />
            </div>
            <div>
              <h3 className="mb-3 flex items-center gap-2 rounded-xl bg-peach px-3 py-2 font-head text-[17px] font-bold text-sindoor-dark"><Icon icon={CancelCircleIcon} size={20} />{y.guidelines.donts[locale]}</h3>
              <TickList tone="cross" items={y.guidelines.dontList.map((x) => x[locale])} />
            </div>
          </div>
          <p className="mt-4 text-[13.5px] text-rd-muted">{y.guidelines.note[locale]}</p>
        </PanelCard>

        <PanelCard id="best-time" icon={Calendar03Icon} title={y.bestTime.title[locale]}>
          <ul className="grid gap-3">
            {[
              { ...y.bestTime.morning, when: slots.length ? formatClock(slots[0].start) : null },
              { ...y.bestTime.evening, when: sandhya ? formatClock(sandhya.time) : null },
              { ...y.bestTime.mela, when: null },
            ].map((b) => (
              <li key={b.title.en} className="flex gap-2.5">
                <span aria-hidden className="mt-1 text-saffron">✦</span>
                <span>
                  <span className="font-semibold text-rd-ink">{b.title[locale]}{b.when ? ` (${b.when})` : ""}: </span>
                  {b.body[locale]}
                </span>
              </li>
            ))}
          </ul>
        </PanelCard>
      </div>

      <div className="mx-auto max-w-[1180px] px-4 pt-5 xl:px-0">
        <PanelCard id="stay" icon={BedIcon} title={y.stay.title[locale]}>
          <p>{y.stay.body[locale]}</p>
        </PanelCard>
      </div>

      <div className="mx-auto grid max-w-[1180px] gap-5 px-4 pt-12 lg:grid-cols-[1.4fr_1fr] xl:px-0">
        <section id="nearby" aria-labelledby="nearby-title" className="scroll-mt-24">
          <OrnateHeading id="nearby-title" title={y.nearby.title[locale]} align="start" />
          <ul className="mt-5 grid gap-4 sm:grid-cols-3">
            {pictures.places.map((p) => (
              <li key={p.id} className="rd-card overflow-hidden">
                <Image src={p.src} alt={p.alt[locale]} sizes="(min-width: 640px) 240px, 100vw" className="aspect-16/9 h-auto w-full object-cover" />
                <div className="p-3.5">
                  <h3 className="font-head text-[17px] font-bold text-maroon">{p.title[locale]}</h3>
                  <p className="mt-0.5 text-[14px] leading-[1.5] text-rd-ink-2">{p.body[locale]}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section id="tips" aria-labelledby="tips-title" className="scroll-mt-24">
          <OrnateHeading id="tips-title" title={y.tips.title[locale]} align="start" />
          <div className="rd-card mt-5 p-5 text-[15.5px] leading-[1.6] text-rd-ink-2">
            <TickList items={y.tips.items.map((x) => x[locale])} />
          </div>
        </section>
      </div>

      <section id="yojana" aria-labelledby="yojana-title" className="mx-auto max-w-[1180px] scroll-mt-24 px-4 pt-12 xl:px-0">
        <OrnateHeading id="yojana-title" title={y.planner.title[locale]} lead={y.planner.lead[locale]} />
        <div className="mt-6">
          <VisitPlanner locale={locale} config={config} places={pictures.places.map((p) => ({ id: p.id, title: p.title }))} />
        </div>
      </section>

      <CtaBand icon={Clock01Icon} title={y.cta.title[locale]} lead={y.cta.lead[locale]}>
        <NavLink route="darshan" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "gold", size: "lg" })}>
          {y.cta.button[locale]}
          <Icon icon={ArrowRight02Icon} size={18} />
        </NavLink>
      </CtaBand>
      <Invocation text={m.jaiShriHanuman} />
    </SitePage>
  );
}
