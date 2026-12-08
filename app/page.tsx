import { HomeLanding } from "@/components/store/home-landing";
import { listStoreCategories, listStoreProducts } from "@/lib/server/store-catalog";

export default async function ShopHome() {
  let products: Awaited<ReturnType<typeof listStoreProducts>> = [];
  let categories: Awaited<ReturnType<typeof listStoreCategories>> = [];
  try {
    [products, categories] = await Promise.all([listStoreProducts(), listStoreCategories()]);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not load the shop";
    return (
      <div className="mx-auto max-w-xl px-5 py-20">
        <h1 className="font-serif text-4xl tracking-tight">The marketplace is not connected yet.</h1>
        <p className="mt-4 text-sm leading-relaxed text-brand-ink/65">{message}</p>
        <p className="mt-3 text-sm leading-relaxed text-brand-ink/65">In the Supabase SQL editor, run supabase/migrations/20261207001000_store.sql, then npm run seed:market in the dashboard folder.</p>
      </div>
    );
  }

  return <HomeLanding products={products} categories={categories} />;
}
