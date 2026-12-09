import { AltPrice } from "@/components/store/currency";
import { rupees } from "@/lib/store/money";
import { cn } from "@/lib/utils";

export function Price({
  amount,
  compare,
  tone = "ink",
  className,
}: {
  amount: number;
  compare?: number | null;
  tone?: "ink" | "paper";
  className?: string;
}) {
  const onSale = compare != null && compare > amount;
  return (
    <span className={className}>
      {onSale && (
        <span className={cn("mr-1.5 line-through", tone === "paper" ? "text-white/60" : "text-brand-ink/40")}>{rupees(compare)}</span>
      )}
      <span className={onSale && tone === "ink" ? "font-medium text-brand-ink" : undefined}>{rupees(amount)}</span>
      <AltPrice amount={amount} />
    </span>
  );
}
