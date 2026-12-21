import { LivePage, liveMetadata } from "@/components/pages/live";

export const ensureStatic = "navigation";
export const metadata = liveMetadata("hi");

/** /live: live darshan behind a click-to-load facade (Plan H5). */
export default function Page() {
  return <LivePage locale="hi" />;
}
