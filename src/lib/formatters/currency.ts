/** Formats an amount with the symbol Giddh returns per entry (currencySymbol). */
export function formatAmount(amount: number, currencySymbol = "", locale?: string): string {
  const number = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${currencySymbol}${number}`;
}
