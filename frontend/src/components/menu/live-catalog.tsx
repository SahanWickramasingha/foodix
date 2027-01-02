"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { foodService } from "@/services/food.service";
import { reconcileCatalog } from "@/store/cart-store";
import type { FoodItem } from "@/types/food";
import { restaurantService, type Restaurant } from "@/services/restaurant.service";

type CatalogValue = { foods: FoodItem[]; message: string; restaurant?: Restaurant; slug?: string; basePath: string };
const CatalogContext = createContext<CatalogValue>({ foods: [], message: "Loading menu…", basePath: "" });
export const useLiveFoods = () => useContext(CatalogContext);

export function LiveCatalog({ children }: { children: React.ReactNode }) {
  const [result, setResult] = useState<{slug?: string; foods: FoodItem[]; restaurant: Restaurant} | null>(null);
  const [message, setMessage] = useState("Loading menu…");
  const pathname = usePathname();
  const slug = pathname.match(/^\/r\/([^/]+)/)?.[1];
  const basePath = slug ? `/r/${slug}` : "";
  useEffect(() => {
    let active = true;
    let pending = false;
    async function load() {
      if (pending) return;
      pending = true;
      try {
        const restaurant = await restaurantService.get(slug ?? "foodix");
        const rows = await foodService.getAll(slug);
        if (active) {
          await reconcileCatalog(rows,restaurant.id);
          if (active) {
            setResult({slug,foods:rows,restaurant});
            setMessage("");
          }
        }
      } catch {
        if (active) {
          setResult(null);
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
  }, [pathname,slug]);
  const current = result?.slug === slug ? result : null;
  const primaryColor = current?.restaurant.primaryColor;
  const secondaryColor = current?.restaurant.secondaryColor;
  useEffect(() => {
    const root = document.documentElement;
    if (slug && primaryColor && secondaryColor) {
      root.dataset.tenantBrand = "true";
      root.style.setProperty("--brand-primary", primaryColor);
      root.style.setProperty("--brand-secondary", secondaryColor);
      root.style.setProperty("--bg", secondaryColor);
    } else {
      delete root.dataset.tenantBrand;
      root.style.removeProperty("--brand-primary");
      root.style.removeProperty("--brand-secondary");
      root.style.removeProperty("--bg");
    }
    return () => {
      delete root.dataset.tenantBrand;
      root.style.removeProperty("--brand-primary");
      root.style.removeProperty("--brand-secondary");
      root.style.removeProperty("--bg");
    };
  }, [slug,primaryColor,secondaryColor]);
  return <CatalogContext.Provider value={{ foods: current?.foods ?? [], message: current ? message : result ? "Loading menu…" : message, restaurant: current?.restaurant, slug, basePath }}>{children}</CatalogContext.Provider>;
}
