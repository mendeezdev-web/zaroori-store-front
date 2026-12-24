import type { MetadataRoute } from "next";

import { siteOrigin } from "@/lib/server/which-store";

export const revalidate = 3600;

export default async function robots(): Promise<MetadataRoute.Robots> {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/account", "/cart", "/checkout", "/order"] },
    sitemap: `${await siteOrigin()}/sitemap.xml`,
  };
}
