import { YatraPage, yatraMetadata } from "@/components/pages/yatra";

export const ensureStatic = "navigation";
export const metadata = yatraMetadata("en");

/** /en/yatra — visitor guide, English. */
export default function Page() {
  return <YatraPage locale="en" />;
}
