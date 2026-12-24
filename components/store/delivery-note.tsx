import type { DeliveryTerms } from "@/lib/server/store-catalog";
import { rupees } from "@/lib/store/money";

/** What delivery costs, said before checkout. A city can have its own charge, which checkout works out. */
export function DeliveryNote({ delivery, total, className }: { delivery: DeliveryTerms | null; total: number; className?: string }) {
  const free = delivery != null && (delivery.fee === 0 || (delivery.freeOver != null && total >= delivery.freeOver));
  return (
    <p className={className}>
      {!delivery
        ? "Delivery is worked out at checkout."
        : free
          ? "Delivery is free on this order."
          : delivery.freeOver != null
            ? `Delivery ${rupees(delivery.fee)}, free over ${rupees(delivery.freeOver)}. Checkout shows the exact charge for your city.`
            : `Delivery ${rupees(delivery.fee)}. Checkout shows the exact charge for your city.`}
    </p>
  );
}
