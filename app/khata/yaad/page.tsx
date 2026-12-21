import { KhataYaadPage, yaadMetadata } from "@/components/pages/khata";

export const metadata = yaadMetadata("hi");

/** /khata/yaad: aarti reminders, per-channel consent (Plan H3–H4). */
export default function Page() {
  return <KhataYaadPage locale="hi" />;
}
