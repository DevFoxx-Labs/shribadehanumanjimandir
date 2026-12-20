import Link from "next/link";
import { FlagMark } from "@/components/ramdoot/brand-mark";
import { RamdootShell } from "@/components/ramdoot/shell";
import { buttonVariants } from "@/components/ui/button";
import { brand } from "@/lib/site";

export const metadata = { title: { absolute: `पृष्ठ नहीं मिला · Page not found · ${brand.name.hi}` } };

/**
 * 404 for every unmatched URL (renders inside the root layout). Server-only and light: Next
 * ships it with every route. Bilingual because the URL may be from either language. Uses the
 * flag mark, never a deity image (DESIGN §5: no deity art in error states).
 */
export default function NotFound() {
  return (
    <RamdootShell locale="hi">
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-20">
        <div className="max-w-[560px] text-center">
          <FlagMark size={72} className="mx-auto" />
          <p className="mt-6 font-sacred text-[20px] text-sindoor-dark">{brand.invocation.hi}</p>
          <h1 className="mt-3 font-head text-[30px] font-bold leading-[1.3] text-maroon">
            यह पृष्ठ नहीं मिला
            <span lang="en" className="mt-1 block text-[20px] font-semibold text-rd-ink-2">
              This page was not found
            </span>
          </h1>
          <p className="mt-4 text-[16px] leading-[1.75] text-rd-ink-2">
            हो सकता है पता बदल गया हो। होम पेज से आगे बढ़ें।{" "}
            <span lang="en">The address may have changed. Please continue from the home page.</span>
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/" className={buttonVariants({ size: "lg" })}>
              होम पेज
            </Link>
            <Link href="/en" lang="en" className={buttonVariants({ variant: "outline", size: "lg" })}>
              English home
            </Link>
          </div>
        </div>
      </main>
    </RamdootShell>
  );
}
