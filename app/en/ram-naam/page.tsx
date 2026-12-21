import { RamNaamPage, ramNaamMetadata } from "@/components/pages/ram-naam";

export const ensureStatic = "navigation";
export const metadata = ramNaamMetadata("en");

/** /en/ram-naam: Ram naam lekhan (Plan I, PRD RAM-02). */
export default function Page() {
  return <RamNaamPage locale="en" />;
}
