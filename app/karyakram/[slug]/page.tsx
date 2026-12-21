import { eventMetadata, KaryakramEventPage } from "@/components/pages/karyakram";

export const metadata = eventMetadata("hi");

/** /karyakram/[slug]: one event, live seats, sign-up (personal: noindex, no-store). */
export default function Page({ params }: PageProps<"/karyakram/[slug]">) {
  return <KaryakramEventPage locale="hi" params={params} />;
}
