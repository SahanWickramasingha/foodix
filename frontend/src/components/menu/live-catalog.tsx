"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { foodService } from "@/services/food.service";
import { reconcileCatalog } from "@/store/cart-store";
import type { FoodItem } from "@/types/food";

const CatalogContext = createContext<{ foods: FoodItem[]; message: string }>({ foods: [], message: "Loading menu…" });
export const useLiveFoods = () => useContext(CatalogContext);

export function LiveCatalog({ children }: { children: React.ReactNode }) {
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [message, setMessage] = useState("Loading menu…");
  const pathname = usePathname();
  useEffect(() => {
    let active = true;
    let pending = false;
    async function load() {
      if (pending) return;
      pending = true;
      try {
        const rows = await foodService.getAll();
        if (active) {
          reconcileCatalog(rows);
          setFoods(rows);
          setMessage("");
        }
      } catch {
        if (active) {
          setFoods([]);
          setMessage("Menu unavailable. Reconnecting…");
        }
      } finally { pending = false; }
    }
    void load();
    const timer = setInterval(load, 30000);
    window.addEventListener("focus", load);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", load);
    };
  }, [pathname]);
  return <CatalogContext.Provider value={{ foods, message }}>{children}</CatalogContext.Provider>;
}
