import { SevaPage, sevaMetadata } from "@/components/pages/seva";

export const ensureStatic = "navigation";
export const metadata = sevaMetadata("hi");

/** /seva — puja and seva, Hindi (default locale). */
export default function Page() {
  return <SevaPage locale="hi" />;
}
