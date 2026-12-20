import { PathIndexPage, pathIndexMetadata } from "@/components/pages/path";

export const ensureStatic = "navigation";
export const metadata = pathIndexMetadata("hi");

/** /path — path library. */
export default function Page() {
  return <PathIndexPage locale="hi" />;
}
