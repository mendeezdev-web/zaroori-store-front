import type { MetadataRoute } from "next";

import { storefront } from "@/lib/server/store-catalog";
import { storeStyle } from "@/lib/server/store-extras";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const shop = await storefront().catch(() => null);
  const name = shop?.name || "Zaroori";
  const blush = (await storeStyle().catch(() => "")) === "blush";
  return {
    name,
    short_name: name.length > 12 ? name.slice(0, 12) : name,
    description: "Shop, track and reorder, even with a weak connection.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: blush ? "#FFF6FA" : "#FFF9DC",
    theme_color: blush ? "#FF5FA2" : "#FFD33F",
    icons: blush
      ? [
          { src: "/icons/blush-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/icons/blush-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
        ]
      : [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
        ],
  };
}
