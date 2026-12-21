import { KhataSevaPage, khataSevaMetadata } from "@/components/pages/seva-online";

export const metadata = khataSevaMetadata("en");

/** /en/khata/seva: the devotee's own puja bookings, proofs, changes and entry QR. */
export default function Page() {
  return <KhataSevaPage locale="en" />;
}
