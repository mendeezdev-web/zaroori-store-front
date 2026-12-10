import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { PlainText } from "@/components/store/plain-text";
import { getShopPost } from "@/lib/server/posts";

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getShopPost(slug);
  if (!post) notFound();

  return (
    <article className="store-wrap py-10 md:py-16">
      <div className="mx-auto max-w-2xl">
        <Link href="/blog" className="eyebrow inline-flex items-center gap-1.5 transition-colors hover:text-brand-ink">
          <ArrowLeft className="size-3.5 rtl:rotate-180" />
          Blog
        </Link>
        <h1 className="mt-4 font-serif text-4xl leading-[1.05] tracking-tight text-balance sm:text-5xl md:text-6xl">{post.title}</h1>
        {post.excerpt && <p className="mt-5 text-lg leading-relaxed text-pretty text-brand-ink/65">{post.excerpt}</p>}
      </div>
      {post.imageUrl && (
        // Signed storage URL, not a layout image.
        <img src={post.imageUrl} alt="" className="mx-auto mt-8 max-h-[32rem] w-full max-w-4xl rounded-3xl object-cover ring-1 ring-brand-ink/8 md:mt-12" />
      )}
      <div className="mx-auto mt-8 max-w-2xl border-t border-brand-ink/10 pt-8 md:mt-12 md:pt-12">
        <PlainText body={post.body} className="text-brand-ink/80" />
      </div>
    </article>
  );
}
