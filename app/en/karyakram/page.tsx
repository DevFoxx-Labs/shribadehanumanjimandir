import { KaryakramPage, karyakramMetadata } from "@/components/pages/karyakram";

export const ensureStatic = "navigation";
export const metadata = karyakramMetadata("en");

/** /en/karyakram: open event sign-ups (Plan I batch 2). 404 while events are off (proxy.ts). */
export default function Page() {
  return <KaryakramPage locale="en" />;
}
