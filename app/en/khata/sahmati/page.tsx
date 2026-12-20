import { KhataSahmatiPage, sahmatiMetadata } from "@/components/pages/tokri";

export const metadata = sahmatiMetadata("en");

/** /en/khata/sahmati — the devotee's consents and history (DPDP). */
export default function Page() {
  return <KhataSahmatiPage locale="en" />;
}
