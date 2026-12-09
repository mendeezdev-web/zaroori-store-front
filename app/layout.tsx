import type { Metadata, Viewport } from "next";
import { Inter, Unbounded } from "next/font/google";

import { StoreFooter } from "@/components/store/store-footer";
import { StoreHeader } from "@/components/store/store-header";
import { Pixels } from "@/components/store/pixels";
import { VisitBeacon } from "@/components/store/visit-beacon";
import { storefront } from "@/lib/server/store-catalog";
import { storeDetails, storeMenus } from "@/lib/server/store-content";
import { CurrencyProvider } from "@/components/store/currency";
import { secondCurrency, storeExtras } from "@/lib/server/store-extras";
import { publicOrigin } from "@/lib/site-url";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const display = Unbounded({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const [shop, details] = await Promise.all([storefront(), storeDetails()]);
  return {
    metadataBase: new URL(publicOrigin(process.env.NEXT_PUBLIC_SITE_URL, "http://localhost:3001")),
    title: details.seoTitle ?? shop.name,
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
  const hasPixels = Boolean(extras.pixels.meta || extras.pixels.ga4 || extras.pixels.tiktok);
  return (
    <html lang="en" className={`${inter.variable} ${display.variable} antialiased`}>
      {colours && <head><style>{`html:root{${colours}}`}</style></head>}
      <body className="bg-brand-paper font-sans text-brand-ink">
        <div className="flex min-h-dvh flex-col">
          <StoreHeader announcement={shop.announcement} name={shop.name} menu={menus.main} />
          <main className="flex-1"><CurrencyProvider value={currency}>{children}</CurrencyProvider></main>
          <StoreFooter menu={menus.footer} contact={{ email: details.contactEmail, phone: details.contactPhone, address: details.address }} />
        </div>
        <VisitBeacon />
        {hasPixels && <Pixels ids={extras.pixels} />}
      </body>
    </html>
  );
}
