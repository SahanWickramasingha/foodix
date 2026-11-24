"use client";

import { catalog } from "@/data/menu";
import { useCartStore } from "@/store/cart-store";

export function useCartSummary() {
  const items = useCartStore(state => state.items);
  const subtotal = items.reduce((sum, line) => sum + line.quantity * line.food.priceMinor, 0);
  const delivery = catalog.deliveryFeeMinor;
  return { items, subtotal, delivery, total: delivery === null ? null : subtotal + delivery };
}
