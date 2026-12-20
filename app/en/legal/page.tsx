import { LegalIndexPage, legalIndexMetadata } from "@/components/pages/legal";

export const ensureStatic = "navigation";
export const metadata = legalIndexMetadata("en");

/** /en/legal — policies. */
export default function Page() {
  return <LegalIndexPage locale="en" />;
}
