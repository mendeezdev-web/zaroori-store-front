import { PageIntro } from "@/components/store/page-intro";
import { OrderLookup } from "@/components/store/order-lookup";

export const metadata = { title: "Order · Zaroori" };

function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export default async function OrderPage({ searchParams }: { searchParams: Promise<{ number?: string | string[] }> }) {
  const params = await searchParams;
  return (
    <div className="store-wrap py-12 md:py-16">
      <PageIntro
        eyebrow="Order"
        title="The number on your checkout screen."
        lede="Enter that number and the phone you used. Spaces in the phone do not matter."
      />
      <OrderLookup initialNumber={one(params.number)} />
    </div>
  );
}
