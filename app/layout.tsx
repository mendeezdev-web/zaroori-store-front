import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Fraunces, Noto_Naskh_Arabic, Nunito_Sans, Pacifico } from "next/font/google";

import { BlushBottomNav } from "@/components/blush/bottom-nav";
import { BlushFooter } from "@/components/blush/footer";
import { BlushHeader } from "@/components/blush/header";
import { CartDrawer } from "@/components/store/cart-drawer";
import { Toaster } from "@/components/ui/sonner";
import { StoreFooter } from "@/components/store/store-footer";
import { StoreHeader } from "@/components/store/store-header";
import { Pixels } from "@/components/store/pixels";
import { OfflineSync } from "@/components/store/offline-sync";
import { VisitBeacon } from "@/components/store/visit-beacon";
import { deliveryTerms, listStoreProducts, storefront } from "@/lib/server/store-catalog";
import { defaultNav } from "@/lib/store/nav";
import { storeDetails, storeMenus } from "@/lib/server/store-content";
import { CurrencyProvider } from "@/components/store/currency";
import { Language } from "@/components/store/language";
import { secondCurrency, storeExtras, storeStyle } from "@/lib/server/store-extras";
import { deptOrder } from "@/lib/store/blush";
import { cn } from "@/lib/utils";
import { siteOrigin } from "@/lib/server/which-store";
import "./globals.css";

// Kept under the name the stylesheet already reads for the body face.
const inter = Nunito_Sans({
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

const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});

// The pink shop's faces: a soft, curvy serif for headings and a loopy script for the logo and flourishes.
// Declared for every store but only downloaded by a page that actually draws with them.
const blushDisplay = Fraunces({
  variable: "--font-blush-display",
  subsets: ["latin"],
  axes: ["SOFT", "WONK"],
  display: "swap",
  preload: false,
});

const blushScript = Pacifico({
  variable: "--font-blush-script",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
});

// The pink shop's colours until its owner picks their own in the dashboard.
const BLUSH = { accent: "#ff5fa2", ink: "#3d0f2f", paper: "#fff6fa" };

export async function generateMetadata(): Promise<Metadata> {
  const [shop, details, style] = await Promise.all([storefront(), storeDetails(), storeStyle()]);
  return {
    metadataBase: new URL(await siteOrigin()),
    title: details.seoTitle ?? (shop.name ? { default: shop.name, template: `%s · ${shop.name}` } : "Store not found"),
    description: details.seoDescription ?? shop.announcement,
    // The picture shown when a link to the site is shared. A product page shows the product instead.
    openGraph: { siteName: shop.name, type: "website", images: ["/landing/hero-home.jpg"] },
    ...(style === "blush" ? { icons: { icon: [{ url: "/icons/blush-48.png", sizes: "48x48", type: "image/png" }, { url: "/icons/blush-192.png", sizes: "192x192", type: "image/png" }], apple: "/icons/blush-apple.png" } } : {}),
  };
}

// Menus, policies, prices and the banner are edited in the dashboard. Pages built ahead of time are rebuilt
// at most a minute after a change, so an edit shows up without a redeploy.
export const revalidate = 60;

export async function generateViewport(): Promise<Viewport> {
  return {
    themeColor: (await storeStyle()) === "blush" ? BLUSH.accent : "#FFD33F",
    width: "device-width",
    initialScale: 1,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [shop, menus, details, extras, currency, delivery] = await Promise.all([storefront(), storeMenus(), storeDetails(), storeExtras(), secondCurrency(), deliveryTerms()]);
  // Colours set in the dashboard replace the built-in ones. Each is a checked #rrggbb value.
  const style = await storeStyle();
  const blush = style === "blush";
  const accent = extras.theme.accent || (blush ? BLUSH.accent : "");
  const ink = extras.theme.ink || (blush ? BLUSH.ink : "");
  const paper = extras.theme.paper || (blush ? BLUSH.paper : "");
  const colours = [
    accent && `--color-brand-yellow:${accent}`,
    ink && `--color-brand-ink:${ink}`,
    paper && `--color-brand-paper:${paper}`,
    // Headings use --font-display. A store can swap the built-in display face for the body face or a serif.
    extras.theme.font === "sans" && "--font-display:var(--font-inter)",
    extras.theme.font === "serif" && "--font-display:Georgia,'Times New Roman',serif",
    blush && !extras.theme.font && "--font-display:var(--font-blush-display),Georgia,serif",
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
  // The header's own links and its "Search N essentials" hint come from what is on the shelf.
  const products = await listStoreProducts().catch(() => []);
  const depts = [...products.reduce((counts, product) => counts.set(product.category, (counts.get(product.category) ?? 0) + 1), new Map<string, number>())]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => deptOrder(a.name, b.name));
  const contact = { email: details.contactEmail, phone: details.contactPhone, address: details.address };
  const hasPixels = Boolean(extras.pixels.meta || extras.pixels.ga4 || extras.pixels.tiktok);
  return (
    <html lang="en" data-style={style || undefined} className={`${inter.variable} ${display.variable} ${urdu.variable} ${blushDisplay.variable} ${blushScript.variable} antialiased`}>
      {colours && <head><style>{`html:root{${colours}}`}</style></head>}
      <body className="bg-brand-paper font-sans text-brand-ink">
        <CurrencyProvider value={currency}>
          <div className="flex min-h-dvh flex-col">
            {blush ? (
              <BlushHeader announcement={shop.announcement} name={shop.name} depts={depts} total={products.length} />
            ) : (
              <StoreHeader announcement={shop.announcement} name={shop.name} menu={menus.main.length > 0 ? menus.main : defaultNav(products)} count={products.length} />
            )}
            <main className={cn("flex-1", blush && "pb-24 md:pb-0")}>{children}</main>
            {blush ? (
              <BlushFooter name={shop.name} depts={depts.map((dept) => dept.name)} contact={contact} />
            ) : (
              <StoreFooter name={shop.name} shop={menus.footer.length > 0 ? menus.footer : menus.main.length > 0 ? menus.main : defaultNav(products)} contact={contact} />
            )}
          </div>
          <CartDrawer delivery={delivery} />
          {blush && <BlushBottomNav />}
        </CurrencyProvider>
        <Toaster />
        <VisitBeacon />
        <OfflineSync />
        <Language enabled={extras.theme.urdu} />
        {hasPixels && <Pixels ids={extras.pixels} />}
      </body>
    </html>
  );
}
