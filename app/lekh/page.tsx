import { LekhIndexPage, lekhIndexMetadata } from "@/components/pages/lekh";

export const ensureStatic = "navigation";
export const metadata = lekhIndexMetadata("hi");

/** /lekh — articles. */
export default function Page() {
  return <LekhIndexPage locale="hi" />;
}
