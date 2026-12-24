import { CartView } from "@/components/store/cart-view";
import { deliveryTerms } from "@/lib/server/store-catalog";

export const metadata = { title: "Cart" };

export default async function CartPage() {
  return <CartView delivery={await deliveryTerms()} />;
}
