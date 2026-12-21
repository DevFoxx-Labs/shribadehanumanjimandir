import { Calendar03Icon, Location01Icon, Mail01Icon, Call02Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { BrandLockup } from "@/components/ramdoot/brand-mark";
import { NavLink } from "@/components/ramdoot/nav-link";
import { facts } from "@/content/facts";
import { aartiLabels, templeTimings } from "@/content/temple/timings";
import { formatClock, formatRange } from "@/lib/format";
import { localePath, type Locale } from "@/lib/i18n";
import type { RouteKey } from "@/lib/routes";
import { brand } from "@/lib/site";
import type { Messages } from "@/messages/hi";

type Col = { title: string; links: { label: string; route: RouteKey; hash?: string }[] };

const heading = "mb-3 font-head text-[17px] font-bold text-on-dark-head";

/**
 * Footer (home design 2026-12-20, GLB-06): maroon; lockup, address, two link columns and visit
 * information (times from the timings engine, never typed in), then the invocation, ©, legal
 * links, the official/independent disclaimer and the trust's FSSAI number (only when set).
 * Legal links point at the notices in content/legal (Plan B7).
 */
export function Footer({ locale, m, columns }: { locale: Locale; m: Messages; columns: Col[] }) {
  const c = brand.contact;
  const slots = templeTimings.base.darshan;
  const hours = slots.length ? formatRange(slots[0].start, slots[slots.length - 1].end) : null;
  const aartis = templeTimings.base.aarti.map((a) => `${aartiLabels[a.id]?.[locale] ?? a.id} ${formatClock(a.time)}`).join(" · ");
  const legal = [
    { label: m.footer.privacy, slug: "privacy" },
    { label: m.footer.terms, slug: "terms" },
    { label: m.footer.refund, slug: "refund" },
    ...(brand.features.prasadShop ? [{ label: m.footer.shipping, slug: "shipping" }] : []),
    { label: m.footer.cookies, slug: "cookies" },
    { label: m.footer.grievance, slug: "grievance" },
  ];
  return (
    <footer className="bg-linear-to-b from-maroon to-maroon-dark pb-24 pt-12 text-on-dark sm:pb-6">
      <div className="mx-auto max-w-[1280px] px-4 xl:px-6">
        <div className="grid gap-8 border-b border-gold/30 pb-8 sm:grid-cols-2 lg:grid-cols-[1.75fr_1.1fr_1fr_1fr_1.35fr] lg:gap-8">
          <div className="min-w-0">
            <BrandLockup locale={locale} tone="dark" />
            <p className="mt-3.5 text-[14.5px] leading-[1.7] text-on-dark-muted">{m.footer.about}</p>
          </div>
          <div>
            <h2 className={heading}>{m.footer.address}</h2>
            <address className="grid gap-2 text-[14.5px] not-italic leading-[1.6]">
              <span className="flex gap-2"><Icon icon={Location01Icon} size={17} className="mt-0.5 shrink-0 text-marigold" />{c.address[locale]}</span>
              <span className="flex gap-2 break-all"><Icon icon={Mail01Icon} size={17} className="mt-0.5 shrink-0 text-marigold" />{c.email[locale]}</span>
              <span className="flex gap-2"><Icon icon={Call02Icon} size={17} className="mt-0.5 shrink-0 text-marigold" />{c.phone[locale]}</span>
            </address>
          </div>
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className={heading}>{col.title}</h2>
              <ul>
                {col.links.map((l) => (
                  <li key={l.label}>
                    <NavLink route={l.route} hash={l.hash} locale={locale} comingSoon={m.comingSoon} className="block py-1.5 text-[15px] leading-normal hover:text-on-dark-head aria-disabled:opacity-80">
                      <span aria-hidden className="mr-1.5 text-marigold">›</span>
                      {l.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div>
            <h2 className={`${heading} flex items-center gap-2`}>
              <Icon icon={Calendar03Icon} size={18} className="text-marigold" />
              {m.footer.visitInfo}
            </h2>
            <dl className="grid gap-1.5 text-[14.5px] leading-[1.6]">
              {hours ? (
                <div><dt className="inline font-semibold text-on-dark-head">{m.footer.templeTimings}: </dt><dd className="inline">{hours}</dd></div>
              ) : null}
              {aartis ? (
                <div><dt className="inline font-semibold text-on-dark-head">{m.footer.aarti}: </dt><dd className="inline">{aartis}</dd></div>
              ) : null}
              <div><dt className="inline font-semibold text-on-dark-head">{m.footer.location}: </dt><dd className="inline">{facts.area[locale]}</dd></div>
            </dl>
          </div>
        </div>
        <p lang="hi" className="mt-6 text-center font-sacred text-[20px] text-marigold">{brand.invocation.hi}</p>
        <div className="mt-4 flex flex-col gap-3 text-[13px] leading-[1.6] text-on-dark-muted lg:flex-row lg:justify-between lg:gap-[30px]">
          <p>
            © {brand.copyrightYear} {brand.name[locale]}
            {legal.map((l) => (
              <span key={l.slug}>
                {" · "}
                <Link href={localePath(locale, `/legal/${l.slug}`)} className="underline-offset-4 hover:text-on-dark-head hover:underline">
                  {l.label}
                </Link>
              </span>
            ))}
          </p>
          <p className="lg:max-w-[46%] lg:text-right">
            {brand.disclaimer[locale]}
            {brand.trust.fssai ? <> · FSSAI {brand.trust.fssai}</> : null}
          </p>
        </div>
      </div>
    </footer>
  );
}
