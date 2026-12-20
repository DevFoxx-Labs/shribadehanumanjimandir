import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

/**
 * Shell of the landing-kit pages (home, features, legal, contact) — the dark
 * GymYard design, unchanged. Route group only: URLs are the same as before.
 * Ramdoot pages (/dev/components, /en/...) use components/ramdoot/shell.tsx instead.
 * Kit copy is English, so its subtree is marked lang="en" (the site default is Hindi).
 */
export default function KitLayout({ children }: LayoutProps<"/">) {
  return (
    <div lang="en" className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
