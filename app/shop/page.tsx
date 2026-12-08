import Link from "next/link";

import { ProductCard } from "@/components/store/product-card";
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
    <div className="store-wrap py-10 md:py-14">
      <div>
        <p className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">Shop</p>
        <h1 className="mt-2 font-serif text-5xl tracking-tight md:text-6xl">{title}</h1>
        <p className="mt-3 text-sm text-brand-ink/50">{products.length} {products.length === 1 ? "piece" : "pieces"}</p>
      </div>

      <div className="mt-8 grid items-start gap-8 md:grid-cols-[240px_1fr]">
        <ShopFilters
          key={`${q}|${category}|${sort}|${minText}|${maxText}|${inStock}`}
          categories={categories}
          values={{ q, categories: picked, sort, min: minText, max: maxText, inStock }}
        />
        <div>
          {products.length === 0 ? (
            <p className="text-sm text-brand-ink/60">Nothing matches. <Link href="/shop" className="underline">Clear the filters</Link>.</p>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 min-[1600px]:grid-cols-4 min-[2200px]:grid-cols-5">
              {products.map((product) => (
                <ProductCard key={product.code} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
