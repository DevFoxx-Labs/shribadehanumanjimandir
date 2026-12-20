import { ParichayPage, parichayMetadata } from "@/components/pages/parichay";

export const ensureStatic = "navigation";
export const metadata = parichayMetadata("hi");

/** /parichay — about the temple, Hindi (default locale). */
export default function Page() {
  return <ParichayPage locale="hi" />;
}
