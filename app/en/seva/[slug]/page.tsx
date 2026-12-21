import { SevaBookPage, sevaBookMetadata } from "@/components/pages/seva-online";

export const metadata = sevaBookMetadata("en");

/** /en/seva/[slug]: book one seva (package, date, sankalp). 404 unless seva booking is ready. */
export default function Page({ params }: PageProps<"/en/seva/[slug]">) {
  return <SevaBookPage locale="en" params={params} />;
}
