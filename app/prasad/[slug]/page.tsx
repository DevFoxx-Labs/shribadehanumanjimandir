import { PrasadProductPage, prasadProductMetadata } from "@/components/pages/prasad";

export const metadata = prasadProductMetadata("hi");

/** /prasad/[slug]: order one prasad (mode, quantity, gift). 404 unless prasad is on. */
export default function Page({ params }: PageProps<"/prasad/[slug]">) {
  return <PrasadProductPage locale="hi" params={params} />;
}
