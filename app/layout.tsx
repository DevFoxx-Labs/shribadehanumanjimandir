import type { Metadata, Viewport } from "next";
import { ramdootFontVars } from "@/lib/ramdoot-fonts";
import { brand } from "@/lib/site";
import { textSizeBootScript } from "@/lib/text-size";
import "./globals.css";

/*
 * One root layout for both languages. <html lang="hi"> is the default (PRD GLB-05);
 * English pages set lang="en" on their RamdootShell wrapper, which screen readers and
 * browsers honour for everything inside it. Two root layouts would give English pages
 * their own <html lang>, but every language switch would then reload the page fully and
 * the 404 would need the experimental `globalNotFound` flag.
 */

export const metadata: Metadata = {
  metadataBase: new URL(brand.url),
  title: { default: brand.seo.title.hi, template: `%s · ${brand.name.hi}` },
  description: brand.seo.description.hi,
  applicationName: brand.name.hi,
  openGraph: { type: "website", siteName: brand.name.hi, locale: "hi_IN" },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#fbf4e8",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the boot script may set data-text-size on <html> before hydration.
    <html lang="hi" className={`${ramdootFontVars} antialiased`} suppressHydrationWarning>
      <head>
        {/* Server-rendered only (the root layout never re-renders on the client), so React runs it. */}
        <script dangerouslySetInnerHTML={{ __html: textSizeBootScript }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-sindoor-dark focus:px-4 focus:py-2 focus:font-semibold focus:text-white"
        >
          <span lang="hi">मुख्य सामग्री पर जाएँ</span> · <span lang="en">Skip to content</span>
        </a>
        {children}
      </body>
    </html>
  );
}
