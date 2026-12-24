// Tells the tracking pixels a store has switched on (Meta, Google Analytics, TikTok) that something happened. Browser only.
// Does nothing when no pixel is installed, so it is always safe to call.

type PixelWindow = Window & {
  fbq?: (...args: unknown[]) => void;
  gtag?: (...args: unknown[]) => void;
  ttq?: { track: (event: string, data?: Record<string, unknown>) => void; page: () => void };
};

export type PixelEvent = "PageView" | "ViewContent" | "AddToCart" | "InitiateCheckout" | "Purchase";

const GA4: Record<PixelEvent, string> = { PageView: "page_view", ViewContent: "view_item", AddToCart: "add_to_cart", InitiateCheckout: "begin_checkout", Purchase: "purchase" };
const TIKTOK: Record<Exclude<PixelEvent, "PageView">, string> = { ViewContent: "ViewContent", AddToCart: "AddToCart", InitiateCheckout: "InitiateCheckout", Purchase: "CompletePayment" };

/** A pixel's own script can arrive a moment after the page. Waits up to three seconds for it. */
function when<T>(get: () => T | undefined, send: (pixel: T) => void, tries: number): void {
  try {
    const pixel = get();
    if (pixel) send(pixel);
    else if (tries > 0) setTimeout(() => when(get, send, tries - 1), 500);
  } catch {
    // A blocked or broken pixel must never break the shop.
  }
}

export function trackPixel(event: PixelEvent, data: { value?: number; id?: string; codes?: string[] } = {}): void {
  if (typeof window === "undefined") return;
  const w = window as PixelWindow;
  const money = data.value == null ? {} : { value: data.value, currency: "PKR" };
  const codes = data.codes ?? [];
  const meta = codes.length ? { ...money, content_ids: codes, content_type: "product" } : money;
  const google = { ...money, ...(data.id ? { transaction_id: data.id } : {}), ...(codes.length ? { items: codes.map((item_id) => ({ item_id })) } : {}) };
  const tiktok = codes.length ? { ...money, contents: codes.map((content_id) => ({ content_id })), content_type: "product" } : money;
  // Page views are counted by each snippet as it loads, so they are not waited for.
  const tries = event === "PageView" ? 0 : 6;
  when(() => w.fbq, (fbq) => fbq("track", event, meta), tries);
  when(() => w.gtag, (gtag) => gtag("event", GA4[event], event === "PageView" ? { page_path: window.location.pathname } : google), tries);
  when(() => w.ttq, (ttq) => (event === "PageView" ? ttq.page() : ttq.track(TIKTOK[event], tiktok)), tries);
}
