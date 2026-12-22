import { BlushHome } from "@/components/blush/home";
import { HomeLanding } from "@/components/store/home-landing";
import { deliveryTerms, listLiveSales, listStoreCategories, listStoreProducts, storefront } from "@/lib/server/store-catalog";
import { getStoreCollection } from "@/lib/server/store-content";
import { storeExtras, storeStyle } from "@/lib/server/store-extras";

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

  // The sales running now. The home page works without them, so a failure here only hides their banners.
  const [sales, delivery, shop] = await Promise.all([listLiveSales().catch(() => []), deliveryTerms(), storefront()]);
  if ((await storeStyle()) === "blush") return <BlushHome products={products} categories={categories} sales={sales} name={shop.name} />;
  const { home } = await storeExtras();
  const wanted = home.sections.some((section) => section.key === "collection" && section.on) && home.collection ? await getStoreCollection(home.collection) : null;
  const collection = wanted ? { slug: wanted.collection.slug, title: wanted.collection.title, products: wanted.products } : null;
  return <HomeLanding products={products} categories={categories} sales={sales} home={home} collection={collection} delivery={delivery} name={shop.name} />;
}
