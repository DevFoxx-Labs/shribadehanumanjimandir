import { UtsavIndexPage, utsavIndexMetadata } from "@/components/pages/utsav";

export const ensureStatic = "navigation";
export const metadata = utsavIndexMetadata("hi");

/** /utsav — festivals. */
export default function Page() {
  return <UtsavIndexPage locale="hi" />;
}
