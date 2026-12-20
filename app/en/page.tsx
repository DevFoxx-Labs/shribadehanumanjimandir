import { HomePage, homeMetadata } from "@/components/pages/home";

export const ensureStatic = "navigation";
export const metadata = homeMetadata("en");

/** /en — home, English. */
export default function Page() {
  return <HomePage locale="en" />;
}
