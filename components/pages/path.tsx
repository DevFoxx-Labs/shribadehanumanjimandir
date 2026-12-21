import { ArrowRight02Icon, BookOpen01Icon, Clock01Icon, Target02Icon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { PathReader } from "@/components/path/path-reader";
import { OfflineSave } from "@/components/pwa/offline-save";
import { NavLink } from "@/components/ramdoot/nav-link";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { CtaBand, Invocation } from "@/components/ramdoot/page-blocks";
import { PageHero } from "@/components/ramdoot/page-hero";
import { counterPresets, PathCounter } from "@/components/ramdoot/path-counter";
import { SitePage } from "@/components/ramdoot/site-page";
import { buttonVariants } from "@/components/ui/button";
import { JsonLd, pageGraph } from "@/components/seo/json-ld";
import { pathPage as p, pathTexts, upcomingPaths } from "@/content/path";
import type { PathText } from "@/content/path/types";
import { offlineText } from "@/content/pwa/text";
import { pictures } from "@/content/temple/images";
import { getMessages, localePath, type Locale } from "@/lib/i18n";
import { absUrl, pageMeta } from "@/lib/seo";
import { commerceReady } from "@/lib/site";

const PATH = "/path";

export function pathIndexMetadata(locale: Locale): Metadata {
  return pageMeta({ locale, path: PATH, title: p.meta.title[locale], description: p.meta.description[locale] });
}

export function pathTextMetadata(locale: Locale, text: PathText): Metadata {
  return pageMeta({ locale, path: `${PATH}/${text.slug}`, title: text.title[locale], description: text.description[locale] });
}

/** Pages the offline card saves (Plan I): this locale's library + every text, and /offline. */
function offlinePaths(locale: Locale): string[] {
  return [localePath(locale, PATH), ...pathTexts.map((t) => localePath(locale, `${PATH}/${t.slug}`)), "/offline"];
}

/**
 * Link to the account sankalps (Plan I). Only when sign-in can actually run: built into the
 * static page, so it appears or goes with the next deploy, like the live page's reminder link.
 */
function SankalpLink({ locale, slug }: { locale: Locale; slug?: string }) {
  if (!commerceReady(process.env)) return null;
  const href = localePath(locale, "/khata/path") + (slug ? `?path=${slug}` : "");
  return (
    <section aria-labelledby="sankalp-link-title" className="rd-card p-5">
      <h2 id="sankalp-link-title" className="flex items-center gap-2 font-head text-[18px] font-bold text-maroon">
        <Icon icon={Target02Icon} size={20} className="text-saffron" />
        {offlineText.sankalp.title[locale]}
      </h2>
      <p className="mt-2 text-[14.5px] leading-[1.55] text-rd-ink-2">{offlineText.sankalp.lead[locale]}</p>
      <a href={href} className="mt-2 inline-flex min-h-11 items-center gap-1.5 font-semibold text-sindoor-dark underline">
        {offlineText.sankalp.link[locale]}
        <Icon icon={ArrowRight02Icon} size={17} />
      </a>
    </section>
  );
}

/** पाठ व स्तुति (Plan B4, PRD PATH-01): the library. Texts not yet proofread are listed, not linked. */
export function PathIndexPage({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const crumbs = [{ name: p.hero.title[locale], path: PATH }];
  return (
    <SitePage locale={locale} path={PATH} active="path">
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs)} />
      <PageHero locale={locale} m={m} title={p.hero.title[locale]} lead={p.hero.lead[locale]} image={{ src: pictures.darshanWide.src, alt: pictures.darshanWide.alt[locale] }} crumbs={crumbs} />
      <section aria-label={p.hero.title[locale]} className="mx-auto max-w-[1180px] px-4 pt-10 xl:px-0">
        <ul className="grid gap-4 sm:grid-cols-2">
          {pathTexts.map((t) => (
            <li key={t.slug}>
              <Link href={localePath(locale, `${PATH}/${t.slug}`)} className="rd-card group flex h-full gap-4 p-5 transition-colors hover:border-gold sm:p-6">
                <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-linear-to-b from-marigold to-saffron text-brown">
                  <Icon icon={BookOpen01Icon} size={28} />
                </span>
                <span className="flex flex-1 flex-col">
                  <span className="font-head text-[22px] font-bold text-maroon">{t.title[locale]}</span>
                  <span className="text-[13.5px] text-rd-muted">
                    {t.author[locale]} · {t.verses.length} {p.verses[locale]}
                  </span>
                  <span className="mt-2 flex-1 text-[15px] leading-[1.6] text-rd-ink-2">{t.intro[locale]}</span>
                  <span className="mt-3 inline-flex items-center gap-1.5 font-semibold text-sindoor-dark group-hover:underline">
                    {p.read[locale]}
                    <Icon icon={ArrowRight02Icon} size={17} />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <OfflineSave locale={locale} paths={offlinePaths(locale)} />
          <SankalpLink locale={locale} />
        </div>
      </section>
      <section aria-labelledby="upcoming-title" className="mx-auto max-w-[1180px] px-4 pt-12 xl:px-0">
        <OrnateHeading id="upcoming-title" title={p.upcomingTitle[locale]} lead={p.upcomingNote[locale]} />
        <ul className="mt-6 flex flex-wrap justify-center gap-2.5">
          {upcomingPaths.map((u) => (
            <li key={u.en} className="rounded-full border border-dashed border-gold/70 bg-paper px-4 py-2 text-[15px] text-rd-ink-2">{u[locale]}</li>
          ))}
        </ul>
      </section>
      <CtaBand icon={Clock01Icon} title={p.reader.aartiCta.title[locale]} lead={p.reader.aartiCta.lead[locale]}>
        <NavLink route="darshan" hash="dincharya" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "gold", size: "lg" })}>
          {p.reader.aartiCta.button[locale]}
          <Icon icon={ArrowRight02Icon} size={18} />
        </NavLink>
      </CtaBand>
      <Invocation text={m.jaiShriHanuman} />
    </SitePage>
  );
}

