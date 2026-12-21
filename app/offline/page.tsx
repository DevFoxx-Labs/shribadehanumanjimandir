import type { Metadata } from "next";
import { FlagMark } from "@/components/ramdoot/brand-mark";
import { RamdootShell } from "@/components/ramdoot/shell";
import { pathPage, pathTexts } from "@/content/path";
import { offlineText as t } from "@/content/pwa/text";
import { localePath } from "@/lib/i18n";
import { brand } from "@/lib/site";

export const ensureStatic = "navigation";
export const metadata: Metadata = {
  title: { absolute: `${t.page.title.hi} · ${t.page.title.en} · ${brand.name.hi}` },
  robots: { index: false, follow: false },
};

/**
 * Plan I (PWA): what the service worker shows for a page that isn't saved when there is no
 * network. Bilingual (it answers both locales), no deity art (an error state), plain <a> links
 * so the saved texts open with a full navigation the worker can answer. Money actions are
 * never offered offline.
 */
export default function OfflinePage() {
  const links = (["hi", "en"] as const).flatMap((locale) => [
    { href: localePath(locale, "/path"), label: pathPage.hero.title[locale], locale },
    ...pathTexts.map((x) => ({ href: localePath(locale, `/path/${x.slug}`), label: x.title[locale], locale })),
  ]);
  return (
    <RamdootShell locale="hi">
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="max-w-[560px] text-center">
          <FlagMark size={64} className="mx-auto" />
          <h1 className="mt-6 font-head text-[28px] font-bold leading-[1.3] text-maroon">
            {t.page.title.hi}
            <span lang="en" className="mt-1 block text-[19px] font-semibold text-rd-ink-2">
              {t.page.title.en}
            </span>
          </h1>
          <p className="mt-4 text-[16px] leading-[1.7] text-rd-ink-2">
            {t.page.lead.hi} <span lang="en">{t.page.lead.en}</span>
          </p>
          <h2 className="mt-8 font-head text-[19px] font-bold text-maroon">
            {t.page.texts.hi} · <span lang="en">{t.page.texts.en}</span>
          </h2>
          <ul className="mt-3 grid gap-1 sm:grid-cols-2">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} lang={l.locale} className="inline-flex min-h-11 items-center font-semibold text-sindoor-dark underline">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-8 rounded-xl bg-peach px-4 py-3 text-[14.5px] leading-[1.6] text-sindoor-dark">
            {t.page.money.hi} <span lang="en">{t.page.money.en}</span>
          </p>
        </div>
      </main>
    </RamdootShell>
  );
}
