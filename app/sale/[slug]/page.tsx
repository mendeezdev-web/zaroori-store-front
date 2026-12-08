import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductCard } from "@/components/store/product-card";
import { getLiveSale } from "@/lib/server/store-catalog";

export default async function SalePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getLiveSale(decodeURIComponent(slug));
  if (!page) notFound();

  const ends = new Date(page.sale.ends_at).toLocaleDateString("en-PK", { day: "numeric", month: "long", timeZone: "Asia/Karachi" });

  return (
    <div className="store-wrap py-10 md:py-14">
      <p className="text-sm text-brand-ink/50">
        <Link href="/sale" className="hover:underline">Sale</Link>
      </p>
      <h1 className="mt-3 font-serif text-5xl tracking-tight md:text-6xl">{page.sale.title}</h1>
      {page.sale.blurb && <p className="mt-3 max-w-lg text-sm text-brand-ink/60">{page.sale.blurb}</p>}
      <p className="mt-2 text-sm text-brand-ink/45">Ends {ends}</p>
      {page.products.length === 0 ? (
        <p className="mt-10 text-sm text-brand-ink/60">This sale has no products left in the shop.</p>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 min-[1600px]:grid-cols-4">
          {page.products.map((product) => (
            <ProductCard key={product.code} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
