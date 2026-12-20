import { ParichayPage, parichayMetadata } from "@/components/pages/parichay";

export const ensureStatic = "navigation";
export const metadata = parichayMetadata("en");

/** /en/parichay — about the temple, English. */
export default function Page() {
  return <ParichayPage locale="en" />;
}
