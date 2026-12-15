"use client";

import Link from "next/link";
import FoodCard from "@/components/ui/food-card";
import { catalog as seed } from "@/data/menu";
import { useLiveFoods } from "@/components/menu/live-catalog";

export default function PopularMenu() {
  const catalog = { ...seed, items: useLiveFoods().foods };
  return (
    <section className="container-shell mt-10 sm:mt-12">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div><p className="text-xs font-extrabold uppercase tracking-[0.24em] text-orange-500">Customer favorites</p><h2 className="mt-2 text-2xl font-black sm:text-3xl">Popular Menu</h2></div>
        <Link href="/menu" className="text-sm font-bold text-orange-400 hover:text-orange-300">View all →</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {catalog.items.filter(food => catalog.featuredIds.includes(food.id)).map(food => <FoodCard key={food.id} food={food} />)}
      </div>
    </section>
  );
}
