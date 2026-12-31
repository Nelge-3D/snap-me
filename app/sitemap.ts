import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

// Les autres écrans montrent le carnet de chacun : rien à y chercher.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: SITE }, { url: `${SITE}/app` }];
}
