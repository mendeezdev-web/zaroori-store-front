import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PolicyPage } from "@/components/store/policy-page";
import { getStorePage } from "@/lib/server/store-content";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const page = await getStorePage((await params).slug);
  if (!page) return {};
  return { title: page.title, description: page.seoDescription ?? undefined };
}

export default async function StorePage({ params }: { params: Promise<{ slug: string }> }) {
  const page = await getStorePage((await params).slug);
  if (!page) notFound();
  return <PolicyPage title={page.title} body={page.body} />;
}
