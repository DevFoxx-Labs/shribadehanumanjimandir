import { PathIndexPage, pathIndexMetadata } from "@/components/pages/path";

export const ensureStatic = "navigation";
export const metadata = pathIndexMetadata("en");

/** /en/path — path library. */
export default function Page() {
  return <PathIndexPage locale="en" />;
}
