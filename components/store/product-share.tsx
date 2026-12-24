import { MessageCircle, Share2 } from "lucide-react";

import { storeDetails } from "@/lib/server/store-content";
import { siteOrigin } from "@/lib/server/which-store";
import { waLink, waNumber } from "@/lib/store/checks";
import type { StoreProduct } from "@/lib/server/store-catalog";

const link = "inline-flex items-center gap-2 font-medium underline underline-offset-4";

/** Ask the store about this product, or send it to someone. Asking appears only when the store has set a WhatsApp-able phone. */
export async function ProductShare({ product }: { product: Pick<StoreProduct, "code" | "name"> }) {
  const [details, origin] = await Promise.all([storeDetails(), siteOrigin()]);
  const number = waNumber(details.contactPhone);
  const url = `${origin}/shop/${encodeURIComponent(product.code)}`;
  return (
    <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
      {number && (
        <a href={waLink(number, `Assalam o alaikum, I want to ask about ${product.name} (${product.code}): ${url}`)} target="_blank" rel="noreferrer" className={link}>
          <MessageCircle aria-hidden className="size-4" />
          Ask on WhatsApp
        </a>
      )}
      <a href={`https://wa.me/?text=${encodeURIComponent(`${product.name}: ${url}`)}`} target="_blank" rel="noreferrer" className={link}>
        <Share2 aria-hidden className="size-4" />
        Share
      </a>
    </p>
  );
}

/** The product described the way search engines read it, so a result can show the price and whether it is in stock. */
export async function ProductData({ product, photos, description, rating }: { product: StoreProduct; photos: string[]; description: string | null; rating: { average: number; count: number } }) {
  const origin = await siteOrigin();
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.code,
    category: product.category,
    ...(description ? { description } : {}),
    ...(photos.length ? { image: photos.map((photo) => (photo.startsWith("/") ? `${origin}${photo}` : photo)) } : {}),
    ...(rating.count > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: rating.average.toFixed(1), reviewCount: rating.count } } : {}),
    offers: {
      "@type": "Offer",
      price: product.sell_price,
      priceCurrency: "PKR",
      availability: product.stock_qty > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${origin}/shop/${encodeURIComponent(product.code)}`,
    },
  };
  // "<" is escaped so a product name can never close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
