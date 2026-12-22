import "server-only";

import { cache } from "react";

import { createAdminClient } from "@/lib/server/admin";
import { currentStoreId, storeSlug } from "@/lib/server/store-catalog";
import { SKU_PHOTO_BUCKET } from "@/lib/sku-photo";
import { readHome, readPixels, readTheme, type HomeConfig, type Pixels, type StoreStyle, type Theme } from "@/lib/store/extras";

export type StoreExtras = { home: HomeConfig; theme: Theme; pixels: Pixels; instructions: Record<string, string> };

/** The second currency shown beside rupee prices, if the store set one. Null until the fifth database update is run. */
export const secondCurrency = cache(async (): Promise<{ code: string; rate: number } | null> => {
  try {
    const { data, error } = await createAdminClient().from("stores").select("display_currency, display_rate").eq("slug", await storeSlug()).maybeSingle();
    const code = data?.display_currency as string | null | undefined;
    const rate = Number(data?.display_rate ?? 0);
    return error || !code || !/^[A-Z]{3}$/.test(code) || !(rate > 0) ? null : { code, rate };
  } catch {
    return null;
  }
});

/** Home page layout, colours, pixels and payment instructions set in the dashboard. Built-in values until the second database update is run. */
export const storeExtras = cache(async (): Promise<StoreExtras> => {
  const fallback: StoreExtras = { home: readHome(null), theme: readTheme(null), pixels: readPixels(null), instructions: {} };
  try {
    const { data, error } = await createAdminClient().from("stores").select("home, theme, pixels, payment_instructions").eq("slug", await storeSlug()).maybeSingle();
    if (error || !data) return fallback;
    const raw = (data.payment_instructions && typeof data.payment_instructions === "object" ? data.payment_instructions : {}) as Record<string, unknown>;
    const instructions: Record<string, string> = {};
    for (const [key, value] of Object.entries(raw)) if (typeof value === "string" && value.trim()) instructions[key] = value;
    return { home: readHome(data.home), theme: readTheme(data.theme), pixels: readPixels(data.pixels), instructions };
  } catch {
    return fallback;
  }
});

/**
 * Which layout family this store uses. Set in the store's theme (the dashboard keeps it when colours change);
 * STORE_STYLE is the fallback for a website that has not got its store row set up yet.
 */
export const storeStyle = cache(async (): Promise<StoreStyle> => {
  const { theme } = await storeExtras();
  if (theme.style) return theme.style;
  return process.env.STORE_STYLE?.trim().toLowerCase() === "blush" ? "blush" : "";
});

export type ProductExtras = { description: string | null; seoTitle: string | null; seoDescription: string | null; photos: string[] };

/** The description, search listing and extra photos of one product. Empty until the second database update is run. */
export const productExtras = cache(async (code: string): Promise<ProductExtras> => {
  const empty: ProductExtras = { description: null, seoTitle: null, seoDescription: null, photos: [] };
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.from("skus").select("id, description, seo_title, seo_description").eq("code", code).maybeSingle();
    if (error || !data) return empty;
    const { data: rows } = await admin.from("sku_photos").select("path").eq("sku_id", data.id).order("position");
    let photos: string[] = [];
    const paths = (rows ?? []).map((row) => row.path as string);
    if (paths.length > 0) {
      const { data: signed } = await admin.storage.from(SKU_PHOTO_BUCKET).createSignedUrls(paths, 60 * 60);
      const byPath = new Map((signed ?? []).map((item) => [item.path, item.signedUrl]));
      photos = paths.flatMap((path) => byPath.get(path) ?? []);
    }
    return {
      description: (data.description as string | null)?.trim() || null,
      seoTitle: (data.seo_title as string | null)?.trim() || null,
      seoDescription: (data.seo_description as string | null)?.trim() || null,
      photos,
    };
  } catch {
    return empty;
  }
});

export type Review = { name: string; rating: number; body: string | null; on: string };

/** Reviews the store has approved, newest first. */
export async function productReviews(code: string): Promise<{ average: number; count: number; reviews: Review[] }> {
  const none = { average: 0, count: 0, reviews: [] };
  try {
    const admin = createAdminClient();
    const storeId = await currentStoreId();
    if (!storeId) return none;
    const sku = await admin.from("skus").select("id").eq("code", code).maybeSingle();
    if (sku.error || !sku.data) return none;
    const { data, error } = await admin
      .from("product_reviews")
      .select("name, rating, body, created_at")
      .eq("store_id", storeId)
      .eq("sku_id", sku.data.id)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error || !data || data.length === 0) return none;
    const reviews = data.map((row) => ({
      name: row.name as string,
      rating: Number(row.rating),
      body: (row.body as string | null) ?? null,
      on: new Date(row.created_at as string).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" }),
    }));
    return { average: reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length, count: reviews.length, reviews };
  } catch {
    return none;
  }
}
