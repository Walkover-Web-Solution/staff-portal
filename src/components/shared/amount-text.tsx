import { formatAmount } from "@/lib/formatters/currency";
import { cn } from "@/lib/utils";

type AmountTextProps = {
  amount: number;
  currencySymbol?: string;
  className?: string;
};

/** Amounts always render the same way and line up in lists. */
export function AmountText({ amount, currencySymbol, className }: AmountTextProps) {
  return (
    <span className={cn("tabular-nums", className)}>{formatAmount(amount, currencySymbol)}</span>
  );
}
