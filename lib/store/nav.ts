import { isSetCategory, priceSteps, rangeHref, rangeOf, RANGES, stepHref } from "@/lib/store/ranges";

/** The links used when a store has too little on the shelf to build its own. */
export const NAV = [
  { href: "/shop", label: "Shop" },
  { href: "/sale", label: "Sale" },
  { href: "/categories", label: "Categories" },
  { href: "/about", label: "About" },
  { href: "/blog", label: "Blog" },
  { href: "/delivery", label: "Delivery" },
  { href: "/contact", label: "Contact" },
] as const;

/** The header's links when the dashboard has not set a menu: the ranges, the price steps and the sets, as the shelf has them. */
export function defaultNav(products: { category: string; sell_price: number }[]): { href: string; label: string }[] {
  const plain = products.filter((product) => !isSetCategory(product.category));
  const links: { href: string; label: string }[] = [];
  for (const range of RANGES) {
    if (plain.some((product) => rangeOf(product.category) === range.key)) links.push({ href: rangeHref(range.key), label: range.title });
  }
  if (plain.some((product) => product.category === "Baby & Kids")) links.push({ href: shopHref({ category: "Baby & Kids" }), label: "Baby & Kids" });
  for (const step of priceSteps(plain.map((product) => product.sell_price))) links.push({ href: stepHref(step), label: `Rs ${step.price.toLocaleString("en-PK")}` });
  const sets = products.find((product) => isSetCategory(product.category));
  if (sets) links.push({ href: shopHref({ category: sets.category }), label: "Sets" });
  return links.length >= 3 ? links : [...NAV];
}

export function shopHref(parts: { category?: string; q?: string; sort?: string } = {}): string {
  const params = new URLSearchParams();
  if (parts.category) params.set("category", parts.category);
  if (parts.q) params.set("q", parts.q);
  if (parts.sort && parts.sort !== "name") params.set("sort", parts.sort);
  const query = params.toString();
  return query ? `/shop?${query}` : "/shop";
}
