import { BlushHome } from "@/components/blush/home";
import { HomeLanding } from "@/components/store/home-landing";
import { ShopDown } from "@/components/store/shop-down";
import { deliveryTerms, listLiveSales, listStoreCategories, listStoreProducts, storefront } from "@/lib/server/store-catalog";
import { getStoreCollection } from "@/lib/server/store-content";
import { storeExtras, storeStyle } from "@/lib/server/store-extras";

export default async function ShopHome() {
  let products: Awaited<ReturnType<typeof listStoreProducts>> = [];
  let categories: Awaited<ReturnType<typeof listStoreCategories>> = [];
  try {
    [products, categories] = await Promise.all([listStoreProducts(), listStoreCategories()]);
  } catch (err) {
    return <ShopDown reason={err} />;
  }

  // The sales running now. The home page works without them, so a failure here only hides their banners.
  const [sales, delivery, shop] = await Promise.all([listLiveSales().catch(() => []), deliveryTerms(), storefront()]);
  if ((await storeStyle()) === "blush") return <BlushHome products={products} categories={categories} sales={sales} name={shop.name} />;
  const { home } = await storeExtras();
  const wanted = home.sections.some((section) => section.key === "collection" && section.on) && home.collection ? await getStoreCollection(home.collection) : null;
  const collection = wanted ? { slug: wanted.collection.slug, title: wanted.collection.title, products: wanted.products } : null;
  return <HomeLanding products={products} categories={categories} sales={sales} home={home} collection={collection} delivery={delivery} name={shop.name} />;
}
