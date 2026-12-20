import { TokriCheckoutPage, checkoutMetadata } from "@/components/pages/tokri";

export const metadata = checkoutMetadata("en");

/** /en/tokri/checkout — the only page that may load the payment gateway's script. */
export default function Page() {
  return <TokriCheckoutPage locale="en" />;
}
