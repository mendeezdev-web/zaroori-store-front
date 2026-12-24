import type { MetadataRoute } from "next";

import { listStoreProducts } from "@/lib/server/store-catalog";
import { siteOrigin } from "@/lib/server/which-store";

export const revalidate = 3600;

/** What search engines are told to read: the public pages and every product. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [origin, products] = await Promise.all([siteOrigin(), listStoreProducts().catch(() => [])]);
  const paths = ["", "/shop", "/categories", "/delivery", "/returns", "/contact", "/about", ...products.map((product) => `/shop/${encodeURIComponent(product.code)}`)];
  return paths.map((path) => ({ url: `${origin}${path}` }));
}
