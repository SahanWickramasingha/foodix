const formatters = new Map<string, Intl.NumberFormat>();

export function formatPrice(priceMinor: number, currency = "LKR") {
  let formatter = formatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-LK", {
      style: "currency", currency, currencyDisplay: "code",
      minimumFractionDigits: 0, maximumFractionDigits: 2,
    });
    formatters.set(currency, formatter);
  }
  return formatter.format(priceMinor / 100);
}
