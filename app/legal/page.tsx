import { LegalIndexPage, legalIndexMetadata } from "@/components/pages/legal";

export const ensureStatic = "navigation";
export const metadata = legalIndexMetadata("hi");

/** /legal — policies. */
export default function Page() {
  return <LegalIndexPage locale="hi" />;
}
