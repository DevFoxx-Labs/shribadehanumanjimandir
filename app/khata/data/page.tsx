import { KhataDataPage, dataMetadata } from "@/components/pages/khata";

export const metadata = dataMetadata("hi");

/** /khata/data: correction, export and erasure (DPDP s.11–12, Plan H2). */
export default function Page() {
  return <KhataDataPage locale="hi" />;
}
