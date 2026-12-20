import { DarshanPage, darshanMetadata } from "@/components/pages/darshan";

export const ensureStatic = "navigation";
export const metadata = darshanMetadata("en");

/** /en/darshan — darshan and aarti timings, English. */
export default function Page() {
  return <DarshanPage locale="en" />;
}
