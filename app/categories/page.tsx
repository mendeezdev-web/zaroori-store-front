import Link from "next/link";

import { listStoreCategories, listStoreProducts } from "@/lib/server/store-catalog";
import { CATEGORY_PHOTO } from "@/lib/store/category-photos";
import { shopHref } from "@/lib/store/nav";

export const metadata = { title: "Categories · Zaroori" };

export default async function CategoriesPage() {
  let categories: Awaited<ReturnType<typeof listStoreCategories>> = [];
  let products: Awaited<ReturnType<typeof listStoreProducts>> = [];
  try {
    [categories, products] = await Promise.all([listStoreCategories(), listStoreProducts()]);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not load categories";
    return <p className="mx-auto max-w-xl px-5 py-20 text-sm">{message}. Run the store migration, then refresh.</p>;
  }

  return (
    <div className="store-wrap py-10 md:py-14">
      <p className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">Shop</p>
      <h1 className="mt-2 font-serif text-5xl tracking-tight md:text-6xl">Departments</h1>
      <p className="mt-3 text-sm text-brand-ink/50">
        {categories.length} {categories.length === 1 ? "department" : "departments"}
      </p>

      {categories.length === 0 ? (
        <p className="mt-8 text-sm text-brand-ink/60">
          No departments yet. <Link href="/shop" className="underline">Open the shop</Link>.
        </p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {categories.map((category) => {
            const photo = CATEGORY_PHOTO[category.name] ?? products.find((product) => product.category === category.name)?.image_url;
            return (
              <Link key={category.name} href={shopHref({ category: category.name })} className="group relative min-h-56 overflow-hidden rounded-[1.4rem] sm:min-h-72">
                {photo ? (
                  <img src={photo} alt="" className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105" />
                ) : (
                  <span className="absolute inset-0 bg-brand-paper" />
                )}
                <span className="absolute inset-0 bg-gradient-to-t from-brand-ink/75 via-brand-ink/10 to-transparent" />
                <span className="relative flex min-h-56 flex-col justify-end p-4 text-white sm:min-h-72 sm:p-5">
                  <span className="font-serif text-3xl tracking-tight">{category.name}</span>
                  <span className="mt-1 text-sm text-white/75">{category.count} {category.count === 1 ? "product" : "products"}</span>
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
