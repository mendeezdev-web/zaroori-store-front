import Link from "next/link";
import { SearchX } from "lucide-react";

import { BlushShop } from "@/components/blush/shop";
import { FreeDeliveryBar } from "@/components/store/free-delivery-bar";
import { ProductGrid } from "@/components/store/product-card";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ShopDown } from "@/components/store/shop-down";
import { ShopFilters } from "@/components/store/shop-filters";
import { deliveryTerms, listStoreCategories, listStoreProducts, storefront, type StoreProduct } from "@/lib/server/store-catalog";
import { storeStyle } from "@/lib/server/store-extras";
import { rupees as money } from "@/lib/store/money";
import { shopHref } from "@/lib/store/nav";
import { categoryOrder, isSetCategory, priceSteps, rangeHref, rangeOf, RANGES, stepHref, type RangeKey } from "@/lib/store/ranges";
import { cn } from "@/lib/utils";

export const metadata = { title: "Shop" };

const SORTS = new Set(["name", "newest", "price-asc", "price-desc"]);

/** Cards per category on the whole-shop view, and per step in a narrowed one, so a phone does not load everything at once. */
const PER_CATEGORY = 10;
const PER_PAGE = 40;

function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function rupees(value: string): number | undefined {
  if (!value) return undefined;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : undefined;
}

function Chip({ href, on, children }: { href: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={on ? "true" : undefined}
      className={cn(buttonVariants({ variant: on ? "default" : "chip" }), "text-[13px] font-bold")}
    >
      {children}
    </Link>
  );
}

