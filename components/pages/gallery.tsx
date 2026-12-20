import { InformationCircleIcon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Image from "next/image";
import { Icon } from "@/components/icon";
import { contentIcons } from "@/components/ramdoot/content-icons";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { Invocation, SectionNav } from "@/components/ramdoot/page-blocks";
import { PageHero } from "@/components/ramdoot/page-hero";
import { SitePage } from "@/components/ramdoot/site-page";
import { JsonLd, pageGraph } from "@/components/seo/json-ld";
import { galleryPage as g } from "@/content/temple/gallery";
import { pictures } from "@/content/temple/images";
import { getMessages, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";

const PATH = "/gallery";

export function galleryMetadata(locale: Locale): Metadata {
  return pageMeta({ locale, path: PATH, title: g.meta.title[locale], description: g.meta.description[locale] });
}

/**
 * गैलरी (Plan B6, owner's Gallery design 2026-12-20): honest notice, featured darshan, album
 * covers that jump to each album, then every album's pictures. No JS (anchors + CSS only);
 * everything below the hero is lazy.
 */
export function GalleryPage({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const crumbs = [{ name: g.hero.title[locale], path: PATH }];
  return (
    <SitePage locale={locale} path={PATH} active="gallery">
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs)} />
      <PageHero locale={locale} m={m} title={g.hero.title[locale]} lead={g.hero.lead[locale]} image={{ src: pictures.darshanWide.src, alt: pictures.darshanWide.alt[locale] }} crumbs={crumbs} />
      <SectionNav label={g.navLabel[locale]} items={g.albums.map((a) => ({ id: `album-${a.id}`, label: a.title[locale], icon: contentIcons[a.icon] }))} />

      <p className="mx-auto mt-6 flex max-w-[1180px] items-start gap-2.5 px-4 text-[14.5px] leading-[1.6] text-rd-ink-2 xl:px-0">
        <Icon icon={InformationCircleIcon} size={20} className="mt-0.5 shrink-0 text-sindoor-dark" />
        {g.notice[locale]}
      </p>

      <section aria-labelledby="featured-title" className="mx-auto grid max-w-[1180px] items-center gap-8 px-4 pt-8 lg:grid-cols-[1.2fr_1fr] xl:px-0">
        <Image src={pictures.darshanHero.src} alt={pictures.darshanHero.alt[locale]} sizes="(min-width: 1024px) 640px, 100vw" className="aspect-2/1 h-auto w-full rounded-[22px] border border-rd-line object-cover shadow-rd-card" />
        <div>
          <OrnateHeading id="featured-title" title={g.featured.title[locale]} align="start" />
          <p className="mt-3 text-[16.5px] leading-[1.75] text-rd-ink-2">{g.featured.body[locale]}</p>
        </div>
      </section>

      <section aria-labelledby="albums-title" className="mx-auto max-w-[1180px] px-4 pt-14 xl:px-0">
        <OrnateHeading id="albums-title" title={g.albumsTitle[locale]} />
        <ul className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {g.albums.map((a) => (
            <li key={a.id}>
              <a href={`#album-${a.id}`} className="group relative block overflow-hidden rounded-[18px] border border-rd-line shadow-rd-card">
                <Image src={a.items[0].picture.src} alt="" sizes="(min-width: 1024px) 380px, 50vw" className="aspect-16/9 h-auto w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105" />
                <span className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-maroon-dark/85 px-3 py-2 font-head text-[15.5px] font-bold text-on-dark-head sm:text-[17px]">
                  <Icon icon={contentIcons[a.icon]} size={18} className="shrink-0 text-marigold" />
                  {a.title[locale]}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      {g.albums.map((a) => (
        <section key={a.id} id={`album-${a.id}`} aria-labelledby={`album-${a.id}-title`} className="mx-auto max-w-[1180px] scroll-mt-24 px-4 pt-12 xl:px-0">
          <h2 id={`album-${a.id}-title`} className="flex items-center gap-2.5 font-head text-[22px] font-bold text-maroon sm:text-[26px]">
            <Icon icon={contentIcons[a.icon]} size={24} className="text-saffron" />
            {a.title[locale]}
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {a.items.map((it) => (
              <li key={it.caption.en}>
                <figure className="overflow-hidden rounded-[18px] border border-rd-line bg-paper shadow-rd-card">
                  <Image src={it.picture.src} alt={it.picture.alt[locale]} sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className="aspect-16/9 h-auto w-full object-cover" />
                  <figcaption className="flex items-center justify-between gap-2 px-4 py-2.5 text-[14.5px] font-semibold text-rd-ink">
                    {it.caption[locale]}
                    <span className="shrink-0 rounded-full bg-cream-2 px-2 py-0.5 text-[11.5px] font-normal text-rd-muted">{m.art.placeholder}</span>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <div className="pt-14">
        <Invocation text={m.jaiShriHanuman} />
      </div>
    </SitePage>
  );
}
