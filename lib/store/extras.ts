// What the dashboard saves about the home page, colours, tracking pixels and customer messages, as the website reads it.
// Pure and safe on the client. Keep in step with dashboard/lib/store-extras.ts and dashboard/lib/notify.ts.

import { safeHref } from "@/lib/store/content";

export type Pixels = { meta: string; ga4: string; tiktok: string };

export function readPixels(value: unknown): Pixels {
  const raw = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const pick = (key: string, shape: RegExp) => (typeof raw[key] === "string" && shape.test(raw[key] as string) ? (raw[key] as string) : "");
  // Shapes are checked again here because these values are written into script tags.
  return { meta: pick("meta", /^\d{5,20}$/), ga4: pick("ga4", /^G-[A-Z0-9]{4,15}$/), tiktok: pick("tiktok", /^[A-Z0-9]{10,30}$/) };
}

// In the order a new store shows them. The first six and "services" are on to begin with.
export const HOME_SECTIONS = ["prices", "ranges", "top", "sale", "departments", "sets", "collection", "text", "services", "window", "promos", "by_department", "all_products", "steps", "cta", "notes"] as const;
export type HomeSection = (typeof HOME_SECTIONS)[number];
const HOME_ON: readonly HomeSection[] = ["prices", "ranges", "top", "sale", "departments", "sets", "services"];

// The home page every store had before the yellow redesign. A store still holding exactly this never chose it, so it gets the new one.
const OLD_SECTIONS = ["services", "sale", "departments", "window", "promos", "collection", "by_department", "all_products", "text", "steps", "cta", "notes"];
const OLD_TEXT: Record<string, string> = { eyebrow: "Marketplace", title: "Find it. Order it." };

function isOldDefault(saved: { key?: unknown; on?: unknown }[]): boolean {
  return saved.length === OLD_SECTIONS.length && saved.every((item, index) => item?.key === OLD_SECTIONS[index] && (item.on !== false) === (item.key !== "collection" && item.key !== "text"));
}

export type HomeConfig = {
  eyebrow: string;
  title: string;
  sections: { key: HomeSection | BlockKey; on: boolean }[];
  blocks: HomeBlock[];
  collection: string;
  textTitle: string;
  textBody: string;
  ctaTitle: string;
  ctaLabel: string;
  ctaHref: string;
};

export const HOME_DEFAULT: HomeConfig = {
  // Left empty, the line above the headline says "Nothing over Rs …" from the dearest product on the shelf.
  eyebrow: "",
  title: "Chhoti cheezain, zaroori kaam.",
  sections: HOME_SECTIONS.map((key) => ({ key, on: HOME_ON.includes(key) })),
  blocks: [],
  collection: "",
  textTitle: "",
  textBody: "",
  ctaTitle: "The rest of the shelf is in the shop.",
  ctaLabel: "Open the shop",
  ctaHref: "/shop",
};

export function readHome(value: unknown): HomeConfig {
  const raw = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const text = (key: "eyebrow" | "title" | "ctaTitle" | "ctaLabel") => (typeof raw[key] === "string" && (raw[key] as string).trim() && (raw[key] as string).trim() !== OLD_TEXT[key] ? (raw[key] as string) : HOME_DEFAULT[key]);
  const list = Array.isArray(raw.sections) ? (raw.sections as { key?: unknown; on?: unknown }[]) : [];
  const saved = isOldDefault(list) ? [] : list;
  const blocks = readBlocks(raw.blocks).map((block) => ({ ...block, href: safeHref(block.href.trim()) ? block.href.trim() : "" }));
  const seen = new Set<string>();
  const sections: HomeConfig["sections"] = [];
  for (const item of saved) {
    const known = typeof item?.key === "string" && ((HOME_SECTIONS as readonly string[]).includes(item.key) || blocks.some((block) => blockKey(block.id) === item.key));
    if (known && !seen.has(item.key as string)) {
      seen.add(item.key as string);
      sections.push({ key: item.key as HomeSection | BlockKey, on: item.on !== false });
    }
  }
  for (const item of HOME_DEFAULT.sections) if (!seen.has(item.key)) sections.push(item);
  // A block that lost its place in the order still shows, at the end.
  for (const block of blocks) if (!seen.has(blockKey(block.id))) sections.push({ key: blockKey(block.id), on: true });
  const href = typeof raw.ctaHref === "string" && safeHref(raw.ctaHref.trim()) ? raw.ctaHref.trim() : HOME_DEFAULT.ctaHref;
  return {
    eyebrow: text("eyebrow"),
    title: text("title"),
    sections,
    blocks,
    collection: typeof raw.collection === "string" ? raw.collection : "",
    textTitle: typeof raw.textTitle === "string" ? raw.textTitle : "",
    textBody: typeof raw.textBody === "string" ? raw.textBody : "",
    ctaTitle: text("ctaTitle"),
    ctaLabel: text("ctaLabel"),
    ctaHref: href,
  };
}


// The parts of a product's page the owner can hide or move. Keep in step between the dashboard and the store.
export const PRODUCT_PARTS = ["note", "details", "reviews", "related"] as const;
export type ProductPart = (typeof PRODUCT_PARTS)[number];
export type ProductPage = { hide: ProductPart[]; relatedFirst: boolean };

export function readProductPage(value: unknown): ProductPage {
  const raw = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const hide = Array.isArray(raw.hide) ? PRODUCT_PARTS.filter((part) => (raw.hide as unknown[]).includes(part)) : [];
  return { hide, relatedFirst: raw.relatedFirst === true };
}

/** The layout family a store uses. "" is the plain yellow shop; "blush" is the pink, rounded, animated one for beauty and girls' shops. */
export type StoreStyle = "" | "blush";