/** One category's heading with its count, then its products. */
function CategoryBlock({ name, products }: { name: string; products: StoreProduct[] }) {
  return (
    <section className="mt-8">
      <h3 className="flex items-baseline gap-1.5 font-serif text-xl">
        {name} <span className="font-sans text-xs font-normal tracking-normal text-brand-ink/55 tabular-nums">{products.length}</span>
      </h3>
      <ProductGrid products={products.slice(0, PER_CATEGORY)} className="mt-4" />
      {products.length > PER_CATEGORY && (
        <Link href={shopHref({ category: name })} className="mt-4 inline-block text-sm font-bold underline decoration-[1.5px] underline-offset-4">{`See all ${products.length} in ${name}`}</Link>
      )}
    </section>
  );
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<Record<"category" | "q" | "sort" | "min" | "max" | "stock" | "range" | "best" | "page", string | string[] | undefined>> }) {
  const params = await searchParams;
  if ((await storeStyle()) === "blush") return <BlushShop params={params} />;
  const q = one(params.q);
  const category = one(params.category);
  const sortParam = one(params.sort);
  const sort = SORTS.has(sortParam) ? sortParam : "name";
  const minText = one(params.min);
  const maxText = one(params.max);
  const min = rupees(minText);
  const max = rupees(maxText);
  const inStock = one(params.stock) === "1";
  const best = one(params.best) === "1";
  const range = RANGES.find((item) => item.key === (one(params.range) as RangeKey)) ?? null;
  const picked = category.split(",").map((name) => name.trim()).filter(Boolean);

  let found: StoreProduct[] = [];
  let everything: StoreProduct[] = [];
  let categories: Awaited<ReturnType<typeof listStoreCategories>> = [];
  try {
    [found, everything, categories] = await Promise.all([
      listStoreProducts({ category: category || undefined, q: q || undefined, sort, min, max, inStock }),
      listStoreProducts(),
      listStoreCategories(),
    ]);
  } catch (err) {
    return <ShopDown reason={err} />;
  }
  const [delivery, shop] = await Promise.all([deliveryTerms(), storefront()]);

  const products = found
    .filter((product) => !range || (rangeOf(product.category) === range.key && !isSetCategory(product.category)))
    .filter((product) => !best || product.rank != null);
  if (best) products.sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
  const page = Math.min(Math.max(Math.floor(Number(one(params.page))) || 1, 1), 100);
  const more = new URLSearchParams(Object.entries(params).flatMap(([key, value]) => (one(value) && key !== "page" ? [[key, one(value)]] : [])));
  more.set("page", String(page + 1));

  const plain = everything.filter((product) => !isSetCategory(product.category));
  const steps = priceSteps(plain.map((product) => product.sell_price));
  const step = steps.find((item) => max === item.max && (min ?? 1) === item.min) ?? null;
  const hasBest = everything.some((product) => product.rank != null);
  const listed = categories.filter((item) => item.count > 0).sort((a, b) => Number(isSetCategory(a.name)) - Number(isSetCategory(b.name)) || categoryOrder(a.name, b.name));
  // The whole shelf, or one range of it, is laid out under its categories. Anything narrower is one plain grid.
  const grouped = !q && !category && min == null && max == null && !best && !inStock && sort === "name";
  const all = grouped && !range;

  const rangeTitle = (key: RangeKey) => `${shop.name} ${RANGES.find((item) => item.key === key)?.title ?? ""}`;
  const title = q ? `“${q}”` : picked.length === 1 ? picked[0] : best ? "Best sellers" : step ? money(step.price) : range ? rangeTitle(range.key) : "Shop all";
  const prices = steps.map((item) => money(item.price));
  const facts = [
    `${products.length} ${products.length === 1 ? "essential" : "essentials"}`,
    all && new Set(plain.map((product) => product.sell_price)).size <= 3 && prices.length > 1 ? `${prices.slice(0, -1).join(", ")} or ${prices.at(-1)}` : "",
    delivery?.freeOver ? `Free delivery from ${money(delivery.freeOver)}` : "",
  ].filter(Boolean);

  const groups = (range ? [range] : RANGES)
    .map((item) => ({
      key: item.key as string,
      title: rangeTitle(item.key),
      items: products.filter((product) => rangeOf(product.category) === item.key && !isSetCategory(product.category)),
    }))
    .concat(range ? [] : listed.filter((item) => isSetCategory(item.name)).map((item) => ({ key: item.name, title: item.name, items: products.filter((product) => product.category === item.name) })))
    .filter((group) => group.items.length > 0);

  return (
    <div className="store-wrap py-8 md:py-12">
      <h1 className="font-serif text-[2.5rem] leading-[1.05] break-words md:text-[3.25rem]">{title}</h1>
      <p className="mt-2 text-brand-ink/60">{facts.join(" · ")}</p>

      {delivery?.freeOver ? <FreeDeliveryBar freeOver={delivery.freeOver} /> : null}

      <nav aria-label="Narrow the shop" className="mt-6 flex flex-wrap items-center gap-2">
        <Chip href="/shop" on={all}>All {everything.length}</Chip>
        {steps.map((item) => <Chip key={item.price} href={stepHref(item)} on={step?.price === item.price}>{money(item.price)}</Chip>)}
        {hasBest && <Chip href="/shop?best=1" on={best}>Best sellers</Chip>}
        {RANGES.filter((item) => plain.some((product) => rangeOf(product.category) === item.key)).map((item) => <Chip key={item.key} href={rangeHref(item.key)} on={range?.key === item.key && grouped}>{rangeTitle(item.key)}</Chip>)}
        {listed.map((item) => <Chip key={item.name} href={shopHref({ category: item.name })} on={picked.length === 1 && picked[0] === item.name}>{item.name}</Chip>)}
        <ShopFilters
          key={`${q}|${category}|${sort}|${minText}|${maxText}|${inStock}`}
          categories={categories}
          values={{ q, categories: picked, sort, min: minText, max: maxText, inStock }}
        />
      </nav>

      {products.length === 0 ? (
        <Card className="mt-10 grid place-items-center px-6 py-16 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-brand-ink/5"><SearchX aria-hidden className="size-6 text-brand-ink/50" /></span>
          <p className="mt-4 font-serif text-2xl">Nothing matches.</p>
          <p className="mt-2 max-w-xs text-sm text-brand-ink/60">Try another word, or take a filter off.</p>
          <Link href="/shop" className={cn(buttonVariants({ variant: "stroke" }), "mt-6")}>Show everything</Link>
        </Card>
      ) : grouped ? (
        groups.map((group) => {
          const names = [...new Set(group.items.map((product) => product.category))].sort(categoryOrder);
          return (
            <section key={group.key} className="mt-12 first-of-type:mt-10">
              <h2 className="flex items-baseline gap-3 border-b-[1.5px] border-brand-ink pb-3 font-serif text-[1.75rem] leading-tight md:text-[2.25rem]">
                {group.title} <span className="font-sans text-sm font-normal tracking-normal text-brand-ink/55">{group.items.length} {group.items.length === 1 ? "item" : "items"}</span>
              </h2>
              {names.map((name) => <CategoryBlock key={name} name={name} products={group.items.filter((product) => product.category === name)} />)}
            </section>
          );
        })
      ) : (
        <>
          <ProductGrid products={products.slice(0, page * PER_PAGE)} numbered={best} className="mt-10" />
          {products.length > page * PER_PAGE && (
            <div className="mt-10 text-center">
              <Link href={`/shop?${more.toString()}`} scroll={false} className={buttonVariants({ variant: "stroke" })}>Show more</Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
