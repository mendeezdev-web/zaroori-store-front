import "server-only";

import { cache } from "react";
import { existsSync } from "node:fs";
import path from "node:path";

import { shopName } from "@/lib/store/money";
import { searchProducts } from "@/lib/store/search";
import { createAdminClient } from "@/lib/server/admin";
import { SKU_PHOTO_BUCKET } from "@/lib/sku-photo";
import { sharedDomain, storeSlug } from "@/lib/server/which-store";

const BANNER = "Plain prices. Useful goods. For Pakistani homes.";

export type StoreProduct = {
  code: string;
  name: string;
  category: string;
  /** Price the customer pays. A live sale replaces the shelf price when it is lower. */
  sell_price: number;
  /** Shelf price while a sale is cheaper. Null when the product is not discounted. */
  compare_at: number | null;
  /** Live sale whose price is the one charged, when that price is below the shelf price. */
  sale_slug: string | null;
  /** Every live sale this product is attached to. */
  sale_slugs: string[];
  stock_qty: number;
  image_url: string | null;
  /** When it was added to the catalog, for "newest first". */
  added_at?: string | null;
  /** Added to the catalog in the last 30 days. */
  is_new: boolean;
  /** Place among the store's ten best sellers of the last 30 days, 1 first. Null outside the ten, or when too little has sold to rank. */
  rank: number | null;
};

export type StoreSale = {
  slug: string;
  title: string;
  blurb: string | null;
  ends_at: string;
};

export type StoreCategory = { name: string; count: number };

const CAP = 1000;

type Row = {
  code: string;
  name: string;
  category: string | null;
  sell_price: number | string;
  stock_qty: number | string;
  image_path: string | null;
  id?: string;
  created_at?: string | null;
};

export async function currentStoreId(): Promise<string | null> {
  const admin = createAdminClient();
  const { data, error } = await admin.from("stores").select("id").eq("slug", await storeSlug()).maybeSingle();
  if (error) {
    if (/stores|schema cache|does not exist/i.test(error.message)) return null;
    throw new Error(error.message);
  }
  return (data?.id as string) ?? null;
}

async function activeRows(): Promise<Row[]> {
  const admin = createAdminClient();
  const storeId = await currentStoreId();
  // Before the stores migration, the site still shows the whole catalog.
  let query = admin.from("skus").select("id, code, name, category, sell_price, stock_qty, image_path, created_at").neq("status", "killed").order("name").limit(CAP);
  if (storeId) {
    const { data: listings, error: listingError } = await admin.from("store_listings").select("sku_id").eq("store_id", storeId);
    if (listingError) {
      if (!/store_listings|schema cache|does not exist/i.test(listingError.message)) throw new Error(listingError.message);
    } else {
      const ids = (listings ?? []).map((row) => row.sku_id as string);
      if (ids.length === 0) return [];
      query = admin.from("skus").select("id, code, name, category, sell_price, stock_qty, image_path, created_at").in("id", ids).neq("status", "killed").order("name").limit(CAP);
    }
  }
  let { data, error } = await query;
  if (error && /stock_qty|listed/.test(error.message)) {
    const plain = await admin
      .from("skus")
      .select("id, code, name, category, sell_price, image_path, created_at")
      .neq("status", "killed")
      .order("name")
      .limit(CAP);
    if (plain.error) throw new Error(plain.error.message);
    data = (plain.data ?? []).map((row) => ({ ...row, stock_qty: 0 })) as typeof data;
    error = null;
  }
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as Row[];
  const paths = rows.map((r) => r.image_path).filter((p): p is string => !!p);
  const uploads = photoUrls(paths);
  return rows.map((r) => {
    const uploaded = r.image_path ? (uploads[r.image_path] ?? null) : null;
    return { ...r, image_path: bundledImage(r.code) ?? uploaded };
  });
}

function bundledImage(code: string): string | null {
  const file = `${code.toLowerCase()}.jpg`;
  return existsSync(path.join(process.cwd(), "public", "products", file)) ? `/products/${file}` : null;
}

/**
 * The photo bucket is public, so a photo keeps one address: a phone can reuse what it has downloaded,
 * and a link shared on WhatsApp or Facebook still shows the picture later.
 */
export function photoUrls(paths: string[]): Record<string, string> {
  if (paths.length === 0) return {};
  const bucket = createAdminClient().storage.from(SKU_PHOTO_BUCKET);
  return Object.fromEntries(paths.map((file) => [file, bucket.getPublicUrl(file).data.publicUrl]));
}

type Offer = { price: number; slug: string; slugs: string[] };

