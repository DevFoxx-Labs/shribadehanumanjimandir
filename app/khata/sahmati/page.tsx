import { KhataSahmatiPage, sahmatiMetadata } from "@/components/pages/tokri";

export const metadata = sahmatiMetadata("hi");

/** /khata/sahmati — the devotee's consents and history (DPDP). */
export default function Page() {
  return <KhataSahmatiPage locale="hi" />;
}
