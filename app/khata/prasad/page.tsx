import { KhataPrasadPage, khataPrasadMetadata } from "@/components/pages/prasad";

export const metadata = khataPrasadMetadata("hi");

/** /khata/prasad: the devotee's own prasad orders. */
export default function Page() {
  return <KhataPrasadPage locale="hi" />;
}
