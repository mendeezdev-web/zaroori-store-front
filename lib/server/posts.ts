import "server-only";

import { createAdminClient } from "@/lib/server/admin";
import { storeSlug } from "@/lib/server/store-catalog";
import { SKU_PHOTO_BUCKET } from "@/lib/sku-photo";

export type ShopPost = {
  slug: string;
  title: string;
  excerpt: string | null;
  body: string;
  imageUrl: string | null;
};

async function signed(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const { data } = await createAdminClient().storage.from(SKU_PHOTO_BUCKET).createSignedUrls(paths, 60 * 60);
  const urls: Record<string, string> = {};
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) urls[item.path] = item.signedUrl;
  }
  return urls;
}

export async function listShopPosts(): Promise<ShopPost[]> {
  const admin = createAdminClient();
  const { data: store, error: storeError } = await admin.from("stores").select("id").eq("slug", await storeSlug()).maybeSingle();
  if (storeError || !store) return [];
  const { data, error } = await admin
    .from("posts")
    .select("slug, title, excerpt, body, image_path")
    .eq("store_id", store.id)
    .eq("published", true)
    .order("created_at", { ascending: false });
  if (error) {
    if (/posts|schema cache|does not exist/i.test(error.message)) return [];
    throw new Error(error.message);
  }
  const urls = await signed((data ?? []).map((post) => post.image_path).filter((path): path is string => !!path));
  return (data ?? []).map((post) => ({
    slug: post.slug as string,
    title: post.title as string,
    excerpt: (post.excerpt as string | null) ?? null,
    body: post.body as string,
    imageUrl: post.image_path ? (urls[post.image_path as string] ?? null) : null,
  }));
}

export async function getShopPost(slug: string): Promise<ShopPost | null> {
  const wanted = slug.trim();
  if (!wanted) return null;
  const posts = await listShopPosts();
  return posts.find((post) => post.slug === wanted) ?? null;
}
