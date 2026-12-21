import { ArrowRight02Icon, File01Icon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { SitePage } from "@/components/ramdoot/site-page";
import { JsonLd, pageGraph } from "@/components/seo/json-ld";
import { fillLegal, legalDocs, legalPage as p, type LegalDoc } from "@/content/legal";
import { formatLongDate } from "@/lib/format";
import { getMessages, localePath, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { brand } from "@/lib/site";

const PATH = "/legal";

export function legalIndexMetadata(locale: Locale): Metadata {
  return pageMeta({ locale, path: PATH, title: p.title[locale], description: p.lead[locale] });
}

export function legalMetadata(locale: Locale, d: LegalDoc): Metadata {
  return pageMeta({ locale, path: `${PATH}/${d.slug}`, title: d.title[locale], description: d.summary[locale] });
}

function Crumbs({ locale, items }: { locale: Locale; items: { name: string; path?: string }[] }) {
  const m = getMessages(locale);
  return (
    <nav aria-label={m.breadcrumb} className="text-[14px] text-rd-ink-2">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <Link href={localePath(locale, "/")} className="font-semibold text-maroon hover:underline">{m.nav.home}</Link>
        </li>
        {items.map((c) => (
          <li key={c.name} className="flex items-center gap-1.5">
            <span aria-hidden>›</span>
            {c.path ? <Link href={localePath(locale, c.path)} className="font-semibold text-maroon hover:underline">{c.name}</Link> : <span aria-current="page">{c.name}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function DraftNote({ locale }: { locale: Locale }) {
  if (brand.legal.reviewed) return null;
  return <p className="mt-4 inline-flex rounded-full border border-dashed border-gold/70 bg-paper px-4 py-2 text-[14px] text-rd-ink-2">{p.draft[locale]}</p>;
}

/** नीतियाँ (Plan B7): the list of legal notices. */
export function LegalIndexPage({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const crumbs = [{ name: p.title[locale], path: PATH }];
  return (
    <SitePage locale={locale} path={PATH}>
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs)} />
      <div className="mx-auto max-w-[880px] px-4 pt-8 xl:px-0">
        <Crumbs locale={locale} items={[{ name: p.title[locale] }]} />
        <h1 className="mt-4 font-head text-[32px] font-bold text-maroon sm:text-[40px]">{p.title[locale]}</h1>
        <p className="mt-2 text-[17px] leading-[1.6] text-rd-ink-2">{p.lead[locale]}</p>
        <DraftNote locale={locale} />
        <ul className="mt-8 grid gap-4 pb-14">
          {legalDocs.map((d) => (
            <li key={d.slug}>
              <Link href={localePath(locale, `${PATH}/${d.slug}`)} className="rd-card group flex items-start gap-4 p-5 transition-colors hover:border-gold">
                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-cream-2 text-sindoor-dark">
                  <Icon icon={File01Icon} size={20} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-head text-[20px] font-bold text-maroon">{d.title[locale]}</span>
                  <span className="mt-1 block text-[15px] leading-[1.6] text-rd-ink-2">{d.summary[locale]}</span>
                  <span className="mt-1.5 block text-[13px] text-rd-muted">
                    {p.version[locale]} {d.version} · {p.updated[locale]} {formatLongDate(new Date(`${d.updated}T12:00:00+05:30`), locale, false)}
                  </span>
                </span>
                <Icon icon={ArrowRight02Icon} size={18} className="mt-1 text-sindoor-dark" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </SitePage>
  );
}

/** One notice (Plan B7): version + date at the top, facts filled from config, links to the others. */
export function LegalPage({ locale, doc: d }: { locale: Locale; doc: LegalDoc }) {
  const m = getMessages(locale);
  const path = `${PATH}/${d.slug}`;
  const crumbs = [
    { name: p.title[locale], path: PATH },
    { name: d.title[locale], path },
  ];
  const f = (t: string) => fillLegal(t, locale);
  return (
    <SitePage locale={locale} path={path}>
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs)} />
      <div className="mx-auto max-w-[880px] px-4 pt-8 pb-14 xl:px-0">
        <Crumbs locale={locale} items={[{ name: p.title[locale], path: PATH }, { name: d.title[locale] }]} />
        <h1 className="mt-4 font-head text-[32px] font-bold text-maroon sm:text-[40px]">{d.title[locale]}</h1>
        <p className="mt-2 text-[14px] text-rd-muted">
          {p.version[locale]} {d.version} · {p.updated[locale]} <time dateTime={d.updated}>{formatLongDate(new Date(`${d.updated}T12:00:00+05:30`), locale, false)}</time>
        </p>
        <p className="mt-3 text-[17px] leading-[1.65] text-rd-ink">{d.summary[locale]}</p>
        <DraftNote locale={locale} />
        {d.sections.filter((s) => !(s.untilPayments && brand.features.checkout)).map((s, i) => (
          <section key={s.heading.en} className="mt-8">
            <h2 className="font-head text-[22px] font-bold text-maroon">
              {i + 1}. {s.heading[locale]}
            </h2>
            {s.paras?.map((x) => (
              <p key={x.en.slice(0, 40)} className="mt-3 text-[16.5px] leading-[1.75] text-rd-ink">{f(x[locale])}</p>
            ))}
            {s.list ? (
              <ul className="mt-3 list-disc space-y-2 pl-6 text-[16.5px] leading-[1.7] text-rd-ink marker:text-sindoor">
                {s.list.map((x) => (
                  <li key={x.en.slice(0, 40)}>{f(x[locale])}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
        <nav aria-labelledby="other-policies" className="mt-12 border-t border-rd-line pt-6">
          <h2 id="other-policies" className="font-head text-[19px] font-bold text-maroon">{p.others[locale]}</h2>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            {legalDocs.filter((o) => o.slug !== d.slug).map((o) => (
              <li key={o.slug}>
                <Link href={localePath(locale, `${PATH}/${o.slug}`)} className="font-semibold text-sindoor-dark underline-offset-4 hover:underline">{o.title[locale]}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </SitePage>
  );
}
