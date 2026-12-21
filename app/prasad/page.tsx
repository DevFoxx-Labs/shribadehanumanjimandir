import { PrasadPage, prasadMetadata } from "@/components/pages/prasad";

export const ensureStatic = "navigation";
export const metadata = prasadMetadata("hi");

/** /prasad — the prasad catalogue, Hindi (default locale). 404 unless prasad is on. */
export default function Page() {
  return <PrasadPage locale="hi" />;
}
