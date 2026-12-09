// Tells the tracking pixels a store has switched on (Meta, Google Analytics, TikTok) that something happened. Browser only.
// Does nothing when no pixel is installed, so it is always safe to call.

type PixelWindow = Window & {
  fbq?: (...args: unknown[]) => void;
  gtag?: (...args: unknown[]) => void;
  ttq?: { track: (event: string, data?: Record<string, unknown>) => void; page: () => void };
};

export type PixelEvent = "PageView" | "AddToCart" | "Purchase";

const GA4: Record<PixelEvent, string> = { PageView: "page_view", AddToCart: "add_to_cart", Purchase: "purchase" };
const TIKTOK: Record<Exclude<PixelEvent, "PageView">, string> = { AddToCart: "AddToCart", Purchase: "CompletePayment" };

export function trackPixel(event: PixelEvent, data: { value?: number; id?: string } = {}): void {
  if (typeof window === "undefined") return;
  const w = window as PixelWindow;
  const money = data.value == null ? {} : { value: data.value, currency: "PKR" };
  try {
    w.fbq?.("track", event, money);
    w.gtag?.("event", GA4[event], event === "PageView" ? { page_path: window.location.pathname } : { ...money, ...(data.id ? { transaction_id: data.id } : {}) });
    if (event === "PageView") w.ttq?.page();
    else w.ttq?.track(TIKTOK[event], money);
  } catch {
    // A blocked or broken pixel must never break the shop.
  }
}
