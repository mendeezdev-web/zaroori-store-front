export const NAV = [
  { href: "/shop", label: "Shop" },
  { href: "/sale", label: "Sale" },
  { href: "/categories", label: "Categories" },
  { href: "/about", label: "About" },
  { href: "/blog", label: "Blog" },
  { href: "/delivery", label: "Delivery" },
  { href: "/contact", label: "Contact" },
] as const;

export function shopHref(parts: { category?: string; q?: string; sort?: string } = {}): string {
  const params = new URLSearchParams();
  if (parts.category) params.set("category", parts.category);
  if (parts.q) params.set("q", parts.q);
  if (parts.sort && parts.sort !== "name") params.set("sort", parts.sort);
  const query = params.toString();
  return query ? `/shop?${query}` : "/shop";
}
