"use client";

import { useCartSummary } from "@/hooks/use-cart-summary";
import { formatPrice } from "@/lib/format";

export default function PriceSummary() {
  const { subtotal, delivery, total } = useCartSummary();
  return <dl className="mt-5 grid grid-cols-[1fr_auto] gap-3 border-t border-white/10 pt-4 text-sm">
    <dt>Subtotal</dt><dd className="text-right font-bold">{formatPrice(subtotal)}</dd>
    <dt>Delivery fee</dt><dd>{delivery === null ? "Pending confirmation" : formatPrice(delivery)}</dd>
    {total !== null && <><dt>Total</dt><dd>{formatPrice(total)}</dd></>}
  </dl>;
}
