import { LayoutGrid } from "lucide-react";
import Link from "next/link";

import { BlushCategories } from "@/components/blush/categories";
import { EmptyState, PageIntro } from "@/components/store/page-intro";
import { listStoreCategories, listStoreProducts } from "@/lib/server/store-catalog";
import { storeStyle } from "@/lib/server/store-extras";
import { CATEGORY_PHOTO } from "@/lib/store/category-photos";
import { shopHref } from "@/lib/store/nav";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  let categories: Awaited<ReturnType<typeof listStoreCategories>> = [];
  let products: Awaited<ReturnType<typeof listStoreProducts>> = [];
  try {
    [categories, products] = await Promise.all([listStoreCategories(), listStoreProducts()]);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not load categories";
    return <p className="mx-auto max-w-xl px-5 py-20 text-sm">{message}. Run the store migration, then refresh.</p>;
  }

  if ((await storeStyle()) === "blush") {
    const ready: Record<string, number> = {};
    for (const product of products) if (product.stock_qty > 0) ready[product.category] = (ready[product.category] ?? 0) + 1;
    return <BlushCategories categories={categories} ready={ready} />;
  }

  return (
    <div className="store-wrap py-10 md:py-16">
      <PageIntro eyebrow="Shop" title="Departments">
        <p className="mt-4 text-sm text-brand-ink/55">
          {categories.length} {categories.length === 1 ? "department" : "departments"}
        </p>
      </PageIntro>

      {categories.length === 0 ? (
        <EmptyState icon={<LayoutGrid />} action="Open the shop" className="mt-10 md:mt-14">
          No departments yet.
        </EmptyState>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:mt-12 lg:grid-cols-4 min-[2200px]:grid-cols-6">
          {categories.map((category) => {
            const photo = CATEGORY_PHOTO[category.name] ?? products.find((product) => product.category === category.name)?.image_url;
            return (
              <Link
                key={category.name}
                href={shopHref({ category: category.name })}
                className="group relative block aspect-[4/5] overflow-hidden rounded-3xl bg-brand-ink/20 ring-1 ring-brand-ink/8 outline-none focus-visible:ring-3 focus-visible:ring-ring/25 sm:aspect-[3/4]"
              >
                {photo && <img src={photo} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition duration-700 ease-out group-hover:scale-105" />}
                <span className="absolute inset-0 bg-gradient-to-t from-brand-ink/80 via-brand-ink/15 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 flex flex-col p-4 text-white sm:p-6">
                  <span className="font-serif text-2xl leading-tight tracking-tight break-words sm:text-3xl">{category.name}</span>
                  <span className="mt-1 text-[13px] text-white/75 sm:text-sm">{category.count} {category.count === 1 ? "product" : "products"}</span>
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
