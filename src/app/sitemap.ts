import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";
import { insights } from "@/lib/content";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = ["", "/services", "/about", "/approach", "/insights", "/contact"].map(
    (route) => ({
      url: `${siteConfig.url}${route}`,
      lastModified: new Date(),
    })
  );

  const insightRoutes = insights.map((post) => ({
    url: `${siteConfig.url}/insights/${post.slug}`,
    lastModified: new Date(),
  }));

  return [...staticRoutes, ...insightRoutes];
}