/**
 * One text (PRD PATH-02/05, PAR-31/32): title and intro, the reader (every verse in the HTML),
 * then the sankalp counter, पाठ विधि and links to the other texts. CreativeWork JSON-LD.
 * No hero image: the H1 text is the LCP element and the verses start above the fold.
 */
export function PathTextPage({ locale, text }: { locale: Locale; text: PathText }) {
  const m = getMessages(locale);
  const path = `${PATH}/${text.slug}`;
  const others = pathTexts.filter((t) => t.slug !== text.slug);
  const crumbs = [
    { name: p.hero.title[locale], path: PATH },
    { name: text.title[locale], path },
  ];
  const work = {
    "@type": "CreativeWork",
    name: text.title[locale],
    url: absUrl(localePath(locale, path)),
    inLanguage: "hi",
    author: { "@type": "Person", name: text.author[locale] },
    description: text.description[locale],
  };
  return (
    <SitePage locale={locale} path={path} active="path">
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs, work)} />
      <nav aria-label={m.breadcrumb} className="mx-auto max-w-[900px] px-4 pt-5">
        <ol className="flex flex-wrap items-center gap-1.5 text-[14px] text-rd-ink-2">
          <li><Link href={localePath(locale, "/")} className="font-semibold text-maroon hover:underline">{m.nav.home}</Link></li>
          <li aria-hidden>›</li>
          <li><Link href={localePath(locale, PATH)} className="font-semibold text-maroon hover:underline">{p.hero.title[locale]}</Link></li>
          <li aria-hidden>›</li>
          <li aria-current="page">{text.title[locale]}</li>
        </ol>
      </nav>
      <header className="mx-auto max-w-[900px] px-4 pt-6 text-center">
        <p lang="hi" aria-hidden className="font-sacred text-[26px] text-sindoor-dark">ॐ</p>
        <h1 className="mt-1 font-head text-[32px] font-bold leading-[1.25] text-maroon sm:text-[44px]">{text.title[locale]}</h1>
        <p className="mt-1 text-[14.5px] text-rd-muted">
          {p.reader.by[locale]}: {text.author[locale]}
        </p>
        <p className="mx-auto mt-3 max-w-[680px] text-[16px] leading-[1.7] text-rd-ink-2">{text.intro[locale]}</p>
      </header>
      <div className="mx-auto grid max-w-[1180px] gap-6 px-4 pt-6 lg:grid-cols-[1fr_320px] xl:px-0">
        <PathReader locale={locale} m={m} verses={text.verses} />
        <aside className="grid content-start gap-4 lg:sticky lg:top-24">
          <PathCounter m={m} goal={11} presets={counterPresets} goalLabel={p.reader.goal[locale]} />
          <SankalpLink locale={locale} slug={text.slug} />
          <section aria-labelledby="vidhi-title" className="rd-card p-5">
            <h2 id="vidhi-title" className="font-head text-[18px] font-bold text-maroon">{p.reader.vidhi[locale]}</h2>
            <ol className="mt-3 grid gap-2.5 text-[14.5px] leading-[1.55] text-rd-ink-2">
              {text.vidhi.map((v, i) => (
                <li key={v.en} className="flex gap-2.5">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-peach text-[13px] font-bold text-sindoor-dark">{i + 1}</span>
                  {v[locale]}
                </li>
              ))}
            </ol>
          </section>
          {others.length ? (
            <section aria-labelledby="others-title" className="rd-card p-5">
              <h2 id="others-title" className="font-head text-[18px] font-bold text-maroon">{p.reader.otherTexts[locale]}</h2>
              <ul className="mt-2">
                {others.map((o) => (
                  <li key={o.slug}>
                    <Link href={localePath(locale, `${PATH}/${o.slug}`)} className="flex min-h-11 items-center gap-2 font-semibold text-sindoor-dark hover:underline">
                      <Icon icon={BookOpen01Icon} size={18} />
                      {o.title[locale]}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <OfflineSave locale={locale} paths={offlinePaths(locale)} />
        </aside>
      </div>
      <CtaBand icon={Clock01Icon} title={p.reader.aartiCta.title[locale]} lead={p.reader.aartiCta.lead[locale]}>
        <NavLink route="darshan" hash="dincharya" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "gold", size: "lg" })}>
          {p.reader.aartiCta.button[locale]}
          <Icon icon={ArrowRight02Icon} size={18} />
        </NavLink>
      </CtaBand>
      <Invocation text={m.jaiShriHanuman} />
    </SitePage>
  );
}
