import { DaanPage, daanMetadata } from "@/components/pages/daan";

export const ensureStatic = "navigation";
export const metadata = daanMetadata("hi");

/** /daan — donate, Hindi (default locale). 404 unless donations are on. */
export default function Page() {
  return <DaanPage locale="hi" />;
}
