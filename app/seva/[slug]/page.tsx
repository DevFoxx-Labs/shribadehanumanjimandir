import { SevaBookPage, sevaBookMetadata } from "@/components/pages/seva-online";

export const metadata = sevaBookMetadata("hi");

/** /seva/[slug]: book one seva (package, date, sankalp). 404 unless seva booking is ready. */
export default function Page({ params }: PageProps<"/seva/[slug]">) {
  return <SevaBookPage locale="hi" params={params} />;
}
