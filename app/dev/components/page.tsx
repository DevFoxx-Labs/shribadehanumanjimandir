import { DevComponentsPage, devComponentsMetadata } from "@/components/ramdoot/dev-components-page";

export const ensureStatic = "navigation";
export const metadata = devComponentsMetadata("hi");

/** /dev/components — Ramdoot design system gallery, Hindi (default locale). M0/M1. */
export default function Page() {
  return <DevComponentsPage locale="hi" />;
}
