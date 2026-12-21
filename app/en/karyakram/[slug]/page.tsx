import { eventMetadata, KaryakramEventPage } from "@/components/pages/karyakram";

export const metadata = eventMetadata("en");

/** /karyakram/[slug]: one event, live seats, sign-up (personal: noindex, no-store). */
export default function Page({ params }: PageProps<"/en/karyakram/[slug]">) {
  return <KaryakramEventPage locale="en" params={params} />;
}
