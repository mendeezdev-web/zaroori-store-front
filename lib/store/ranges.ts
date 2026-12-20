// How the shop groups its categories and prices: two ranges (Care and Home), price steps and sets.
// Pure and safe on the client.

export type RangeKey = "care" | "home";

export const RANGES: { key: RangeKey; title: string; label: string; tone: string }[] = [
  { key: "care", title: "Care", label: "Zaroori Care", tone: "#fde9ea" },
  { key: "home", title: "Home", label: "Zaroori Home", tone: "#e6f3ec" },
];

/** Each category's range and the colour of its tile. A category that is not listed goes to Home with a neutral tile. */
const CATEGORY: Record<string, { range: RangeKey; tone: string }> = {
  "Skin Minis": { range: "care", tone: "#ddf2f5" },
  "Face & Brow": { range: "care", tone: "#fce2e3" },
  "Makeup Tools": { range: "care", tone: "#fbe3f0" },
  "Nails & Manicure": { range: "care", tone: "#f3e6fa" },
  Hair: { range: "care", tone: "#ffefc3" },
  "Eye & Sleep": { range: "care", tone: "#eae1fe" },
  "Ear & Oral": { range: "care", tone: "#d9f3e6" },
  "Bath & Shower": { range: "care", tone: "#fee3d0" },
  "Foot & Hand": { range: "care", tone: "#f1e5d5" },
  "Men's Grooming": { range: "care", tone: "#e2e7ed" },
  "Travel & Fragrance": { range: "care", tone: "#e4ecf9" },
  "Baby & Kids": { range: "care", tone: "#ffe8d6" },
  "Personal care": { range: "care", tone: "#fce2e3" },
  "Kitchen Tools": { range: "home", tone: "#f7ebdd" },
  Kitchen: { range: "home", tone: "#f7ebdd" },
  "Fridge & Food Storage": { range: "home", tone: "#e3f0e9" },
  "Water & Drinks": { range: "home", tone: "#dbebfa" },
  Cleaning: { range: "home", tone: "#e6f2f2" },
  Bathroom: { range: "home", tone: "#e0eff6" },
  "Laundry & Ironing": { range: "home", tone: "#ede7f5" },
  "Wardrobe & Storage": { range: "home", tone: "#f3ece4" },
  Storage: { range: "home", tone: "#f3ece4" },
  "Home Fixes": { range: "home", tone: "#efefe5" },
  "Mobile Accessories": { range: "home", tone: "#e1e9f7" },
};

const FALLBACK_TONES = ["#ddf2f5", "#fce2e3", "#ffefc3", "#e6f3ec", "#eae1fe", "#fee3d0", "#e4ecf9", "#f3ece4"];

/** A category of ready-made sets, such as "Rs 499 Sets". */
export function isSetCategory(name: string): boolean {
  return /\bsets?\b/i.test(name);
}

export function rangeOf(category: string): RangeKey {
  return CATEGORY[category]?.range ?? "home";
}

/** The pastel behind a category's tile. An unlisted category always gets the same one. */
export function toneOf(category: string): string {
  const known = CATEGORY[category]?.tone;
  if (known) return known;
  let sum = 0;
  for (const char of category) sum += char.charCodeAt(0);
  return FALLBACK_TONES[sum % FALLBACK_TONES.length];
}

/** Listed categories first, in the order above, then the rest by name. */
export function categoryOrder(a: string, b: string): number {
  const names = Object.keys(CATEGORY);
  const ia = names.indexOf(a);
  const ib = names.indexOf(b);
  if (ia >= 0 && ib >= 0) return ia - ib;
  if (ia >= 0) return -1;
  if (ib >= 0) return 1;
  return a.localeCompare(b);
}

const STEPS = [199, 299, 499, 999, 1999, 4999, 9999];
const STEP_LABEL = ["Everyday", "Most loved", "Bigger buys"];

export type PriceStep = { label: string; price: number; min: number; max: number; count: number };

/**
 * The shop's price steps: each product falls into the first step at or above its price.
 * Only steps that hold something are returned, cheapest first, three at most.
 */
export function priceSteps(prices: number[]): PriceStep[] {
  const steps: PriceStep[] = [];
  let floor = 0;
  for (const price of STEPS) {
    const min = floor;
    const count = prices.filter((amount) => amount > min && amount <= price).length;
    if (count > 0) steps.push({ label: "", price, min: min + 1, max: price, count });
    floor = price;
  }
  return steps.slice(0, 3).map((step, index) => ({ ...step, label: STEP_LABEL[index] }));
}

export function stepHref(step: Pick<PriceStep, "min" | "max">): string {
  return step.min > 1 ? `/shop?min=${step.min}&max=${step.max}` : `/shop?max=${step.max}`;
}

export function rangeHref(key: RangeKey): string {
  return `/shop?range=${key}`;
}
