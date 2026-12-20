import { LekhIndexPage, lekhIndexMetadata } from "@/components/pages/lekh";

export const ensureStatic = "navigation";
export const metadata = lekhIndexMetadata("en");

/** /en/lekh — articles. */
export default function Page() {
  return <LekhIndexPage locale="en" />;
}
