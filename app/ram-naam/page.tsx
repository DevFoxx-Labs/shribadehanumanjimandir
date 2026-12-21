import { RamNaamPage, ramNaamMetadata } from "@/components/pages/ram-naam";

export const ensureStatic = "navigation";
export const metadata = ramNaamMetadata("hi");

/** /ram-naam: Ram naam lekhan (Plan I, PRD RAM-02). */
export default function Page() {
  return <RamNaamPage locale="hi" />;
}
