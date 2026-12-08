"use client";

import Link from "next/link";
import { useCartStore } from "@/store/cart-store";
import { formatPrice } from "@/lib/format";
import PriceSummary from "@/components/cart/price-summary";

export default function CheckoutPage() {
  const items = useCartStore(state => state.items);
  return <section className="container-shell py-12">
    <div className="glass-panel mx-auto max-w-2xl rounded-3xl p-6">
      <h1 className="text-3xl font-black">Checkout preview</h1>
      <p className="my-4 text-zinc-400">Demo checkout for cash on pickup. Order placement is unavailable.</p>
      {items.length ? <>
        <ul className="space-y-3">{items.map(({ food, quantity }) =>
          <li key={food.id} className="flex justify-between gap-4"><span>{quantity} × {food.name}</span><strong>{formatPrice(food.priceMinor * quantity)}</strong></li>
        )}</ul>
        <PriceSummary />
        <Link className="mt-6 inline-block text-orange-400 underline" href="/cart">Edit cart</Link>
      </> : <Link className="text-orange-400 underline" href="/menu">Browse the menu</Link>}
    </div>
  </section>;
}
