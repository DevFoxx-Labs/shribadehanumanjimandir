import type { ReactNode } from "react";
import { BottomTabBar } from "@/components/ramdoot/bottom-tab-bar";
import { Footer } from "@/components/ramdoot/footer";
import { Header } from "@/components/ramdoot/header";
import { NoticeBar } from "@/components/ramdoot/live-info";
import { RamdootShell } from "@/components/ramdoot/shell";
import { WhatsAppFab } from "@/components/ramdoot/whatsapp";
import { getMessages, type Locale } from "@/lib/i18n";
import { footerColumns, type RouteKey } from "@/lib/routes";
import { brand } from "@/lib/site";

/**
 * Chrome of every public page (PRD GLB-02…06, home design 2026-12-20: no top strip): header, <main>,
 * footer, mobile tab bar and the WhatsApp button. A wrapper rather than a layout because
 * the language toggle needs the current path, which layouts don't receive.
 * `path` is the page path without the locale prefix ("/", "/darshan").
 */
export function SitePage({ locale, path, active, children }: { locale: Locale; path: string; active?: RouteKey; children: ReactNode }) {
  const m = getMessages(locale);
  const whatsapp = brand.contact.whatsappChannel;
  return (
    <RamdootShell locale={locale}>
      <Header locale={locale} path={path} active={active} />
      <NoticeBar locale={locale} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer locale={locale} m={m} columns={footerColumns(locale, m)} />
      <BottomTabBar locale={locale} m={m} active={active} />
      {/* No channel link yet → no button (a control must never do nothing). */}
      {whatsapp ? <WhatsAppFab label={m.whatsapp.fab} url={whatsapp} notSet={m.whatsapp.notSet} /> : null}
    </RamdootShell>
  );
}
