import Link from "next/link";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";

import { DeptGlyph } from "@/components/blush/art";
import { BlushGrid } from "@/components/blush/card";
import { BlushSort } from "@/components/blush/sort";
import { FreeDeliveryBar } from "@/components/store/free-delivery-bar";
import { ShopFilters } from "@/components/store/shop-filters";
import { deliveryTerms, listStoreCategories, listStoreProducts, type StoreProduct } from "@/lib/server/store-catalog";
import { deptOf, deptOrder, PRICE_BANDS } from "@/lib/store/blush";
import { cn } from "@/lib/utils";

const PER_PAGE = 24;
const SORTS = new Set(["name", "price-asc", "price-desc"]);

type Params = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function amount(value: string): number | undefined {
  if (!value) return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function link(current: Record<string, string>, change: Record<string, string | null>): string {
  const params = new URLSearchParams(current);
  for (const [key, value] of Object.entries(change)) {
    if (value == null || value === "") params.delete(key);
    else params.set(key, value);
  }
  const query = params.toString();
  return query ? `/shop?${query}` : "/shop";
}

const side = "flex items-center gap-2.5 rounded-2xl px-3 py-2 text-[13px] font-bold transition-all duration-200 hover:bg-white hover:shadow-sm";

/** The shop page of a blush store. */
export async function BlushShop({ params }: { params: Params }) {
  const q = one(params.q);
  const category = one(params.category);
  const sortParam = one(params.sort);
  const sort = SORTS.has(sortParam) ? sortParam : "";
  const minText = one(params.min);
  const maxText = one(params.max);
  const inStock = one(params.stock) === "1";
  const page = Math.max(1, Math.floor(Number(one(params.page))) || 1);
  const picked = category.split(",").map((name) => name.trim()).filter(Boolean);

  let found: StoreProduct[];
  let everything: StoreProduct[];
  let categories: Awaited<ReturnType<typeof listStoreCategories>>;
  try {
    [found, everything, categories] = await Promise.all([
      listStoreProducts({ category: category || undefined, q: q || undefined, sort: sort || "name", min: amount(minText), max: amount(maxText), inStock }),
      listStoreProducts(),
      listStoreCategories(),
    ]);
  } catch (err) {
    return <p className="mx-auto max-w-xl px-5 py-20 text-sm">{err instanceof Error ? err.message : "Could not load the shop"}.</p>;
  }
  const delivery = await deliveryTerms();

  // "Featured" puts what can be ordered now ahead of what is still on its way.
  const products = sort ? found : [...found.filter((p) => p.stock_qty > 0), ...found.filter((p) => p.stock_qty < 1)];
  const pages = Math.max(1, Math.ceil(products.length / PER_PAGE));
  const at = Math.min(page, pages);
  const shown = products.slice((at - 1) * PER_PAGE, at * PER_PAGE);

  const current: Record<string, string> = {};
  for (const [key, value] of Object.entries({ q, category, sort, min: minText, max: maxText, stock: inStock ? "1" : "" })) if (value) current[key] = value;

  const listed = categories.filter((item) => item.count > 0).sort((a, b) => deptOrder(a.name, b.name));
  const single = picked.length === 1 ? picked[0] : null;
  const meta = single ? deptOf(single) : null;
  const title = q ? `Results for “${q}”` : single ?? "All pretty things";
  const filtered = Boolean(q || category || minText || maxText || inStock);
  const band = PRICE_BANDS.find((item) => String(item.min ?? "") === minText && String(item.max ?? "") === maxText) ?? null;

  return (
    <div>
      <section className="relative overflow-hidden" style={{ background: `linear-gradient(120deg, ${meta?.tone ?? "var(--color-bl-candy)"}, color-mix(in oklab, ${meta?.tone ?? "var(--color-bl-candy)"} 55%, #fff))` }}>
        <span aria-hidden className="bl-blob absolute -top-20 -right-16 size-72 bg-white/45" />
        <span aria-hidden className="bl-sparkle bl-twinkle absolute top-8 right-[22%] text-2xl" style={{ color: meta?.deep ?? "var(--color-brand-yellow)" }} />
        <span aria-hidden className="bl-sparkle bl-twinkle absolute bottom-6 left-[44%] text-lg" style={{ color: meta?.deep ?? "var(--color-brand-yellow)", animationDelay: "1s" }} />
        <div className="store-wrap relative py-8 md:py-12">
          <nav aria-label="Breadcrumb" className="bl-in flex items-center gap-1.5 text-[13px] font-bold text-brand-ink/60">
            <Link href="/" className="hover:text-bl-berry">Home</Link><ChevronRight aria-hidden className="size-3.5" />
            <Link href="/shop" className={single ? "hover:text-bl-berry" : "text-brand-ink"}>Shop</Link>
            {single && <><ChevronRight aria-hidden className="size-3.5" /><span className="text-brand-ink">{single}</span></>}
          </nav>
          <div className="mt-3 flex items-center gap-4">
            {meta && single && <span className="bl-pop grid size-14 shrink-0 place-items-center rounded-full bg-white shadow-md md:size-16" style={{ color: meta.deep }}><DeptGlyph category={single} className="size-7 md:size-8" strokeWidth={1.7} /></span>}
            <div>
              <h1 className="bl-in font-serif text-[2.2rem] leading-[1.02] break-words md:text-[3.2rem]" style={{ "--d": "80ms" } as React.CSSProperties}>{title}</h1>
              <p className="bl-in mt-2 max-w-xl text-sm text-brand-ink/70 md:text-base" style={{ "--d": "160ms" } as React.CSSProperties}>{meta?.blurb ?? "Everything on the shelf, ready to ship first."}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="store-wrap grid gap-8 py-8 md:py-10 lg:grid-cols-[15.5rem_1fr] lg:gap-10">
        <aside aria-label="Filters" className="hidden lg:block">
          <div className="sticky top-44 grid gap-6">
            <div>
              <p className="eyebrow px-3">Categories</p>
              <ul className="mt-2 grid gap-0.5">
                <li><Link href={link(current, { category: null, page: null })} aria-current={!single ? "true" : undefined} className={cn(side, !single && "bg-white text-bl-berry shadow-sm")}><span className="bl-sparkle text-brand-yellow" />All<span className="ml-auto text-xs font-semibold text-brand-ink/45">{everything.length}</span></Link></li>
                {listed.map((item) => {
                  const dept = deptOf(item.name);
                  const on = single === item.name;
                  return (
                    <li key={item.name}>
                      <Link href={link(current, { category: item.name, page: null })} aria-current={on ? "true" : undefined} className={cn(side, on && "bg-white text-bl-berry shadow-sm")}>
                        <span className="grid size-6 shrink-0 place-items-center rounded-full" style={{ background: dept.tone, color: dept.deep }}><DeptGlyph category={item.name} className="size-3.5" /></span>
                        <span className="truncate">{item.name}</span>
                        <span className="ml-auto text-xs font-semibold text-brand-ink/45 tabular-nums">{item.count}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div>
              <p className="eyebrow px-3">Price</p>
              <div className="mt-3 flex flex-wrap gap-2 px-1">
                {PRICE_BANDS.map((item) => {
                  const on = band?.key === item.key;
                  return <Link key={item.key} href={on ? link(current, { min: null, max: null, page: null }) : link(current, { min: item.min == null ? null : String(item.min), max: item.max == null ? null : String(item.max), page: null })} aria-current={on ? "true" : undefined} className="bl-chip">{item.label}</Link>;
                })}
              </div>
            </div>
            <div>
              <p className="eyebrow px-3">Availability</p>
              <div className="mt-3 px-1">
                <Link href={link(current, { stock: inStock ? null : "1", page: null })} aria-current={inStock ? "true" : undefined} className="bl-chip">{inStock ? "Ready to ship only ✓" : "Ready to ship only"}</Link>
              </div>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-bold text-brand-ink/65" aria-live="polite">
              {products.length === 0 ? "No products" : `${(at - 1) * PER_PAGE + 1}–${Math.min(at * PER_PAGE, products.length)} of ${products.length} products`}
            </p>
            <div className="flex items-center gap-2">
              <div className="lg:hidden">
                <ShopFilters key={`${q}|${category}|${sort}|${minText}|${maxText}|${inStock}`} categories={categories} values={{ q, categories: picked, sort: sort || "name", min: minText, max: maxText, inStock }} />
              </div>
              <BlushSort current={current} value={sort} />
            </div>
          </div>

          <nav aria-label="Categories" className="bl-rail -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1 lg:hidden">
            <Link href={link(current, { category: null, page: null })} aria-current={!single ? "true" : undefined} className="bl-chip shrink-0">All</Link>
            {listed.map((item) => <Link key={item.name} href={link(current, { category: item.name, page: null })} aria-current={single === item.name ? "true" : undefined} className="bl-chip shrink-0">{item.name}</Link>)}
          </nav>

          {delivery?.freeOver ? <FreeDeliveryBar freeOver={delivery.freeOver} /> : null}

          {shown.length === 0 ? (
            <div className="mt-8 grid place-items-center rounded-[2rem] bg-white px-6 py-16 text-center shadow-[0_0_0_1px_rgb(181_21_90/0.07)]">
              <span className="bl-float grid size-16 place-items-center rounded-full bg-bl-rose text-bl-berry"><SearchX aria-hidden className="size-7" /></span>
              <p className="mt-4 font-serif text-2xl">Nothing matches that.</p>
              <p className="mt-2 max-w-xs text-sm text-brand-ink/60">Try another word, or take a filter off.</p>
              <Link href="/shop" className="bl-btn mt-6">Show everything</Link>
            </div>
          ) : (
            <BlushGrid products={shown} wide className="mt-6" key={`${at}|${current.category ?? ""}|${sort}|${q}`} />
          )}

          {pages > 1 && (
            <nav aria-label="Pages" className="mt-12 flex flex-wrap items-center justify-center gap-2">
              {at > 1 && <Link href={link(current, { page: at - 1 > 1 ? String(at - 1) : null })} rel="prev" className="bl-chip" aria-label="Previous page"><ChevronLeft aria-hidden className="size-4" />Prev</Link>}
              {Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - at) <= 1).map((n, index, list) => (
                <span key={n} className="flex items-center gap-2">
                  {index > 0 && n - list[index - 1] > 1 && <span aria-hidden className="text-brand-ink/40">…</span>}
                  <Link href={link(current, { page: n > 1 ? String(n) : null })} aria-current={n === at ? "page" : undefined} className="bl-chip min-w-9 justify-center">{n}</Link>
                </span>
              ))}
              {at < pages && <Link href={link(current, { page: String(at + 1) })} rel="next" className="bl-chip" aria-label="Next page">Next<ChevronRight aria-hidden className="size-4" /></Link>}
            </nav>
          )}

          {filtered && shown.length > 0 && <p className="mt-8 text-center text-sm text-brand-ink/55"><Link href="/shop" className="text-link">Clear all filters</Link></p>}
        </div>
      </div>
    </div>
  );
}
