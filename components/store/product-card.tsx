import Link from "next/link";

import { Price } from "@/components/store/price";
import { QuickAdd } from "@/components/store/quick-add";
import type { StoreProduct } from "@/lib/server/store-catalog";
import { cn } from "@/lib/utils";

export const CATEGORY_TONE: Record<string, string> = {
  Kitchen: "bg-[#fff1c2]",
  Cleaning: "bg-[#e5f3ea]",
  "Personal care": "bg-[#f8e6e8]",
  Storage: "bg-[#e6eef8]",
  Home: "bg-[#f3efe6]",
};

/** How much cheaper the sale price is, as a whole percent. Null when the product is not discounted. */
export function percentOff(product: Pick<StoreProduct, "sell_price" | "compare_at">): number | null {
  if (product.compare_at == null || product.compare_at <= product.sell_price) return null;
  const off = Math.round((1 - product.sell_price / product.compare_at) * 100);
  return off > 0 ? off : null;
}

export function SaleBadge({ product, className }: { product: Pick<StoreProduct, "sell_price" | "compare_at">; className?: string }) {
  if (product.compare_at == null) return null;
  const off = percentOff(product);
  return (
    <span className={cn("rounded-full bg-destructive px-2.5 py-1 text-[11px] leading-none font-extrabold text-white", className)}>
      {off ? `−${off}%` : "Sale"}
    </span>
  );
}

export function ProductMedia({ product, className, imageClassName }: { product: StoreProduct; className?: string; imageClassName?: string }) {
  const tone = CATEGORY_TONE[product.category] ?? CATEGORY_TONE.Home;
  return (
    <div className={cn("relative overflow-hidden", tone, className)}>
      <SaleBadge product={product} className="absolute top-3 left-3 z-10" />
      {product.image_url ? (
        // Signed store photo. next/image would need a remote pattern for every Supabase host.
        <img src={product.image_url} alt="" loading="lazy" className={cn("absolute inset-0 size-full object-cover", imageClassName)} />
      ) : (
        <div className="absolute inset-0 flex flex-col justify-between p-4 md:p-5">
          <span className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">{product.category}</span>
          <span className="font-serif text-6xl leading-none tracking-tight text-brand-ink/25">{product.name.slice(0, 1)}</span>
        </div>
      )}
    </div>
  );
}

/** Small square photo for a cart line or an order summary. */
export function ProductThumb({ product, className }: { product: Pick<StoreProduct, "name" | "category" | "image_url">; className?: string }) {
  const tone = CATEGORY_TONE[product.category] ?? CATEGORY_TONE.Home;
  return (
    <div className={cn("relative shrink-0 overflow-hidden", tone, className)}>
      {product.image_url ? (
        <img src={product.image_url} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
      ) : (
        <span className="absolute inset-0 grid place-items-center font-serif text-2xl text-brand-ink/25">{product.name.slice(0, 1)}</span>
      )}
    </div>
  );
}

/** Only worth saying when it is about to run out: a shelf count on every card is noise. */
const LOW_STOCK = 5;

const pill = "rounded-full px-2 py-1 text-[10px] leading-none font-extrabold whitespace-nowrap";

/** The small labels on a product photo: its place in the top ten or "Best seller", a sale, and "New". */
export function ProductBadges({ product, numbered = false }: { product: StoreProduct; numbered?: boolean }) {
  const off = percentOff(product);
  return (
    <>
      <span className="absolute top-2 left-2 z-10 flex flex-col items-start gap-1">
        {product.rank != null && <span className={cn(pill, "bg-brand-ink text-brand-yellow")}>{numbered ? `#${product.rank}` : "Best seller"}</span>}
        {product.compare_at != null && <span className={cn(pill, "bg-destructive text-white")}>{off ? `−${off}%` : "Sale"}</span>}
      </span>
      {product.is_new && <span className={cn(pill, "absolute top-2 right-2 z-10 bg-brand-yellow text-brand-ink")}>New</span>}
    </>
  );
}

/** A product as the shop lists it: the photo in a white frame, its category and name, then the price beside an Add button. */
export function ProductCard({ product, className, numbered = false }: { product: StoreProduct; className?: string; numbered?: boolean }) {
  const soldOut = product.stock_qty < 1;
  const low = !soldOut && product.stock_qty <= LOW_STOCK;
  return (
    <article className={cn("group flex min-w-0 flex-col", className)}>
      <Link href={`/shop/${encodeURIComponent(product.code)}`} className="block rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/25">
        <div className="relative aspect-square overflow-hidden rounded-2xl border border-brand-ink/10 bg-white p-2.5 transition-colors group-hover:border-brand-ink/35">
          <ProductBadges product={product} numbered={numbered} />
          {product.image_url ? (
            // Signed store photo. next/image would need a remote pattern for every Supabase host.
            <img src={product.image_url} alt="" loading="lazy" className={cn("size-full object-cover", soldOut && "opacity-60 grayscale-[0.4]")} />
          ) : (
            <span className={cn("grid size-full place-items-center font-serif text-5xl text-brand-ink/25", CATEGORY_TONE[product.category] ?? CATEGORY_TONE.Home)}>{product.name.slice(0, 1)}</span>
          )}
        </div>
        <p className="mt-3 text-xs text-brand-ink/55">{product.category}</p>
        <h3 className="mt-1 line-clamp-2 text-sm leading-snug font-bold group-hover:underline group-hover:decoration-brand-yellow group-hover:decoration-2 group-hover:underline-offset-4">{product.name}</h3>
        {low && <p className="mt-1 text-xs font-bold text-[#a1560b]">{`Only ${product.stock_qty} left`}</p>}
      </Link>
      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        <Price amount={product.sell_price} compare={product.compare_at} className="min-w-0 font-serif text-[1.05rem] tabular-nums" />
        {soldOut ? (
          <span className="inline-flex h-9 shrink-0 items-center rounded-full bg-brand-ink/6 px-3 text-xs font-bold text-brand-ink/55">Sold out</span>
        ) : (
          <QuickAdd code={product.code} name={product.name} price={product.sell_price} />
        )}
      </div>
    </article>
  );
}

/** The usual grid of product cards: two across on a phone, five on a wide screen. */
export function ProductGrid({ products, className, numbered = false }: { products: StoreProduct[]; className?: string; numbered?: boolean }) {
  return (
    <div className={cn("grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 lg:grid-cols-5 min-[2200px]:grid-cols-7", className)}>
      {products.map((product) => (
        <ProductCard key={product.code} product={product} numbered={numbered} />
      ))}
    </div>
  );
}
