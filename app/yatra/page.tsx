import { YatraPage, yatraMetadata } from "@/components/pages/yatra";

export const ensureStatic = "navigation";
export const metadata = yatraMetadata("hi");

/** /yatra — visitor guide, Hindi (default locale). */
export default function Page() {
  return <YatraPage locale="hi" />;
}
