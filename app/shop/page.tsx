import Link from "next/link";
import { SearchX } from "lucide-react";

import { ProductGrid } from "@/components/store/product-card";
import { buttonVariants } from "@/components/ui/button";
import { ShopFilters } from "@/components/store/shop-filters";
import { listStoreCategories, listStoreProducts } from "@/lib/server/store-catalog";

export const metadata = { title: "Shop · Zaroori" };

const SORTS = new Set(["name", "price-asc", "price-desc"]);

function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function rupees(value: string): number | undefined {
  if (!value) return undefined;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : undefined;
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ category?: string | string[]; q?: string | string[]; sort?: string | string[]; min?: string | string[]; max?: string | string[]; stock?: string | string[] }> }) {
  const params = await searchParams;
  const q = one(params.q);
  const category = one(params.category);
  const sortParam = one(params.sort);
  const sort = SORTS.has(sortParam) ? sortParam : "name";
  const minText = one(params.min);
  const maxText = one(params.max);
  const min = rupees(minText);
  const max = rupees(maxText);
  const inStock = one(params.stock) === "1";
  const picked = category.split(",").map((name) => name.trim()).filter(Boolean);

  let products: Awaited<ReturnType<typeof listStoreProducts>> = [];
  let categories: Awaited<ReturnType<typeof listStoreCategories>> = [];
  try {
    [products, categories] = await Promise.all([
      listStoreProducts({ category: category || undefined, q: q || undefined, sort, min, max, inStock }),
      listStoreCategories(),
    ]);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not load the shop";
    return <p className="mx-auto max-w-xl px-5 py-20 text-sm">{message}. Run the store migration, then npm run seed:market.</p>;
  }

  const title = q ? `“${q}”` : picked.length === 1 ? picked[0] : "The range";

  return (
    <div className="store-wrap py-8 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-brand-ink/10 pb-6 md:pb-8">
        <div className="min-w-0">
          <p className="eyebrow">Shop</p>
          <h1 className="mt-2 font-serif text-4xl leading-[1.05] tracking-tight break-words md:text-6xl">{title}</h1>
        </div>
        <p className="pb-1 text-sm text-brand-ink/55 tabular-nums">{products.length} {products.length === 1 ? "piece" : "pieces"}</p>
      </div>

      <div className="mt-6 grid items-start gap-x-10 gap-y-6 md:mt-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-28">
        <ShopFilters
          key={`${q}|${category}|${sort}|${minText}|${maxText}|${inStock}`}
          categories={categories}
          values={{ q, categories: picked, sort, min: minText, max: maxText, inStock }}
        />
        </div>
        <div>
          {products.length === 0 ? (
            <div className="panel grid place-items-center px-6 py-16 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-brand-ink/5"><SearchX aria-hidden className="size-6 text-brand-ink/50" /></span>
              <p className="mt-4 font-serif text-2xl tracking-tight">Nothing matches.</p>
              <p className="mt-2 max-w-xs text-sm text-brand-ink/60">Try another word, or take a filter off.</p>
              <Link href="/shop" className={`${buttonVariants({ variant: "outline" })} mt-6`}>Clear the filters</Link>
            </div>
          ) : (
            <ProductGrid products={products} className="lg:grid-cols-3 min-[1600px]:grid-cols-4 min-[2200px]:grid-cols-5" />
          )}
        </div>
      </div>
    </div>
  );
}
