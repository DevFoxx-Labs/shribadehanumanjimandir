import type { MetadataRoute } from "next";
import { brand } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: brand.name.hi,
    short_name: brand.shortName.hi,
    description: brand.seo.description.hi,
    lang: "hi",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf4e8",
    theme_color: "#fbf4e8",
    icons: [
      { src: "/icon", sizes: "64x64", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
