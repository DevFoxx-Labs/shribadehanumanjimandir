import { HomePage, homeMetadata } from "@/components/pages/home";

export const ensureStatic = "navigation";
export const metadata = homeMetadata("hi");

/** / — home, Hindi (default locale). */
export default function Page() {
  return <HomePage locale="hi" />;
}
