import { TokriSafalPage, safalMetadata } from "@/components/pages/tokri";

export const metadata = safalMetadata("en");

/** /en/tokri/safal/[id] — payment status, own checkouts only. */
export default function Page({ params }: PageProps<"/en/tokri/safal/[id]">) {
  return <TokriSafalPage locale="en" params={params} />;
}
