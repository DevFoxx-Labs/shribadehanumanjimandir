import { TokriCheckoutPage, checkoutMetadata } from "@/components/pages/tokri";

export const metadata = checkoutMetadata("hi");

/** /tokri/checkout — the only page that may load the payment gateway's script. */
export default function Page() {
  return <TokriCheckoutPage locale="hi" />;
}
