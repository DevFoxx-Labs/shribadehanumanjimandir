import { DevComponentsPage, devComponentsMetadata } from "@/components/ramdoot/dev-components-page";

export const ensureStatic = "navigation";
export const metadata = devComponentsMetadata("en");

/** /en/dev/components — Ramdoot design system gallery, English. M0/M1. */
export default function Page() {
  return <DevComponentsPage locale="en" />;
}
