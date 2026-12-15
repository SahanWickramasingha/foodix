"use client";

import FoodCard from "@/components/ui/food-card";
import { catalog as seed } from "@/data/menu";
import { useLiveFoods } from "@/components/menu/live-catalog";

export default function OffersPage() {
  const catalog = { ...seed, items: useLiveFoods().foods };
  const combos = catalog.items.filter(food => food.category === catalog.comboCategory);
  return <section className="container-shell py-12">
    <h1 className="text-4xl font-black">Foodix combos</h1>
    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {combos.map(food => <FoodCard key={food.id} food={food} />)}
    </div>
  </section>;
}
