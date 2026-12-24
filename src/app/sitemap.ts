import type { MetadataRoute } from "next";
import { site } from "@/data/site";

/** /scroll is left out: it is the main page again, moved by scrolling. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: site.url }, { url: `${site.url}/guesthouse` }];
}
