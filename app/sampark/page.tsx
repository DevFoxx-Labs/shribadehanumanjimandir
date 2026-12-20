import { SamparkPage, samparkMetadata } from "@/components/pages/sampark";

export const ensureStatic = "navigation";
export const metadata = samparkMetadata("hi");

/** /sampark — contact. */
export default function Page() {
  return <SamparkPage locale="hi" />;
}
