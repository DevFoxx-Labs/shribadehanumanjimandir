import type { Metadata } from "next";
import { BrandLockup } from "@/components/ramdoot/brand-mark";

/** Staff admin (Plan C4): never indexed (also X-Robots-Tag + no-store in next.config.ts). */
export const metadata: Metadata = {
  title: { default: "स्टाफ़ · Staff", template: "%s · स्टाफ़" },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div lang="hi" className="rd-root flex min-h-dvh flex-col">
      <header className="print:hidden border-b border-gold/40 bg-linear-to-r from-maroon-dark via-maroon to-maroon-dark px-4 py-3 text-on-dark">
        <div className="mx-auto flex max-w-[720px] items-center justify-between gap-3">
          <BrandLockup locale="hi" tone="dark" compact />
          <span className="rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-on-dark-head">स्टाफ़ · Staff</span>
        </div>
      </header>
      <main id="main" className="flex-1">
        {children}
      </main>
    </div>
  );
}
