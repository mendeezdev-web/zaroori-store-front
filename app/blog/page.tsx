import Link from "next/link";
import { ArrowRight, Newspaper } from "lucide-react";

import { EmptyState, PageIntro } from "@/components/store/page-intro";
import { listShopPosts } from "@/lib/server/posts";

export const metadata = { title: "Blog" };

export default async function BlogPage() {
  const posts = await listShopPosts();
  return (
    <div className="store-wrap py-10 md:py-16">
      <PageIntro eyebrow="Blog" title="Notes from the shop." lede="Short posts from this store. Products stay in the shop." />
      {posts.length === 0 ? (
        <EmptyState icon={<Newspaper />} action="Shop the range" className="mt-10 md:mt-14">
          No posts yet.
        </EmptyState>
      ) : (
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 md:mt-14 lg:grid-cols-3 min-[2200px]:grid-cols-4">
          {posts.map((post) => (
            <li key={post.slug}>
              <Link
                href={`/blog/${post.slug}`}
                className="panel group flex h-full flex-col overflow-hidden outline-none transition-shadow duration-300 hover:shadow-lg hover:shadow-brand-ink/5 focus-visible:ring-3 focus-visible:ring-ring/25"
              >
                <span className="relative block aspect-[16/10] overflow-hidden bg-brand-ink/5">
                  {post.imageUrl ? (
                    // Signed storage URL, not a layout image.
                    <img src={post.imageUrl} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]" />
                  ) : (
                    <span aria-hidden className="absolute inset-0 grid place-items-center font-serif text-7xl leading-none text-brand-ink/15">
                      {post.title.slice(0, 1)}
                    </span>
                  )}
                </span>
                <span className="flex flex-1 flex-col p-5 md:p-6">
                  <h2 className="font-serif text-2xl leading-tight tracking-tight text-balance">{post.title}</h2>
                  {post.excerpt && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-brand-ink/65">{post.excerpt}</p>}
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-medium">
                    <span className="text-link">Read post</span>
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
