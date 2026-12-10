import type { Metadata, Viewport } from "next";
import { Inter, Noto_Naskh_Arabic, Unbounded } from "next/font/google";

import { CartDrawer } from "@/components/store/cart-drawer";
import { Toaster } from "@/components/ui/sonner";
import { StoreFooter } from "@/components/store/store-footer";
import { StoreHeader } from "@/components/store/store-header";
import { Pixels } from "@/components/store/pixels";
import { VisitBeacon } from "@/components/store/visit-beacon";
import { storefront } from "@/lib/server/store-catalog";
import { storeDetails, storeMenus } from "@/lib/server/store-content";
import { CurrencyProvider } from "@/components/store/currency";
import { Language } from "@/components/store/language";
import { secondCurrency, storeExtras } from "@/lib/server/store-extras";
import { siteOrigin } from "@/lib/server/which-store";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

// Only fetched by the browser when a shopper switches to Urdu.
const urdu = Noto_Naskh_Arabic({
  variable: "--font-urdu",
  subsets: ["arabic"],
  display: "swap",
  preload: false,
});

const display = Unbounded({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const [shop, details] = await Promise.all([storefront(), storeDetails()]);
  return {
    metadataBase: new URL(await siteOrigin()),
    title: details.seoTitle ?? (shop.name || "Store not found"),
    description: details.seoDescription ?? shop.announcement,
  };
}

// Menus, policies, prices and the banner are edited in the dashboard. Pages built ahead of time are rebuilt
// at most a minute after a change, so an edit shows up without a redeploy.
export const revalidate = 60;

export const viewport: Viewport = {
  themeColor: "#E5F33C",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [shop, menus, details, extras, currency] = await Promise.all([storefront(), storeMenus(), storeDetails(), storeExtras(), secondCurrency()]);
  // Colours set in the dashboard replace the built-in ones. Each is a checked #rrggbb value.
  const colours = [
    extras.theme.accent && `--color-brand-yellow:${extras.theme.accent}`,
    extras.theme.ink && `--color-brand-ink:${extras.theme.ink}`,
    extras.theme.paper && `--color-brand-paper:${extras.theme.paper}`,
    // Headings use --font-display. A store can swap the built-in display face for the body face or a serif.
    extras.theme.font === "sans" && "--font-display:var(--font-inter)",
    extras.theme.font === "serif" && "--font-display:Georgia,'Times New Roman',serif",
  ].filter(Boolean).join(";");
  // Stores sharing one website: an address like nosuch.yourshop.com has no store behind it.
  if (!shop.name) {
    return (
      <html lang="en" className={`${inter.variable} ${display.variable} antialiased`}>
        <body className="bg-brand-paper font-sans text-brand-ink">
          <main className="mx-auto grid min-h-dvh max-w-xl content-center px-5 py-20">
            <h1 className="font-serif text-4xl tracking-tight">There is no store at this address.</h1>
            <p className="mt-4 text-sm leading-relaxed text-brand-ink/65">Check the address for a typing mistake. If you own this store, open it in the dashboard to see its website address.</p>
          </main>
        </body>
      </html>
    );
  }
  const hasPixels = Boolean(extras.pixels.meta || extras.pixels.ga4 || extras.pixels.tiktok);
  return (
    <html lang="en" className={`${inter.variable} ${display.variable} ${urdu.variable} antialiased`}>
      {colours && <head><style>{`html:root{${colours}}`}</style></head>}
      <body className="bg-brand-paper font-sans text-brand-ink">
        <CurrencyProvider value={currency}>
          <div className="flex min-h-dvh flex-col">
            <StoreHeader announcement={shop.announcement} name={shop.name} menu={menus.main} />
            <main className="flex-1">{children}</main>
            <StoreFooter name={shop.name} menu={menus.footer} contact={{ email: details.contactEmail, phone: details.contactPhone, address: details.address }} />
          </div>
          <CartDrawer />
        </CurrencyProvider>
        <Toaster />
        <VisitBeacon />
        <Language enabled={extras.theme.urdu} />
        {hasPixels && <Pixels ids={extras.pixels} />}
      </body>
    </html>
  );
}
