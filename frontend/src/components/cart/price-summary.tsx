"use client";

import { useCartSummary } from "@/hooks/use-cart-summary";
import { formatPrice } from "@/lib/format";

export default function PriceSummary() {
  const { subtotal } = useCartSummary();
  return <dl className="mt-5 grid grid-cols-[1fr_auto] gap-3 border-t border-white/10 pt-4 text-sm">
    <dt>Subtotal before delivery</dt><dd className="text-right font-bold">{formatPrice(subtotal)}</dd>
  </dl>;
}
