import { DarshanPage, darshanMetadata } from "@/components/pages/darshan";

export const ensureStatic = "navigation";
export const metadata = darshanMetadata("hi");

/** /darshan — darshan and aarti timings, Hindi (default locale). */
export default function Page() {
  return <DarshanPage locale="hi" />;
}
