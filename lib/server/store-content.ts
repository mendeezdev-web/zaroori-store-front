import "server-only";

import { cache } from "react";

import { createAdminClient } from "@/lib/server/admin";
import { currentStoreId, listStoreProducts, storeSlug, type StoreProduct } from "@/lib/server/store-catalog";
import { readMenu, type MenuItem } from "@/lib/store/content";

export type PolicyKey = "delivery" | "returns" | "privacy" | "terms";

export type StoreDetails = {
  seoTitle: string | null;
  seoDescription: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  address: string | null;
  policies: Partial<Record<PolicyKey, string>>;
};

const EMPTY: StoreDetails = { seoTitle: null, seoDescription: null, contactEmail: null, contactPhone: null, address: null, policies: {} };

/** Contact details, search listing and policy text set in the dashboard. Empty until the commerce update is run. */
export const storeDetails = cache(async (): Promise<StoreDetails> => {
  try {
    const { data, error } = await createAdminClient()
      .from("stores")
      .select("seo_title, seo_description, contact_email, contact_phone, address, policies")
      .eq("slug", await storeSlug())
      .maybeSingle();
    if (error || !data) return EMPTY;
    const saved = (data.policies ?? {}) as Record<string, unknown>;
    const policies: StoreDetails["policies"] = {};
    for (const key of ["delivery", "returns", "privacy", "terms"] as const) {
      const text = saved[key];
      if (typeof text === "string" && text.trim()) policies[key] = text;
    }
    return {
      seoTitle: (data.seo_title as string | null) || null,
      seoDescription: (data.seo_description as string | null) || null,
      contactEmail: (data.contact_email as string | null) || null,
      contactPhone: (data.contact_phone as string | null) || null,
      address: (data.address as string | null) || null,
      policies,
    };
  } catch {
    return EMPTY;
  }
});

export async function policyText(key: PolicyKey): Promise<string | null> {
  return (await storeDetails()).policies[key] ?? null;
}

/** Menus set in the dashboard. An empty list means "use the built-in links". */
export const storeMenus = cache(async (): Promise<{ main: MenuItem[]; footer: MenuItem[] }> => {
  try {
    const storeId = await currentStoreId();
    if (!storeId) return { main: [], footer: [] };
    const { data, error } = await createAdminClient().from("store_menus").select("handle, items").eq("store_id", storeId);
    if (error) return { main: [], footer: [] };
    const find = (handle: string) => readMenu(data?.find((row) => row.handle === handle)?.items);
    return { main: find("main"), footer: find("footer") };
  } catch {
    return { main: [], footer: [] };
  }
});

export type StorePage = { slug: string; title: string; body: string; seoDescription: string | null };

export async function getStorePage(slug: string): Promise<StorePage | null> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  try {
    const storeId = await currentStoreId();
    if (!storeId) return null;
    const { data, error } = await createAdminClient()
      .from("store_pages")
      .select("slug, title, body, seo_description")
      .eq("store_id", storeId)
      .eq("slug", slug)
      .eq("published", true)
      .maybeSingle();
    if (error || !data) return null;
    return { slug: data.slug as string, title: data.title as string, body: data.body as string, seoDescription: (data.seo_description as string | null) ?? null };
  } catch {
    return null;
  }
}

export type StoreCollection = { slug: string; title: string; description: string | null; count: number };

type CollectionRow = { id: string; slug: string; title: string; description: string | null; rule?: unknown };

async function collectionRows(): Promise<CollectionRow[]> {
  const storeId = await currentStoreId();
  if (!storeId) return [];
  const read = (columns: string) => createAdminClient().from("collections").select(columns).eq("store_id", storeId).eq("published", true).order("title");
  // The rule column arrives with the second database update.
  const full = await read("id, slug, title, description, rule");
  const { data, error } = full.error ? await read("id, slug, title, description") : full;
  return error ? [] : ((data ?? []) as unknown as CollectionRow[]);
}

