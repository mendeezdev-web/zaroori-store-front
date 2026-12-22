// The look of the "blush" (pink, rounded, animated) shop: each department's colour, icon and one-line blurb.
// Pure and safe on the client. The department names are the ones scripts/girls-store/plan.ts in the dashboard gives products.

export type DeptIcon =
  | "droplets" | "brush" | "wand" | "flower" | "hand-heart" | "bath" | "crown" | "gem" | "bag"
  | "pencil" | "notebook" | "phone" | "luggage" | "gift" | "gamepad" | "sparkles";

export type Dept = {
  icon: DeptIcon;
  /** Soft background of the department's tiles. */
  tone: string;
  /** A stronger shade of the same colour, for the icon and small accents. */
  deep: string;
  blurb: string;
};

const DEPTS: Record<string, Dept> = {
  "Skincare & Face": { icon: "droplets", tone: "#d5f6e8", deep: "#0f9d78", blurb: "Masks, patches, tools and little rituals for glowing skin." },
  "Makeup & Tools": { icon: "brush", tone: "#ffd9ea", deep: "#e0287a", blurb: "Brushes, sponges, lashes and everything on the vanity." },
  "Hair Care": { icon: "wand", tone: "#ead9ff", deep: "#7c4dde", blurb: "Brushes, rollers, curl sets and wraps for happy hair." },
  "Hair Accessories": { icon: "flower", tone: "#ffc9de", deep: "#d6246e", blurb: "Claw clips, scrunchies, bows and headbands in every pastel." },
  Nails: { icon: "hand-heart", tone: "#ffe3d3", deep: "#e8641c", blurb: "Files, kits and nail stickers for tiny manicures." },
  "Body & Self-care": { icon: "bath", tone: "#d9ecff", deep: "#2f7fe0", blurb: "Bath time, foot care and soft little treats for you." },
  "Beauty Sets": { icon: "crown", tone: "#fff3c2", deep: "#c79300", blurb: "Ready-made sets, so the hard choosing is done." },
  "Jewelry & Charms": { icon: "gem", tone: "#ead9ff", deep: "#7c4dde", blurb: "Bracelets, charms and sparkly bits to wear and share." },
  "Bags & Accessories": { icon: "bag", tone: "#ffe3d3", deep: "#e8641c", blurb: "Mini bags, pouches, wallets and cute socks." },
  "Stationery & Study": { icon: "pencil", tone: "#d9ecff", deep: "#2f7fe0", blurb: "Pretty pens, pencils, pouches and study extras." },
  "Journaling & Crafts": { icon: "notebook", tone: "#fff3c2", deep: "#c79300", blurb: "Diaries, stickers, washi tape and creative kits." },
  "Phone & Desk": { icon: "phone", tone: "#d5f6e8", deep: "#0f9d78", blurb: "Stands, grips and tidy-ups for your phone and desk." },
  "Travel & Daily": { icon: "luggage", tone: "#d9ecff", deep: "#2f7fe0", blurb: "Lunch bags, bottles and carry-everywhere helpers." },
  "Gifts & Wrapping": { icon: "gift", tone: "#ffc9de", deep: "#d6246e", blurb: "Cards, tags, ribbons and boxes to wrap it up sweetly." },
  "Fun & Fidgets": { icon: "gamepad", tone: "#ead9ff", deep: "#7c4dde", blurb: "Clickers, pop-its and little things to play with." },
};

const FALLBACK: Dept = { icon: "sparkles", tone: "#ffd9ea", deep: "#e0287a", blurb: "Pretty little things." };

export function deptOf(category: string): Dept {
  return DEPTS[category] ?? FALLBACK;
}

/** Where the departments sit in menus and lists. Anything not named goes after them, by name. */
const ORDER = Object.keys(DEPTS);

export function deptOrder(a: string, b: string): number {
  const ia = ORDER.indexOf(a);
  const ib = ORDER.indexOf(b);
  if (ia !== -1 || ib !== -1) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  return a.localeCompare(b);
}

/** A short stable number from a product code, so a product always gets the same decoration. */
export function codeHash(code: string): number {
  let hash = 0;
  for (const char of code) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash;
}

const PASTELS = ["#ffd9ea", "#ead9ff", "#ffe3d3", "#d5f6e8", "#fff3c2", "#d9ecff", "#ffc9de"];

/** The pastel behind a product that has no photo yet. Mostly its department's own colour, with some variety. */
export function artTone(category: string, code: string): string {
  const hash = codeHash(code);
  return hash % 3 === 0 ? PASTELS[hash % PASTELS.length] : deptOf(category).tone;
}

/** Price steps the home page and the filter sidebar offer, taken from the buying plan's price ladder. */
export const PRICE_BANDS = [
  { key: "199", label: "Under Rs 200", big: "199", min: undefined, max: 199 },
  { key: "299", label: "Rs 200 to 299", big: "299", min: 200, max: 299 },
  { key: "499", label: "Rs 300 to 499", big: "499", min: 300, max: 499 },
  { key: "999", label: "Rs 500 and up", big: "999", min: 500, max: undefined },
] as const;

export function bandHref(band: (typeof PRICE_BANDS)[number]): string {
  const params = new URLSearchParams();
  if (band.min != null) params.set("min", String(band.min));
  if (band.max != null) params.set("max", String(band.max));
  return `/shop?${params.toString()}`;
}
