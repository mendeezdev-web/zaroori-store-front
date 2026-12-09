import type { Metadata, Viewport } from "next";
import { Inter, Unbounded } from "next/font/google";

import { StoreFooter } from "@/components/store/store-footer";
import { StoreHeader } from "@/components/store/store-header";
import { VisitBeacon } from "@/components/store/visit-beacon";
import { storefront } from "@/lib/server/store-catalog";
import { storeDetails, storeMenus } from "@/lib/server/store-content";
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
  const [shop, menus, details] = await Promise.all([storefront(), storeMenus(), storeDetails()]);
  return (
    <html lang="en" className={`${inter.variable} ${display.variable} antialiased`}>
      <body className="bg-brand-paper font-sans text-brand-ink">
        <div className="flex min-h-dvh flex-col">
          <StoreHeader announcement={shop.announcement} name={shop.name} menu={menus.main} />
          <main className="flex-1">{children}</main>
          <StoreFooter menu={menus.footer} contact={{ email: details.contactEmail, phone: details.contactPhone, address: details.address }} />
        </div>
        <VisitBeacon />
      </body>
    </html>
  );
}
