import Link from "next/link";

import { Price } from "@/components/store/price";
import type { StoreProduct } from "@/lib/server/store-catalog";
import { cn } from "@/lib/utils";

export const CATEGORY_TONE: Record<string, string> = {
  Kitchen: "bg-[#fff1c2]",
  Cleaning: "bg-[#e5f3ea]",
  "Personal care": "bg-[#f8e6e8]",
  Storage: "bg-[#e6eef8]",
  Home: "bg-[#f3efe6]",
};

export function ProductMedia({ product, className }: { product: StoreProduct; className?: string }) {
  const tone = CATEGORY_TONE[product.category] ?? CATEGORY_TONE.Home;
  return (
    <div className={cn("relative overflow-hidden", tone, className)}>
      {product.compare_at != null && (
        <span className="absolute top-3 left-3 z-10 rounded-full bg-brand-yellow px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase">Sale</span>
      )}
      {product.image_url ? (
        // Signed store photo. next/image would need a remote pattern for every Supabase host.
        <img src={product.image_url} alt="" className="absolute inset-0 size-full object-cover" />
      ) : (
        <div className="absolute inset-0 flex flex-col justify-between p-4 md:p-5">
          <span className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">{product.category}</span>
          <span className="font-serif text-6xl leading-none tracking-tight text-brand-ink/25">{product.name.slice(0, 1)}</span>
        </div>
      )}
    </div>
  );
}

export function ProductCard({ product }: { product: StoreProduct }) {
  return (
    <Link href={`/shop/${encodeURIComponent(product.code)}`} className="group block">
      <ProductMedia product={product} className="aspect-[4/5] rounded-[1.25rem] transition duration-500 group-hover:shadow-lift" />
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <h2 className="text-[15px] leading-snug font-medium tracking-tight">{product.name}</h2>
        <Price amount={product.sell_price} compare={product.compare_at} className="shrink-0 text-sm tabular-nums text-brand-ink/60" />
      </div>
      <p className="mt-0.5 text-[11px] font-medium tracking-[0.16em] text-brand-ink/40 uppercase">{product.category} · {product.stock_qty > 0 ? `${product.stock_qty} left` : "Out of stock"}</p>
    </Link>
  );
}
