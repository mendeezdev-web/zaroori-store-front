import type { Metadata } from "next";
import { ArrowLeft, PackageOpen } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EmptyState, PageIntro } from "@/components/store/page-intro";
import { ProductGrid } from "@/components/store/product-card";
import { getStoreCollection } from "@/lib/server/store-content";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const found = await getStoreCollection((await params).slug);
  if (!found) return {};
  return { title: found.collection.title, description: found.collection.description ?? undefined };
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const found = await getStoreCollection((await params).slug);
  if (!found) notFound();
  const { collection, products } = found;

  return (
    <div className="store-wrap py-10 md:py-16">
      <PageIntro
        eyebrow={
          <Link href="/collections" className="inline-flex items-center gap-1.5 transition-colors hover:text-brand-ink">
            <ArrowLeft className="size-3.5 rtl:rotate-180" />
            Collections
          </Link>
        }
        title={collection.title}
        lede={collection.description ?? undefined}
      />
      {products.length === 0 ? (
        <EmptyState icon={<PackageOpen />} action="Shop the range" className="mt-10 md:mt-14">
          Nothing in this collection right now.
        </EmptyState>
      ) : (
        <ProductGrid products={products} className="mt-8 md:mt-12" />
      )}
    </div>
  );
}
