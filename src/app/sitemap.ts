import type { MetadataRoute } from "next";
import { site } from "@/lib/content";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [...site.nav.map(({ href }) => href), "/private_lessons", "/tassellazioni"];
  return paths.map((path) => ({ url: new URL(path, site.url).href }));
}