async function liveOffers(): Promise<Map<string, Offer>> {
  try {
    const admin = createAdminClient();
    const now = new Date().toISOString();
    const storeId = await currentStoreId();
    let salesQuery = admin.from("sales").select("id, slug").lte("starts_at", now).gt("ends_at", now);
    if (storeId) salesQuery = salesQuery.eq("store_id", storeId);
    const { data: sales, error } = await salesQuery;
    if (error || !sales?.length) return new Map();
    const slugById = new Map(sales.map((sale) => [sale.id as string, sale.slug as string]));
    const { data: items, error: itemError } = await admin
      .from("sale_items")
      .select("sale_id, sale_price, sku_id")
      .in("sale_id", [...slugById.keys()]);
    if (itemError || !items?.length) return new Map();
    const skuIds = [...new Set(items.map((item) => item.sku_id as string))];
    const { data: skus } = await admin.from("skus").select("id, code").in("id", skuIds);
    const codeById = new Map((skus ?? []).map((sku) => [sku.id as string, sku.code as string]));
    const offers = new Map<string, Offer>();
    for (const item of items) {
      const code = codeById.get(item.sku_id as string);
      const slug = slugById.get(item.sale_id as string);
      if (!code || !slug) continue;
      const price = Number(item.sale_price);
      const current = offers.get(code);
      if (!current) offers.set(code, { price, slug, slugs: [slug] });
      else {
        current.slugs.push(slug);
        if (price < current.price) {
          current.price = price;
          current.slug = slug;
        }
      }
    }
    return offers;
  } catch {
    return new Map();
  }
}

const NEW_FOR_DAYS = 30;
const RANKED = 10;
/** Fewer best sellers than this is not a list worth numbering. */
const RANK_FLOOR = 5;

/** Units sold per product over the last 30 days, as places 1 to 10. Empty when too few products have sold. */
async function sellerRanks(): Promise<Map<string, number>> {
  const ranks = new Map<string, number>();
  try {
    const storeId = await currentStoreId();
    if (!storeId) return ranks;
    const since = new Date(Date.now() - NEW_FOR_DAYS * 86_400_000).toISOString();
    const { data, error } = await createAdminClient()
      .from("order_items")
      .select("sku_id, qty, orders!inner(store_id, status, created_at)")
      .eq("orders.store_id", storeId)
      .neq("orders.status", "cancelled")
      .gte("orders.created_at", since)
      .limit(5000);
    if (error || !data) return ranks;
    const sold = new Map<string, number>();
    for (const item of data) {
      if (!item.sku_id) continue;
      sold.set(item.sku_id as string, (sold.get(item.sku_id as string) ?? 0) + Number(item.qty));
    }
    if (sold.size < RANK_FLOOR) return ranks;
    [...sold.entries()].sort((a, b) => b[1] - a[1]).slice(0, RANKED).forEach(([id], index) => ranks.set(id, index + 1));
  } catch {
    // No orders table yet, or no orders: nothing is ranked.
  }
  return ranks;
}

function toProduct(row: Row, offer?: Offer, rank: number | null = null): StoreProduct {
  const shelf = Number(row.sell_price);
  const onSale = offer != null && offer.price > 0 && offer.price < shelf;
  return {
    code: row.code,
    name: shopName(row.name),
    category: row.category?.trim() || "Home",
    sell_price: onSale ? offer.price : shelf,
    compare_at: onSale ? shelf : null,
    sale_slug: onSale ? offer.slug : null,
    sale_slugs: offer?.slugs ?? [],
    stock_qty: Number(row.stock_qty),
    image_url: row.image_path,
    added_at: row.created_at ?? null,
    is_new: row.created_at != null && Date.now() - new Date(row.created_at).getTime() < NEW_FOR_DAYS * 86_400_000,
    rank,
  };
}

// One read of the shelf per page: the header, the page and its sections all ask for it.
const loadProducts = cache(async (): Promise<StoreProduct[]> => {
  const [rows, offers, ranks] = await Promise.all([activeRows(), liveOffers(), sellerRanks()]);
  return rows.map((row) => toProduct(row, offers.get(row.code), (row.id && ranks.get(row.id)) || null));
});

