import { iconImage } from "@/components/ramdoot/icon-image";

/** /pwa-icon-192.png: the install icon (Plan I PWA; Chrome needs 192 and 512 px). Static at build. */
export function GET() {
  return iconImage(192, false);
}
