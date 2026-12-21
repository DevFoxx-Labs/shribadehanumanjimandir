import { KhataDaanPage, khataDaanMetadata } from "@/components/pages/daan";

export const metadata = khataDaanMetadata("en");

/** /en/khata/daan: the donor's own receipts. */
export default function Page() {
  return <KhataDaanPage locale="en" />;
}
