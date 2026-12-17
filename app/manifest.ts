import type { MetadataRoute } from "next";

import { storefront } from "@/lib/server/store-catalog";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const shop = await storefront().catch(() => null);
  const name = shop?.name || "Zaroori";
  return {
    name,
    short_name: name.length > 12 ? name.slice(0, 12) : name,
    description: "Shop, track and reorder, even with a weak connection.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#FFF9DC",
    theme_color: "#FFD33F",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
