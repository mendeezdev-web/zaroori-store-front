import Link from "next/link";
import { notFound } from "next/navigation";

import { getShopPost } from "@/lib/server/posts";

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getShopPost(slug);
  if (!post) notFound();

  return (
    <article className="store-wrap py-12 md:py-16">
      <Link href="/blog" className="text-sm text-brand-ink/55">
        Blog
      </Link>
      <h1 className="mt-4 max-w-2xl font-serif text-5xl leading-[1.02] tracking-tight">{post.title}</h1>
      {post.excerpt && <p className="mt-5 max-w-2xl text-base text-brand-ink/60">{post.excerpt}</p>}
      {post.imageUrl && (
        // Signed storage URL, not a layout image.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.imageUrl} alt="" className="mt-10 max-h-[28rem] w-full rounded-2xl object-cover" />
      )}
      <div className="mt-10 max-w-2xl whitespace-pre-wrap text-sm leading-relaxed text-brand-ink/80">{post.body}</div>
    </article>
  );
}
