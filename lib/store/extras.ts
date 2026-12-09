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

export const HOME_SECTIONS = ["services", "sale", "departments", "window", "promos", "collection", "by_department", "all_products", "text", "steps", "cta", "notes"] as const;
export type HomeSection = (typeof HOME_SECTIONS)[number];

export type HomeConfig = {
  eyebrow: string;
  title: string;
  sections: { key: HomeSection; on: boolean }[];
  collection: string;
  textTitle: string;
  textBody: string;
  ctaTitle: string;
  ctaLabel: string;
  ctaHref: string;
};

export const HOME_DEFAULT: HomeConfig = {
  eyebrow: "Marketplace",
  title: "Find it. Order it.",
  sections: HOME_SECTIONS.map((key) => ({ key, on: key !== "collection" && key !== "text" })),
  collection: "",
  textTitle: "",
  textBody: "",
  ctaTitle: "The rest of the shelf is in the shop.",
  ctaLabel: "Open the shop",
  ctaHref: "/shop",
};

export function readHome(value: unknown): HomeConfig {
  const raw = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const text = (key: "eyebrow" | "title" | "ctaTitle" | "ctaLabel") => (typeof raw[key] === "string" && (raw[key] as string).trim() ? (raw[key] as string) : HOME_DEFAULT[key]);
  const saved = Array.isArray(raw.sections) ? (raw.sections as { key?: unknown; on?: unknown }[]) : [];
  const seen = new Set<string>();
  const sections: HomeConfig["sections"] = [];
  for (const item of saved) {
    if (typeof item?.key === "string" && (HOME_SECTIONS as readonly string[]).includes(item.key) && !seen.has(item.key)) {
      seen.add(item.key);
      sections.push({ key: item.key as HomeSection, on: item.on !== false });
    }
  }
  for (const item of HOME_DEFAULT.sections) if (!seen.has(item.key)) sections.push(item);
  const href = typeof raw.ctaHref === "string" && safeHref(raw.ctaHref.trim()) ? raw.ctaHref.trim() : HOME_DEFAULT.ctaHref;
  return {
    eyebrow: text("eyebrow"),
    title: text("title"),
    sections,
    collection: typeof raw.collection === "string" ? raw.collection : "",
    textTitle: typeof raw.textTitle === "string" ? raw.textTitle : "",
    textBody: typeof raw.textBody === "string" ? raw.textBody : "",
    ctaTitle: text("ctaTitle"),
    ctaLabel: text("ctaLabel"),
    ctaHref: href,
  };
}

export type Theme = { accent: string; ink: string; paper: string; font: "" | "sans" | "serif" };

export function readTheme(value: unknown): Theme {
  const raw = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const hex = (key: string) => (typeof raw[key] === "string" && /^#[0-9a-fA-F]{6}$/.test(raw[key] as string) ? (raw[key] as string).toLowerCase() : "");
  const font = raw.font === "sans" || raw.font === "serif" ? raw.font : "";
  return { accent: hex("accent"), ink: hex("ink"), paper: hex("paper"), font };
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

