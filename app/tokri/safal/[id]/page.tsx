import { TokriSafalPage, safalMetadata } from "@/components/pages/tokri";

export const metadata = safalMetadata("hi");

/** /tokri/safal/[id] — payment status, own checkouts only. */
export default function Page({ params }: PageProps<"/tokri/safal/[id]">) {
  return <TokriSafalPage locale="hi" params={params} />;
}
