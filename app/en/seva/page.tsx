import { SevaPage, sevaMetadata } from "@/components/pages/seva";

export const ensureStatic = "navigation";
export const metadata = sevaMetadata("en");

/** /en/seva — puja and seva, English. */
export default function Page() {
  return <SevaPage locale="en" />;
}
