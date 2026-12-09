import type { Metadata, Viewport } from "next";
import { Inter, Unbounded } from "next/font/google";

import { StoreFooter } from "@/components/store/store-footer";
import { StoreHeader } from "@/components/store/store-header";
import { storefront } from "@/lib/server/store-catalog";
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
  const shop = await storefront();
  return {
    metadataBase: new URL(publicOrigin(process.env.NEXT_PUBLIC_SITE_URL, "http://localhost:3001")),
    title: shop.name,
    description: shop.announcement,
  };
}

export const viewport: Viewport = {
  themeColor: "#E5F33C",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const shop = await storefront();
  return (
    <html lang="en" className={`${inter.variable} ${display.variable} antialiased`}>
      <body className="bg-brand-paper font-sans text-brand-ink">
        <div className="flex min-h-dvh flex-col">
          <StoreHeader announcement={shop.announcement} name={shop.name} />
          <main className="flex-1">{children}</main>
          <StoreFooter />
        </div>
      </body>
    </html>
  );
}