export async function listStoreProducts(opts: { category?: string; q?: string; limit?: number; sort?: string; min?: number; max?: number; inStock?: boolean } = {}): Promise<StoreProduct[]> {
  const categories = (opts.category ?? "").split(",").map((name) => name.trim()).filter(Boolean);
  const limit = Math.min(Math.max(opts.limit ?? CAP, 1), CAP);
  const rows = await loadProducts();
  const list = searchProducts(rows, opts.q ?? "")
    .filter((p) => categories.length === 0 || categories.includes(p.category))
    .filter((p) => opts.min == null || p.sell_price >= opts.min)
    .filter((p) => opts.max == null || p.sell_price <= opts.max)
    .filter((p) => !opts.inStock || p.stock_qty > 0);
  if (opts.sort === "price-asc") list.sort((a, b) => a.sell_price - b.sell_price);
  else if (opts.sort === "price-desc") list.sort((a, b) => b.sell_price - a.sell_price);
  else if (opts.sort === "newest") list.sort((a, b) => (b.added_at ?? "").localeCompare(a.added_at ?? "") || a.name.localeCompare(b.name));
  else list.sort((a, b) => a.name.localeCompare(b.name));
  return list.slice(0, limit);
}

export async function listStoreCategories(): Promise<StoreCategory[]> {
  const counts = new Map<string, number>();
  for (const p of await listStoreProducts({ limit: CAP })) {
    counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  }
  const names = new Set(counts.keys());
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.from("categories").select("name");
    if (!error) for (const row of data ?? []) names.add(row.name);
  } catch {
    // The categories table is created by 20261207001200. Product categories still show.
  }
  return [...names].map((name) => ({ name, count: counts.get(name) ?? 0 })).sort((a, b) => a.name.localeCompare(b.name));
}

// Which store a request is for lives in which-store.ts. Exported from here too because most callers already import it from this file.
export { storeSlug };

export async function storefront(): Promise<{ name: string; announcement: string }> {
  const slug = await storeSlug();
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.from("stores").select("name, announcement").eq("slug", slug).maybeSingle();
    if (!error && data?.announcement) return { name: data.name, announcement: data.announcement };
    // With stores sharing one website, an address with no store behind it must not borrow the old single-store banner.
    if (!error && !data && sharedDomain()) return { name: "", announcement: "" };
    const legacy = await admin.from("store_settings").select("announcement").eq("id", 1).maybeSingle();
    if (!legacy.error && legacy.data?.announcement) return { name: "Zaroori", announcement: legacy.data.announcement };
  } catch {
    // The stores table is created by 20261209001600. The old banner still works.
  }
  return { name: "Zaroori", announcement: BANNER };
}

export type DeliveryTerms = { fee: number; freeOver: number | null };

/** The store's delivery charge outside its named cities, and the order value from which delivery is free. Null when no charge is set. */
export async function deliveryTerms(): Promise<DeliveryTerms | null> {
  try {
    const storeId = await currentStoreId();
    if (!storeId) return null;
    const { data, error } = await createAdminClient().from("shipping_rates").select("*").eq("store_id", storeId).is("city", null);
    if (error || !data?.length) return null;
    const rows = data.map((row) => ({ fee: Number(row.fee), freeOver: row.free_over == null ? null : Number(row.free_over), from: Number(row.min_subtotal ?? 0) })).sort((a, b) => a.from - b.from);
    const base = rows[0];
    // Free from the base charge's own limit, or from the first higher band that costs nothing.
    const limits = [base.freeOver, ...rows.filter((row) => row.from > 0 && row.fee === 0).map((row) => row.from)].filter((limit): limit is number => limit != null && limit > 0);
    return { fee: base.fee, freeOver: base.fee === 0 ? 0 : limits.length ? Math.min(...limits) : null };
  } catch {
    return null;
  }
}

export async function getStoreProduct(code: string): Promise<StoreProduct | null> {
  const wanted = code.trim();
  if (!wanted) return null;
  const rows = await loadProducts();
  return rows.find((p) => p.code === wanted) ?? null;
}

export async function listLiveSales(): Promise<StoreSale[]> {
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const storeId = await currentStoreId();
  let salesQuery = admin.from("sales").select("slug, title, blurb, ends_at").lte("starts_at", now).gt("ends_at", now).order("ends_at");
  if (storeId) salesQuery = salesQuery.eq("store_id", storeId);
  const { data, error } = await salesQuery;
  if (error) {
    if (/sales|schema cache|does not exist/i.test(error.message)) return [];
    throw new Error(error.message);
  }
  return (data ?? []).map((row) => ({
    slug: row.slug as string,
    title: row.title as string,
    blurb: (row.blurb as string | null) ?? null,
    ends_at: row.ends_at as string,
  }));
}

export async function getLiveSale(slug: string): Promise<{ sale: StoreSale; products: StoreProduct[] } | null> {
  const wanted = slug.trim();
  if (!wanted) return null;
  const sales = await listLiveSales();
  const sale = sales.find((row) => row.slug === wanted);
  if (!sale) return null;
  const products = (await loadProducts()).filter((product) => product.sale_slugs.includes(wanted));
  return { sale, products };
}
