import { PrashnPage, prashnMetadata } from "@/components/pages/prashn";

export const ensureStatic = "navigation";
export const metadata = prashnMetadata("en");

/** /en/prashn — frequently asked questions. */
export default function Page() {
  return <PrashnPage locale="en" />;
}
