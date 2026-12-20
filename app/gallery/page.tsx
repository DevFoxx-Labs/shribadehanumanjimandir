import { GalleryPage, galleryMetadata } from "@/components/pages/gallery";

export const ensureStatic = "navigation";
export const metadata = galleryMetadata("hi");

/** /gallery — gallery, Hindi (default locale). */
export default function Page() {
  return <GalleryPage locale="hi" />;
}
