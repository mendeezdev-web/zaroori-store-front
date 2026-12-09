import Link from "next/link";

import { PageIntro } from "@/components/store/page-intro";
import { listShopPosts } from "@/lib/server/posts";

export const metadata = { title: "Blog" };

export default async function BlogPage() {
  const posts = await listShopPosts();
  return (
    <div className="store-wrap py-12 md:py-16">
      <PageIntro eyebrow="Blog" title="Notes from the shop." lede="Short posts from this store. Products stay in the shop." />
      <ul className="mt-14 grid gap-10">
        {posts.map((post) => (
          <li key={post.slug}>
            <Link href={`/blog/${post.slug}`} className="grid gap-4 md:grid-cols-[16rem_1fr] md:items-center">
              {post.imageUrl && (
                // Signed storage URL, not a layout image.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={post.imageUrl} alt="" className="h-44 w-full rounded-2xl object-cover" />
              )}
              <span>
                <h2 className="font-serif text-3xl tracking-tight">{post.title}</h2>
                {post.excerpt && <p className="mt-2 text-sm leading-relaxed text-brand-ink/65">{post.excerpt}</p>}
              </span>
            </Link>
          </li>
        ))}
        {posts.length === 0 && <li className="text-sm text-brand-ink/60">No posts yet.</li>}
      </ul>
    </div>
  );
}
