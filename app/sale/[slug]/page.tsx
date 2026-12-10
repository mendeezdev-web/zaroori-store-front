import { ArrowLeft, Clock, Tag } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EmptyState, PageIntro } from "@/components/store/page-intro";
import { ProductGrid } from "@/components/store/product-card";
import { getLiveSale } from "@/lib/server/store-catalog";

export default async function SalePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getLiveSale(decodeURIComponent(slug));
  if (!page) notFound();

  const ends = new Date(page.sale.ends_at).toLocaleDateString("en-PK", { day: "numeric", month: "long", timeZone: "Asia/Karachi" });

  return (
    <div className="store-wrap py-10 md:py-16">
      <PageIntro
        eyebrow={
          <Link href="/sale" className="inline-flex items-center gap-1.5 transition-colors hover:text-brand-ink">
            <ArrowLeft className="size-3.5 rtl:rotate-180" />
            Sale
          </Link>
        }
        title={page.sale.title}
        lede={page.sale.blurb ?? undefined}
      >
        <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-yellow px-3.5 py-1.5 text-sm font-medium text-brand-ink">
          <Clock className="size-4" />
          <span>Ends {ends}</span>
        </p>
      </PageIntro>
      {page.products.length === 0 ? (
        <EmptyState icon={<Tag />} action="Shop the range" className="mt-10 md:mt-14">
          This sale has no products left in the shop.
        </EmptyState>
      ) : (
        <ProductGrid products={page.products} className="mt-8 md:mt-12" />
      )}
    </div>
  );
}
