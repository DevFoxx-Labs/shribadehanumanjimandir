import { Call02Icon, Location01Icon, Mail01Icon } from "@hugeicons/core-free-icons";
import { BrandLockup } from "@/components/ramdoot/brand-mark";
import { NavLink } from "@/components/ramdoot/nav-link";
import { Icon } from "@/components/icon";
import type { Locale } from "@/lib/i18n";
import type { RouteKey } from "@/lib/routes";
import { brand } from "@/lib/site";
import type { Messages } from "@/messages/hi";

type Col = { title: string; links: { label: string; route: RouteKey }[] };

/**
 * Footer (§3, GLB-06): brown; lockup + about, link columns, contact (env facts or visible
 * placeholders), bottom bar with legal links, the official/independent disclaimer, trust /
 * FSSAI numbers (only when set) and the closing line.
 * Legal links stay non-linked until the Ramdoot notices replace the kit's GymYard texts (M2).
 */
export function Footer({ locale, m, columns }: { locale: Locale; m: Messages; columns: Col[] }) {
  const c = brand.contact;
  const legal = [m.footer.privacy, m.footer.terms, m.footer.refund, m.footer.cookies];
  return (
    <footer className="bg-brown pb-24 pt-12 text-on-dark-muted sm:pb-6 sm:pt-14">
      <div className="mx-auto max-w-[1200px] px-4 xl:px-0">
        <div className="grid gap-8 border-b border-on-dark-head/12 pb-8 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)_1.2fr] lg:gap-[30px]">
          <div>
            <BrandLockup locale={locale} tone="dark" short />
            <p className="mt-3.5 text-[14.5px] leading-[1.7]">{m.footer.about}</p>
          </div>
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="mb-3 font-head text-[17px] font-bold text-on-dark-head">{col.title}</h2>
              <ul>
                {col.links.map((l) => (
                  <li key={l.label}>
                    <NavLink route={l.route} locale={locale} comingSoon={m.comingSoon} className="block py-1.5 text-[15px] leading-normal hover:text-on-dark-head">
                      {l.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div>
            <h2 className="mb-3 font-head text-[17px] font-bold text-on-dark-head">{m.footer.contact}</h2>
            <address className="grid gap-2 text-[14.5px] not-italic leading-[1.6]">
              <span className="flex gap-2"><Icon icon={Location01Icon} size={17} className="mt-0.5 shrink-0" />{c.address[locale]}</span>
              <span className="flex gap-2 break-all"><Icon icon={Mail01Icon} size={17} className="mt-0.5 shrink-0" />{c.email[locale]}</span>
              <span className="flex gap-2"><Icon icon={Call02Icon} size={17} className="mt-0.5 shrink-0" />{c.phone[locale]}</span>
            </address>
          </div>
        </div>
        <div className="mt-[18px] flex flex-col gap-3 text-[13px] leading-[1.6] text-[#b89b78] lg:flex-row lg:justify-between lg:gap-[30px]">
          <p>
            © {brand.copyrightYear} {brand.name[locale]} {brand.shortTagline[locale]}
            {legal.map((l) => (
              <span key={l}>
                {" · "}
                <span aria-disabled="true" title={m.comingSoon}>{l}</span>
              </span>
            ))}
          </p>
          <p className="lg:max-w-[46%] lg:text-right">
            {brand.disclaimer[locale]}
            {brand.trust.fssai ? <> · FSSAI {brand.trust.fssai}</> : null}
          </p>
        </div>
        <p lang="hi" className="mt-4 text-center font-sacred text-[17px] text-on-dark-head">{brand.closing.hi}</p>
      </div>
    </footer>
  );
}
