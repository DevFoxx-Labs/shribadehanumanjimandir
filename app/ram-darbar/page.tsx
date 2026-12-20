import { RamDarbarPage, ramDarbarMetadata } from "@/components/pages/ram-darbar";

export const ensureStatic = "navigation";
export const metadata = ramDarbarMetadata("hi");

/** /ram-darbar — Ram Darbar. */
export default function Page() {
  return <RamDarbarPage locale="hi" />;
}
