"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { CartLine, FoodItem } from "@/types/food";
import { catalog } from "@/data/menu";

let currentMenu: FoodItem[] = [];
let currentRestaurantId = catalog.restaurantId;

type CartState = {
  restaurantId: string;
  notice: string;
  dismissNotice: () => void;
  items: CartLine[];
  addItem: (food: FoodItem) => void;
  removeItem: (id: number) => void;
  increment: (id: number) => void;
  decrement: (id: number) => void;
  clear: () => void;
};

type SavedCart = { items: CartLine[]; notice: string; restaurantId: string };

function restoreCart(saved: unknown, restaurantId: string, legacy = false): SavedCart {
  const cart = saved as Partial<SavedCart> | undefined;
  const items: CartLine[] = [];
  let removed = false;
  let repriced = false;
  for (const line of Array.isArray(cart?.items) ? cart.items : []) {
    const previous = line?.food;
    const biryani = legacy && previous?.id === 3 && previous.name === "Chicken Biryani";
    const id = biryani ? 1021 : previous?.id;
    const belongs = legacy ? restaurantId === catalog.restaurantId && biryani : cart?.restaurantId === restaurantId;
    const food = belongs && currentMenu.find(item => item.id === id && item.available);
    if (!food || !Number.isSafeInteger(line.quantity) || line.quantity < 1) {
      removed = true;
      continue;
    }
    repriced ||= previous.priceMinor !== food.priceMinor;
    items.push({ food, quantity: line.quantity });
  }
  const updates = [removed && "Items no longer on the menu were removed.", repriced && "Cart prices were updated."];
  return { items, restaurantId, notice: updates.filter(Boolean).join(" ") || (typeof cart?.notice === "string" ? cart.notice : "") };
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      restaurantId: catalog.restaurantId,
      notice: "",
      dismissNotice: () => set({ notice: "" }),
      addItem: (food) =>
        set((state) => {
          if (!food.available) return state;
          const existing = state.items.find((line) => line.food.id === food.id);
          if (existing) {
            return {
              items: state.items.map((line) =>
                line.food.id === food.id ? { ...line, quantity: line.quantity + 1 } : line,
              ),
            };
          }
          return { items: [...state.items, { food, quantity: 1 }] };
        }),
      removeItem: (id) => set((state) => ({ items: state.items.filter((line) => line.food.id !== id) })),
      increment: (id) =>
        set((state) => ({
          items: state.items.map((line) =>
            line.food.id === id ? { ...line, quantity: line.quantity + 1 } : line,
          ),
        })),
      decrement: (id) =>
        set((state) => ({
          items: state.items
            .map((line) =>
              line.food.id === id ? { ...line, quantity: Math.max(0, line.quantity - 1) } : line,
            )
            .filter((line) => line.quantity > 0),
        })),
      clear: () => set({ items: [] }),
    }),
    {
      name: "foodix-cart",
      version: 1,
      skipHydration: true,
      partialize: ({ items, notice, restaurantId }): SavedCart => ({ items, notice, restaurantId }),
      migrate: (saved, version) => restoreCart(saved, currentRestaurantId, version === 0),
      merge: (saved, current) => ({ ...current, ...restoreCart(saved, currentRestaurantId) }),
    },
  ),
);

export async function reconcileCatalog(foods: FoodItem[], restaurantId: string) {
  const switched = currentRestaurantId !== restaurantId;
  currentRestaurantId = restaurantId;
  currentMenu = foods;
  if (switched) useCartStore.persist.setOptions({ name: restaurantId === catalog.restaurantId ? "foodix-cart" : `foodix-cart-${restaurantId}` });
  if (switched || !useCartStore.persist.hasHydrated()) await useCartStore.persist.rehydrate();
  const { items, notice, restaurantId: savedRestaurantId } = useCartStore.getState();
  useCartStore.setState(restoreCart({ items, notice, restaurantId: savedRestaurantId }, restaurantId));
}
