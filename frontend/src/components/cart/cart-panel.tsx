"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { formatPrice } from "@/lib/format";
import PriceSummary from "./price-summary";

export default function CartPanel() {
  const { items, increment, decrement, removeItem } = useCartStore();
  return <div className="glass-panel mx-auto max-w-2xl rounded-3xl p-5 sm:p-7">
    <h1 className="mb-5 text-2xl font-black">Your cart</h1>
    {items.length ? <>
      <ul className="space-y-3">{items.map(({ food, quantity }) =>
        <li key={food.id} className="soft-card rounded-2xl p-4">
          <h2 className="font-bold">{food.name}</h2>
          <p className="py-1">{formatPrice(food.priceMinor)} each</p>
          <div className="flex items-center gap-2">
            <button aria-label={`Decrease ${food.name} quantity`} className="p-2" onClick={() => decrement(food.id)}><Minus size={16} /></button>
            <span>{quantity}</span>
            <button aria-label={`Increase ${food.name} quantity`} className="p-2" onClick={() => increment(food.id)}><Plus size={16} /></button>
            <button aria-label={`Remove ${food.name}`} className="ml-auto p-2" onClick={() => removeItem(food.id)}><Trash2 size={16} /></button>
          </div>
        </li>
      )}</ul>
      <PriceSummary />
      <Link href="/checkout" className="mt-6 block rounded-xl bg-orange-500 p-3 text-center font-bold text-black">Preview checkout</Link>
    </> : <p>Your cart is empty.</p>}
    <Link href="/menu" className="mt-4 inline-block text-orange-400 underline">Browse menu</Link>
  </div>;
}
