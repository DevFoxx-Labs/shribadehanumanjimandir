import { Call02Icon, Clock01Icon, Location01Icon, Mail01Icon, MapsIcon, Shield01Icon, UserIcon, WhatsappIcon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Icon } from "@/components/icon";
import { Invocation, PanelCard, TickList } from "@/components/ramdoot/page-blocks";
import { PageHero } from "@/components/ramdoot/page-hero";
import { SitePage } from "@/components/ramdoot/site-page";
import { buttonVariants } from "@/components/ui/button";
import { JsonLd, pageGraph } from "@/components/seo/json-ld";
import { factText, facts } from "@/content/facts";
import { pictures } from "@/content/temple/images";
import { samparkPage as p } from "@/content/temple/sampark";
import { getMessages, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { brand } from "@/lib/site";

const PATH = "/sampark";

export function samparkMetadata(locale: Locale): Metadata {
  return pageMeta({ locale, path: PATH, title: p.meta.title[locale], description: p.meta.description[locale] });
}

function Row({ icon, label, children }: { icon: IconSvgElement; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 border-b border-rd-line py-3.5 last:border-b-0">
      <span aria-hidden className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-cream-2 text-sindoor-dark">
        <Icon icon={icon} size={18} />
      </span>
      <div className="min-w-0">
        <dt className="text-[13.5px] font-semibold text-rd-muted">{label}</dt>
        <dd className="mt-0.5 text-[16px] leading-[1.6] break-words text-rd-ink">{children}</dd>
      </div>
    </div>
  );
}

/** A placeholder renders muted and is never a link (nothing invented, nothing dialled). */
function Value({ text, placeholder }: { text: string; placeholder: boolean }) {
  return placeholder ? <span className="text-rd-muted italic">{text}</span> : <>{text}</>;
}

const action = "inline-flex items-center gap-1.5 font-semibold text-sindoor-dark underline-offset-4 hover:underline";

/**
 * संपर्क (Plan B6, PRD PAR-80): the temple office and the Grievance Officer, all values from
 * lib/site.ts env facts. A call / mail / WhatsApp / map action appears only when that value is
 * set. No form: this page collects nothing.
 */
export function SamparkPage({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const c = facts.contact;
  const g = brand.grievance;
  const crumbs = [{ name: p.hero.title[locale], path: PATH }];
  const tel = c.phone.isPlaceholder ? null : `tel:${c.phone.en.replace(/[^\d+]/g, "")}`;
  return (
    <SitePage locale={locale} path={PATH} active="contact">
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs, { "@type": "ContactPage", name: p.meta.title[locale] })} />
      <PageHero locale={locale} m={m} title={p.hero.title[locale]} lead={p.hero.lead[locale]} image={{ src: pictures.gate.src, alt: pictures.gate.alt[locale] }} crumbs={crumbs} />
      <div className="mx-auto grid max-w-[1180px] items-start gap-5 px-4 pt-10 lg:grid-cols-2 xl:px-0">
        <PanelCard id="karyalay" icon={Location01Icon} title={p.office[locale]}>
          <dl>
            <Row icon={Location01Icon} label={p.address[locale]}>
              <Value text={c.address[locale]} placeholder={c.address.isPlaceholder} />
              <span className="block text-[14.5px] text-rd-ink-2">{facts.area[locale]}</span>
              {c.mapsUrl ? (
                <a href={c.mapsUrl} target="_blank" rel="noopener noreferrer" className={`${action} mt-1`}>
                  <Icon icon={MapsIcon} size={16} />
                  {p.map[locale]}
                  <span className="sr-only"> {p.newTab[locale]}</span>
                </a>
              ) : null}
            </Row>
            <Row icon={Call02Icon} label={p.phone[locale]}>
              {tel ? (
                <a href={tel} className={action}>
                  {c.phone[locale]}
                </a>
              ) : (
                <Value text={c.phone[locale]} placeholder />
              )}
            </Row>
            <Row icon={Mail01Icon} label={p.email[locale]}>
              {c.email.isPlaceholder ? (
                <Value text={c.email[locale]} placeholder />
              ) : (
                <a href={`mailto:${c.email.en}`} className={action}>
                  {c.email[locale]}
                </a>
              )}
            </Row>
            <Row icon={Clock01Icon} label={p.officeHours[locale]}>
              <Value text={factText(facts.officeHours, locale, p.officeHours)} placeholder={facts.officeHours === null} />
            </Row>
            {c.whatsappChannel ? (
              <Row icon={WhatsappIcon} label={p.whatsapp[locale]}>
                <a href={c.whatsappChannel} target="_blank" rel="noopener noreferrer" className={action}>
                  {p.whatsappAction[locale]}
                  <span className="sr-only"> {p.newTab[locale]}</span>
                </a>
              </Row>
            ) : null}
          </dl>
          {tel ? (
            <a href={tel} className={`${buttonVariants({ variant: "primary", size: "lg" })} mt-4`}>
              <Icon icon={Call02Icon} size={18} />
              {p.call[locale]}
            </a>
          ) : null}
        </PanelCard>
        <PanelCard id="shikayat" icon={UserIcon} title={p.grievance.title[locale]}>
          <p className="text-[15.5px] leading-[1.65] text-rd-ink-2">{p.grievance.lead[locale]}</p>
          <dl className="mt-2">
            <Row icon={UserIcon} label={p.grievance.name[locale]}>
              <Value text={g.name[locale]} placeholder={g.name.isPlaceholder} />
            </Row>
            <Row icon={Mail01Icon} label={p.email[locale]}>
              {g.email.isPlaceholder ? (
                <Value text={g.email[locale]} placeholder />
              ) : (
                <a href={`mailto:${g.email.en}`} className={action}>
                  {g.email[locale]}
                </a>
              )}
            </Row>
          </dl>
          <p className="mt-3 text-[15px] leading-[1.6] text-rd-ink">{p.grievance.times(g.ackHours, g.resolveDays)[locale]}</p>
          <p className="mt-2 text-[14.5px] leading-[1.6] text-rd-ink-2">{p.grievance.board[locale]}</p>
        </PanelCard>
      </div>
      <div className="mx-auto max-w-[1180px] px-4 pt-5 xl:px-0">
        <PanelCard id="savdhan" icon={Shield01Icon} title={p.safety.title[locale]}>
          <TickList items={p.safety.points.map((x) => x[locale])} />
          <p className="mt-3 text-[14px] text-rd-muted">{p.noForm[locale]}</p>
        </PanelCard>
      </div>
      <Invocation text={m.jaiShriHanuman} />
    </SitePage>
  );
}
