import { ArrowRight02Icon, BookOpen01Icon, Calendar03Icon, CheckmarkCircle02Icon, Clock01Icon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { NavLink } from "@/components/ramdoot/nav-link";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { CtaBand, Invocation, PanelCard, TickList } from "@/components/ramdoot/page-blocks";
import { PageHero } from "@/components/ramdoot/page-hero";
import { SitePage } from "@/components/ramdoot/site-page";
import { buttonVariants } from "@/components/ui/button";
import { JsonLd, pageGraph } from "@/components/seo/json-ld";
import { articleAuthor, articles, lekhPage as p, readMinutes, type Article } from "@/content/lekh";
import { pictures } from "@/content/temple/images";
import { formatLongDate } from "@/lib/format";
import { getMessages, localePath, type Locale } from "@/lib/i18n";
import { absUrl, pageMeta } from "@/lib/seo";
import { brand } from "@/lib/site";

const PATH = "/lekh";

export function lekhIndexMetadata(locale: Locale): Metadata {
  return pageMeta({ locale, path: PATH, title: p.meta.title[locale], description: p.meta.description[locale] });
}

export function lekhMetadata(locale: Locale, a: Article): Metadata {
  return pageMeta({ locale, path: `${PATH}/${a.slug}`, title: a.title[locale], description: a.summary[locale] });
}

const day = (iso: string, locale: Locale) => formatLongDate(new Date(`${iso}T12:00:00+05:30`), locale, false);

function Meta({ a, locale, onDark = false }: { a: Article; locale: Locale; onDark?: boolean }) {
  return (
    <span className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px] ${onDark ? "justify-center text-on-dark" : "text-rd-muted"}`}>
      <span className="inline-flex items-center gap-1.5">
        <Icon icon={Calendar03Icon} size={15} />
        <time dateTime={a.published}>{day(a.published, locale)}</time>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Icon icon={Clock01Icon} size={15} />
        {readMinutes(a, locale)} {p.minRead[locale]}
      </span>
    </span>
  );
}

function ArticleCard({ a, locale }: { a: Article; locale: Locale }) {
  return (
    <Link href={localePath(locale, `${PATH}/${a.slug}`)} className="rd-card group flex h-full flex-col overflow-hidden transition-colors hover:border-gold">
      <Image src={a.picture.src} alt={a.picture.alt[locale]} sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className="aspect-16/9 h-auto w-full object-cover" />
      <span className="flex flex-1 flex-col p-5">
        <span className="text-[13px] font-semibold tracking-wide text-sindoor-dark uppercase">{a.category[locale]}</span>
        <span className="mt-1.5 font-head text-[20px] leading-snug font-bold text-maroon">{a.title[locale]}</span>
        <span className="mt-1.5 flex-1 text-[15px] leading-[1.6] text-rd-ink-2">{a.summary[locale]}</span>
        <span className="mt-3">
          <Meta a={a} locale={locale} />
        </span>
        <span className="mt-3 inline-flex items-center gap-1.5 font-semibold text-sindoor-dark group-hover:underline">
          {p.read[locale]}
          <Icon icon={ArrowRight02Icon} size={17} />
        </span>
      </span>
    </Link>
  );
}

/** लेख (Plan B6, PRD MEDIA-02): article cards. */
export function LekhIndexPage({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const crumbs = [{ name: p.hero.title[locale], path: PATH }];
  return (
    <SitePage locale={locale} path={PATH} active="articles">
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs)} />
      <PageHero locale={locale} m={m} title={p.hero.title[locale]} lead={p.hero.lead[locale]} image={{ src: pictures.aartiLamps.src, alt: pictures.aartiLamps.alt[locale] }} crumbs={crumbs} />
      <section aria-label={p.hero.title[locale]} className="mx-auto max-w-[1180px] px-4 pt-10 xl:px-0">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <li key={a.slug}>
              <ArticleCard a={a} locale={locale} />
            </li>
          ))}
        </ul>
      </section>
      <Invocation text={m.jaiShriHanuman} />
    </SitePage>
  );
}

/** One article (PRD PAR-60/61): key points, sections, author note, Article JSON-LD. */
export function LekhPage({ locale, article: a }: { locale: Locale; article: Article }) {
  const m = getMessages(locale);
  const path = `${PATH}/${a.slug}`;
  const crumbs = [
    { name: p.hero.title[locale], path: PATH },
    { name: a.title[locale], path },
  ];
  const schema = {
    "@type": "Article",
    headline: a.title[locale],
    description: a.summary[locale],
    inLanguage: locale === "hi" ? "hi-IN" : "en-IN",
    datePublished: a.published,
    dateModified: a.updated ?? a.published,
    image: absUrl(a.picture.src.src),
    mainEntityOfPage: absUrl(localePath(locale, path)),
    author: { "@type": "Organization", name: `${brand.name[locale]} · ${articleAuthor[locale]}` },
    publisher: { "@type": "Organization", name: brand.name[locale], url: absUrl("/") },
  };
  const others = articles.filter((o) => o.slug !== a.slug);
  return (
    <SitePage locale={locale} path={path} active="articles">
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs, schema)} />
      <PageHero locale={locale} m={m} eyebrow={a.category[locale]} title={a.title[locale]} lead={a.summary[locale]} image={{ src: a.picture.src, alt: a.picture.alt[locale] }} crumbs={crumbs}>
        <Meta a={a} locale={locale} onDark />
      </PageHero>
      <div className="mx-auto grid max-w-[1180px] gap-8 px-4 pt-10 lg:grid-cols-[minmax(0,1fr)_340px] xl:px-0">
        <article className="min-w-0">
          {a.sections.map((s) => (
            <section key={s.heading.en} className="mb-8">
              <h2 className="font-head text-[24px] font-bold text-maroon">{s.heading[locale]}</h2>
              {s.paras.map((para) => (
                <p key={para.en.slice(0, 32)} className="mt-3 text-[17px] leading-[1.8] text-rd-ink">
                  {para[locale]}
                </p>
              ))}
            </section>
          ))}
          <p className="border-t border-rd-line pt-4 text-[14px] text-rd-muted">
            {p.by[locale]}: {articleAuthor[locale]}. {p.authorNote[locale]}
          </p>
        </article>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <PanelCard icon={CheckmarkCircle02Icon} title={p.keyPoints[locale]}>
            <TickList items={a.keyPoints.map((x) => x[locale])} />
          </PanelCard>
        </aside>
      </div>
      {others.length ? (
        <section aria-labelledby="more-title" className="mx-auto max-w-[1180px] px-4 pt-12 xl:px-0">
          <OrnateHeading id="more-title" title={p.more[locale]} />
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((o) => (
              <li key={o.slug}>
                <ArticleCard a={o} locale={locale} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <CtaBand icon={BookOpen01Icon} title={a.cta.title[locale]} lead={a.summary[locale]}>
        <NavLink route={a.cta.route} hash={a.cta.hash} locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "gold", size: "lg" })}>
          {a.cta.title[locale]}
          <Icon icon={ArrowRight02Icon} size={18} />
        </NavLink>
      </CtaBand>
      <Invocation text={m.jaiShriHanuman} />
    </SitePage>
  );
}
