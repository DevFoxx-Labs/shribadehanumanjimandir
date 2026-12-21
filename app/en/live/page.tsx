import { LivePage, liveMetadata } from "@/components/pages/live";

export const ensureStatic = "navigation";
export const metadata = liveMetadata("en");

/** /en/live: live darshan behind a click-to-load facade (Plan H5). */
export default function Page() {
  return <LivePage locale="en" />;
}
