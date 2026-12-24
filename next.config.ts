import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");

const nextConfig: NextConfig = {
  // Product photos are resized for the place they are shown. Only the store's own photo bucket is allowed.
  images: { remotePatterns: supabase ? [new URL(`${supabase}/storage/v1/object/public/sku-photos/**`)] : [] },
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
