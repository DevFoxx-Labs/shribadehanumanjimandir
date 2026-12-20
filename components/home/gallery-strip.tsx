import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import Image from "next/image";
import { Icon } from "@/components/icon";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { NavLink } from "@/components/ramdoot/nav-link";
import { buttonVariants } from "@/components/ui/button";
import { gallery } from "@/content/temple/home";
import type { Locale } from "@/lib/i18n";
import type { Messages } from "@/messages/hi";

/** "गैलरी": three captioned images and the link to the full gallery. */
export function GalleryStrip({ locale, m }: { locale: Locale; m: Messages }) {
  return (
    <section aria-labelledby="gallery-title" className="mx-auto max-w-[1180px] px-4 py-16 sm:py-20 xl:px-0">
      <OrnateHeading id="gallery-title" title={gallery.title[locale]} />
      <ul className="mt-8 grid gap-4 sm:grid-cols-3">
        {gallery.items.map((g) => (
          <li key={g.id}>
            <figure className="relative overflow-hidden rounded-[18px] border border-rd-line shadow-rd-card">
              <Image src={g.src} alt={g.alt[locale]} sizes="(min-width: 640px) 380px, 100vw" className="aspect-12/5 h-auto w-full object-cover" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-maroon-dark/90 to-transparent px-4 pb-3 pt-8 font-head text-[16.5px] font-bold text-on-dark-head">
                {g.caption[locale]}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
      <div className="mt-8 text-center">
        <NavLink route="gallery" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "outline", size: "lg" })}>
          {gallery.viewAll[locale]}
          <Icon icon={ArrowRight02Icon} size={18} />
        </NavLink>
      </div>
    </section>
  );
}
