import { PrasadPage, prasadMetadata } from "@/components/pages/prasad";

export const ensureStatic = "navigation";
export const metadata = prasadMetadata("en");

/** /en/prasad — the prasad catalogue, English. 404 unless prasad is on. */
export default function Page() {
  return <PrasadPage locale="en" />;
}