export type Theme = { accent: string; ink: string; paper: string; font: "" | "sans" | "serif"; urdu: boolean; product: ProductPage; style: StoreStyle };

export function readTheme(value: unknown): Theme {
  const raw = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const hex = (key: string) => (typeof raw[key] === "string" && /^#[0-9a-fA-F]{6}$/.test(raw[key] as string) ? (raw[key] as string).toLowerCase() : "");
  const font = raw.font === "sans" || raw.font === "serif" ? raw.font : "";
  const style: StoreStyle = raw.style === "blush" ? "blush" : "";
  return { accent: hex("accent"), ink: hex("ink"), paper: hex("paper"), font, urdu: raw.urdu === true, product: readProductPage(raw.product), style };
}

export const NOTIFY_KINDS = ["order_placed", "order_shipped", "payment_reminder", "checkout_reminder"] as const;
export type NotifyKind = (typeof NOTIFY_KINDS)[number];

export const NOTIFY_LABEL: Record<NotifyKind, string> = {
  order_placed: "Order received",
  order_shipped: "Order sent",
  payment_reminder: "Payment reminder",
  checkout_reminder: "Unfinished checkout",
};

export const NOTIFY_DEFAULT: Record<NotifyKind, string> = {
  order_placed: "Hi {name}, thank you for your order {number} from {store}. The total is {total}. Check it any time: {link}",
  order_shipped: "Hi {name}, your order {number} from {store} is on its way with {courier}. Tracking number: {tracking}. {link}",
  payment_reminder: "Hi {name}, order {number} from {store} is waiting for payment of {due}. {instructions} Then send us the transaction number here: {link}",
  checkout_reminder: "Hi {name}, you left something in your cart at {store}. Finish your order here: {link}",
};

export const NOTIFY_FIELDS = ["name", "number", "store", "total", "due", "courier", "tracking", "instructions", "link"] as const;

export type NotifySettings = Record<NotifyKind, { text: string; email: boolean }>;

/** Reads what is saved on the store, falling back to the default wording. */
export function readNotifications(value: unknown): NotifySettings {
  const saved = (value && typeof value === "object" ? value : {}) as Record<string, { text?: unknown; email?: unknown } | undefined>;
  const out = {} as NotifySettings;
  for (const kind of NOTIFY_KINDS) {
    const text = saved[kind]?.text;
    out[kind] = {
      text: typeof text === "string" && text.trim() ? text : NOTIFY_DEFAULT[kind],
      email: saved[kind]?.email === true,
    };
  }
  return out;
}

export function parseNotifications(input: NotifySettings): { ok: true; value: NotifySettings } | { ok: false; error: string } {
  const value = {} as NotifySettings;
  for (const kind of NOTIFY_KINDS) {
    const text = (input[kind]?.text ?? "").trim();
    if (text.length > 600) return { ok: false, error: `“${NOTIFY_LABEL[kind]}” can be 600 characters.` };
    value[kind] = { text: text || NOTIFY_DEFAULT[kind], email: input[kind]?.email === true };
  }
  return { ok: true, value };
}

/** Puts values into {blanks}. A blank with no value is removed, and doubled spaces are tidied. */
export function fillTemplate(text: string, values: Partial<Record<(typeof NOTIFY_FIELDS)[number], string | null | undefined>>): string {
  return text
    .replace(/\{(\w+)\}/g, (_, key: string) => (values as Record<string, string | null | undefined>)[key] ?? "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ ([.,:])/g, "$1")
    .trim();
}


// ---------------------------------------------------------------------------
// Blocks the owner adds to the home page: a picture banner, a piece of text, a video.
// Keep in step between dashboard/lib/store-extras.ts and store/lib/store/extras.ts.
// ---------------------------------------------------------------------------

export const BLOCK_KINDS = ["image", "text", "video"] as const;
export type BlockKind = (typeof BLOCK_KINDS)[number];
export type HomeBlock = { id: string; kind: BlockKind; title: string; body: string; image: string; href: string; video: string };
export type BlockKey = `block:${string}`;
export const MAX_BLOCKS = 8;

const BLOCK_ID = /^[a-z0-9]{6,12}$/;
/** Where a banner picture is kept: home/<store id>/<file id>.jpg in the product photo storage. */
export const BLOCK_IMAGE = /^home\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/;
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/** The 11-character id of a YouTube video, from a link in any of its usual shapes or the id itself. Empty when it is not one. */
export function youtubeId(input: string): string {
  const text = input.trim();
  if (VIDEO_ID.test(text)) return text;
  const found = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})(?:[?&#/]|$)/.exec(text);
  return found ? found[1] : "";
}

export function blockKey(id: string): BlockKey {
  return `block:${id}`;
}

export function readBlocks(value: unknown): HomeBlock[] {
  const list = Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
  const blocks: HomeBlock[] = [];
  const seen = new Set<string>();
  for (const raw of list) {
    if (!raw || typeof raw !== "object") continue;
    const text = (key: string, max: number) => (typeof raw[key] === "string" ? (raw[key] as string).slice(0, max) : "");
    const id = text("id", 12);
    const kind = raw.kind as BlockKind;
    if (!BLOCK_ID.test(id) || seen.has(id) || !(BLOCK_KINDS as readonly unknown[]).includes(kind) || blocks.length >= MAX_BLOCKS) continue;
    seen.add(id);
    const image = text("image", 120);
    const video = text("video", 11);
    blocks.push({ id, kind, title: text("title", 80), body: text("body", 2000), image: BLOCK_IMAGE.test(image) ? image : "", href: text("href", 200), video: VIDEO_ID.test(video) ? video : "" });
  }
  return blocks;
}
