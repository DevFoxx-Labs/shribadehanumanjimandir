import { GalleryPage, galleryMetadata } from "@/components/pages/gallery";

export const ensureStatic = "navigation";
export const metadata = galleryMetadata("en");

/** /en/gallery — gallery, English. */
export default function Page() {
  return <GalleryPage locale="en" />;
}
