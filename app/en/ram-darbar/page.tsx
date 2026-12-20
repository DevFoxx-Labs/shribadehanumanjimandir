import { RamDarbarPage, ramDarbarMetadata } from "@/components/pages/ram-darbar";

export const ensureStatic = "navigation";
export const metadata = ramDarbarMetadata("en");

/** /en/ram-darbar — Ram Darbar. */
export default function Page() {
  return <RamDarbarPage locale="en" />;
}