/** Product codes of a collection that fills itself by a rule. */
async function ruleCodes(id: string): Promise<string[]> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("collection_skus", { p_collection: id });
  if (error || !Array.isArray(data) || data.length === 0) return [];
  const rows = (data as { sku_id: string; position: number }[]).sort((a, b) => a.position - b.position);
  const { data: skus } = await admin.from("skus").select("id, code").in("id", rows.map((row) => row.sku_id));
  const codeById = new Map((skus ?? []).map((sku) => [sku.id as string, sku.code as string]));
  return rows.flatMap((row) => codeById.get(row.sku_id) ?? []);
}

/** Product codes in each collection, in the order set in the dashboard. */
async function collectionCodes(rows: CollectionRow[]): Promise<Map<string, string[]>> {
  const byCollection = new Map<string, string[]>();
  const ruled = rows.filter((row) => row.rule != null);
  await Promise.all(ruled.map(async (row) => { byCollection.set(row.id, await ruleCodes(row.id)); }));
  const ids = rows.filter((row) => row.rule == null).map((row) => row.id);
  if (ids.length === 0) return byCollection;
  const { data, error } = await createAdminClient()
    .from("collection_items")
    .select("collection_id, position, sku:skus(code)")
    .in("collection_id", ids)
    .order("position");
  if (error) return byCollection;
  for (const row of data ?? []) {
    const sku = (Array.isArray(row.sku) ? row.sku[0] : row.sku) as { code?: string } | null;
    if (!sku?.code) continue;
    const list = byCollection.get(row.collection_id as string) ?? [];
    list.push(sku.code);
    byCollection.set(row.collection_id as string, list);
  }
  return byCollection;
}

export async function listStoreCollections(): Promise<StoreCollection[]> {
  try {
    const rows = await collectionRows();
    const [codes, products] = await Promise.all([collectionCodes(rows), listStoreProducts()]);
    const onSite = new Set(products.map((product) => product.code));
    return rows.map((row) => ({
      slug: row.slug,
      title: row.title,
      description: row.description,
      count: (codes.get(row.id) ?? []).filter((code) => onSite.has(code)).length,
    }));
  } catch {
    return [];
  }
}

export async function getStoreCollection(slug: string): Promise<{ collection: StoreCollection; products: StoreProduct[] } | null> {
  try {
    const row = (await collectionRows()).find((item) => item.slug === slug);
    if (!row) return null;
    const [codes, all] = await Promise.all([collectionCodes([row]), listStoreProducts()]);
    const byCode = new Map(all.map((product) => [product.code, product]));
    const products = (codes.get(row.id) ?? []).flatMap((code) => byCode.get(code) ?? []);
    return { collection: { slug: row.slug, title: row.title, description: row.description, count: products.length }, products };
  } catch {
    return null;
  }
}

export type ProductOption = { code: string; label: string; price: number; inStock: boolean; current: boolean };

/** Other versions of the same product (size, colour), set as options in the dashboard. Empty when there are none. */
export async function productOptions(code: string): Promise<ProductOption[]> {
  try {
    const admin = createAdminClient();
    const own = await admin.from("skus").select("variant_group").eq("code", code).maybeSingle();
    const group = own.data?.variant_group as string | null | undefined;
    if (own.error || !group) return [];
    const { data, error } = await admin.from("skus").select("code, variant_label").eq("variant_group", group).neq("status", "killed");
    if (error || !data || data.length < 2) return [];
    const byCode = new Map((await listStoreProducts()).map((product) => [product.code, product]));
    return data
      .flatMap((row) => {
        const product = byCode.get(row.code as string);
        if (!product) return [];
        return [{ code: product.code, label: ((row.variant_label as string | null) ?? "").trim() || product.name, price: product.sell_price, inStock: product.stock_qty > 0, current: product.code === code }];
      })
      .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  } catch {
    return [];
  }
}
