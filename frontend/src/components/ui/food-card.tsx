"use client";

import Image from "next/image";
import { useState } from "react";
import { Plus, UtensilsCrossed } from "lucide-react";
import { FoodItem } from "@/types/food";
import { formatPrice } from "@/lib/format";
import { useCartStore } from "@/store/cart-store";

export default function FoodCard({ food, light = false, eager = false }: { food: FoodItem; light?: boolean; eager?: boolean }) {
  const add = useCartStore(state => state.addItem);
  const [failedImage, setFailedImage] = useState("");
  return (
    <article className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border ${light ? "border-[#e1dbd1] bg-white text-stone-950" : "border-white/10 bg-zinc-950 text-white"}`}>
      <div className="relative grid aspect-[4/3] place-items-center bg-stone-200">
        {food.image && failedImage !== food.image ? <Image src={food.image} alt={food.imageAlt ?? food.name}
          fill unoptimized loading={eager ? "eager" : "lazy"}
          onError={() => setFailedImage(food.image ?? "")} className="object-cover" /> :
          <span role="img" aria-label="Photo unavailable" className="text-stone-500"><UtensilsCrossed aria-hidden="true" size={28} /></span>}
      </div>
      <div className="flex grow flex-col gap-3 p-3 sm:p-4">
        <h3 className="grow text-base font-bold leading-tight tracking-tight sm:text-lg">{food.name}</h3>
        <div className="flex flex-wrap items-center justify-between gap-1">
          <strong className="whitespace-nowrap text-sm tabular-nums">{formatPrice(food.priceMinor,food.currency)}</strong>
          <button type="button" disabled={!food.available} aria-label={`Add ${food.name} to cart`} onClick={() => add(food)}
            className="inline-flex min-h-11 items-center justify-center gap-1 rounded-full bg-orange-500 px-3 text-sm font-bold text-black hover:bg-orange-400 disabled:bg-stone-300">
            {food.available && <Plus size={15} aria-hidden="true" />}{food.available ? "Add" : "Sold out"}
          </button>
        </div>
      </div>
    </article>
  );
}
