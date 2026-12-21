import { PrasadProductPage, prasadProductMetadata } from "@/components/pages/prasad";

export const metadata = prasadProductMetadata("en");

/** /en/prasad/[slug]: order one prasad (mode, quantity, gift). 404 unless prasad is on. */
export default function Page({ params }: PageProps<"/en/prasad/[slug]">) {
  return <PrasadProductPage locale="en" params={params} />;
}
