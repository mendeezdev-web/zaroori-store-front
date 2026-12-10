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
    <span className={cn("rounded-full bg-brand-yellow px-2.5 py-1 text-[11px] leading-none font-semibold tracking-wide text-brand-ink uppercase", className)}>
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

export function ProductCard({ product, className }: { product: StoreProduct; className?: string }) {
  const soldOut = product.stock_qty < 1;
  const low = !soldOut && product.stock_qty <= LOW_STOCK;
  return (
    <article className={cn("group relative", className)}>
      <Link href={`/shop/${encodeURIComponent(product.code)}`} className="block rounded-[1.25rem] outline-none focus-visible:ring-3 focus-visible:ring-ring/25">
        <ProductMedia
          product={product}
          className="aspect-[4/5] rounded-[1.25rem] ring-1 ring-brand-ink/5"
          imageClassName={cn("transition duration-700 ease-out group-hover:scale-[1.04]", soldOut && "opacity-60 grayscale-[0.4]")}
        />
        <div className="mt-3 px-0.5">
          <p className="text-[11px] font-medium tracking-[0.14em] text-brand-ink/45 uppercase">{product.category}</p>
          <h3 className="mt-1 line-clamp-2 text-[15px] leading-snug font-medium tracking-tight group-hover:underline group-hover:decoration-brand-ink/30 group-hover:underline-offset-4">{product.name}</h3>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <Price amount={product.sell_price} compare={product.compare_at} className="text-sm font-medium tabular-nums" />
            {soldOut ? (
              <span className="text-xs text-brand-ink/50">Out of stock</span>
            ) : low ? (
              <span className="text-xs font-medium text-[#a1560b]">{`Only ${product.stock_qty} left`}</span>
            ) : null}
          </div>
        </div>
      </Link>
      {!soldOut && <QuickAdd code={product.code} name={product.name} price={product.sell_price} />}
    </article>
  );
}

/** The usual grid of product cards. */
export function ProductGrid({ products, className }: { products: StoreProduct[]; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 md:grid-cols-3 lg:grid-cols-4 min-[2200px]:grid-cols-6", className)}>
      {products.map((product) => (
        <ProductCard key={product.code} product={product} />
      ))}
    </div>
  );
}
