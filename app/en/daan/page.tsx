import { DaanPage, daanMetadata } from "@/components/pages/daan";

export const ensureStatic = "navigation";
export const metadata = daanMetadata("en");

/** /en/daan — donate, English. 404 unless donations are on. */
export default function Page() {
  return <DaanPage locale="en" />;
}
