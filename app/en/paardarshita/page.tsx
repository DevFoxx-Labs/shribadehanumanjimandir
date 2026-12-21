import { PaardarshitaPage, paardarshitaMetadata } from "@/components/pages/paardarshita";

export const ensureStatic = "navigation";
export const metadata = paardarshitaMetadata("en");

/** /en/paardarshita: public donation figures (Plan I batch 3). 404 while off (proxy.ts). */
export default function Page() {
  return <PaardarshitaPage locale="en" />;
}
