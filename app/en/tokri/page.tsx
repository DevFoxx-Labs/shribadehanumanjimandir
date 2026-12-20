import { TokriPage, tokriMetadata } from "@/components/pages/tokri";

export const metadata = tokriMetadata("en");

/** /en/tokri — Seva basket (Plan D7). 404 unless commerce is ready (proxy.ts). */
export default function Page() {
  return <TokriPage locale="en" />;
}
