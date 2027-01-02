"use client";

import Link from "next/link";
import { catalog as seed } from "@/data/menu";
import { useLiveFoods } from "@/components/menu/live-catalog";
import { formatPrice } from "@/lib/format";

export default function SpecialOffer() {
  const catalog = { ...seed, items: useLiveFoods().foods };
  const combo = catalog.items.find(item => item.category === catalog.comboCategory && item.available);
  if (!combo) return null;
  return <section className="container-shell mt-8">
    <div className="glass-panel rounded-3xl p-6">
      <p className="text-sm font-bold text-orange-400">Combo selection</p>
      <h2 className="my-2 text-2xl font-black">{combo.name}</h2>
      <strong>{formatPrice(combo.priceMinor,combo.currency)}</strong>
      <Link href="/offers" className="ml-5 text-orange-400 underline">Browse combos</Link>
    </div>
  </section>;
}
