import { ArrowRight01Icon, Home01Icon } from "@hugeicons/core-free-icons";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icon";
import { localePath, type Locale } from "@/lib/i18n";
import type { Messages } from "@/messages/hi";

export type Crumb = { name: string; path: string };

/**
 * Inner-page hero (owner's page designs 2026-12-20): maroon band, ॐ ornament, gold H1, lead,
 * optional CTAs, darshan image on the right (the page's one preloaded image, labelled as a
 * representative image), then the visible breadcrumb. The H1 is server-rendered and never faded.
 */
export function PageHero({
  locale,
  m,
  title,
  lead,
  eyebrow,
  image,
  crumbs,
  children,
}: {
  locale: Locale;
  m: Messages;
  title: string;
  lead: string;
  eyebrow?: string;
  image: { src: StaticImageData; alt: string };
  /** Trail after Home; the last crumb is the current page. */
  crumbs: Crumb[];
  children?: ReactNode;
}) {
  return (
    <>
      <section aria-labelledby="page-title" className="relative overflow-hidden bg-linear-to-br from-maroon-dark via-maroon to-maroon-dark text-on-dark">
        {/* Text sits in the 1280 px column; on lg the image bleeds to the right edge of the screen. */}
        <div className="relative mx-auto max-w-[1280px]">
          <div className="relative z-10 px-4 py-10 text-center sm:py-12 lg:w-[46%] lg:py-16 lg:pl-6 lg:pr-0">
            <p aria-hidden className="flex items-center justify-center gap-3 text-gold-light">
              <span className="h-px w-10 bg-linear-to-r from-transparent to-gold-light" />
              <span lang="hi" className="font-sacred text-[26px] leading-none text-marigold">ॐ</span>
              <span className="h-px w-10 bg-linear-to-l from-transparent to-gold-light" />
            </p>
            {eyebrow ? <p className="mt-2 font-head text-[17px] font-semibold text-gold-light sm:text-[19px]">{eyebrow}</p> : null}
            <h1 id="page-title" className="mt-2 font-head text-[36px] font-bold leading-[1.2] sm:text-[50px]">
              <span className="bg-linear-to-b from-[#ffe7b8] via-gold-light to-marigold bg-clip-text text-transparent">{title}</span>
            </h1>
            <p className="mx-auto mt-3 max-w-[480px] text-[16.5px] leading-[1.65] text-on-dark sm:text-[18px]">{lead}</p>
            {children ? <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div> : null}
          </div>
        </div>
        <figure className="relative min-h-[190px] sm:min-h-[260px] lg:absolute lg:inset-y-0 lg:right-0 lg:min-h-0 lg:w-[54%]">
            <Image
              src={image.src}
              alt={image.alt}
              preload
              fill
              sizes="(min-width: 1024px) 54vw, 100vw"
              className="object-cover object-center lg:[mask-image:linear-gradient(to_right,transparent,black_22%)]"
            />
            <figcaption className="absolute bottom-3 right-3 rounded-full bg-maroon-dark/85 px-3 py-1 text-[12px] font-semibold text-on-dark-head">
              {m.art.placeholder}
            </figcaption>
          </figure>
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-gold to-transparent" />
      </section>
      <nav aria-label={m.breadcrumb} className="mx-auto max-w-[1180px] px-4 pt-4 xl:px-0">
        <ol className="flex flex-wrap items-center gap-1.5 text-[14px] text-rd-ink-2">
          <li>
            <Link href={localePath(locale, "/")} className="inline-flex min-h-9 items-center gap-1.5 font-semibold text-maroon hover:underline">
              <Icon icon={Home01Icon} size={16} />
              {m.nav.home}
            </Link>
          </li>
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            return (
              <li key={c.path} className="flex items-center gap-1.5">
                <Icon icon={ArrowRight01Icon} size={14} className="text-rd-muted" />
                {last ? (
                  <span aria-current="page">{c.name}</span>
                ) : (
                  <Link href={localePath(locale, c.path)} className="font-semibold text-maroon hover:underline">{c.name}</Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
