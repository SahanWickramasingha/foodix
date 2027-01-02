import type { FoodItem } from "@/types/food";

export type Staff = { restaurantId: string; role: "OWNER" | "KITCHEN" };
export type Settings = {
  contact: string; minimumMinor: number;
  openingHours: string; pickupAddress: string; pickupEnabled: boolean; prepMinutes: number;
  deliveryAreas: { name: string; feeMinor: number }[];
};
export type OwnerRestaurant = Settings & {
  name: string; logo: string; primaryColor: string; secondaryColor: string; address: string;
};
export const nextStatus = { NEW: "ACCEPTED", ACCEPTED: "PREPARING", PREPARING: "READY", READY: "OUT_FOR_DELIVERY", OUT_FOR_DELIVERY: "COMPLETED" } as const;
export type Order = { id: number; reference: string; status: keyof typeof nextStatus | "COMPLETED"; items: string; totalMinor: number;
  cashStatus:string; address?:string; phone?:string; area?:string };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch("/api/v1/" + path, { cache: "no-store", ...init });
  if (!response.ok) {
    if (response.status === 401 && path !== "login") window.location.replace("/login");
    const messages: Record<number, string> = {
      400: "Check the values and try again.", 401: "Sign-in failed. Check your username and password.",
      403: "Access denied. Sign in again.", 409: "This order has already changed. Refresh the queue."
    };
    if (response.status === 400) {
      const problem = await response.json().catch(() => null);
      if (problem?.detail) throw new Error(problem.detail);
    }
    throw new Error(messages[response.status] ?? "Request failed. Please try again.");
  }
  return response.status === 204 ? undefined as T : response.json();
}

async function write(path: string, method: string, body?: URLSearchParams | object) {
  const { token } = await request<{token: string}>("csrf");
  const form = body instanceof URLSearchParams;
  await request<void>(path, {
    method, headers: { "X-CSRF-TOKEN": token, "Content-Type": form ? "application/x-www-form-urlencoded" : "application/json" },
    body: form ? body : JSON.stringify(body),
  });
}

export const staffApi = {
  login: (username: string, password: string) => write("login", "POST", new URLSearchParams({ username, password })),
  logout: () => write("logout", "POST"),
  me: () => request<Staff>("staff/me"),
  dishes: () => request<FoodItem[]>("owner/dishes"),
  settings: () => request<Settings>("owner/settings"),
  saveSettings: (settings: Settings) => write("owner/settings", "PUT", settings),
  restaurant: () => request<OwnerRestaurant>("owner/restaurant"),
  saveRestaurant: (restaurant: OwnerRestaurant) => write("owner/restaurant", "PUT", restaurant),
  saveDish: (id: number, priceMinor: number, available: boolean, name: string, category: string) => write("owner/dishes/" + id, "PUT", { priceMinor, available, name, category }),
  orders: () => request<Order[]>("staff/orders"),
  addDish: (name:string,category:string,priceMinor:number,imageDishId:number) =>
    write("owner/dishes","POST",{name,category,priceMinor,imageDishId}),
  renameCategory: (previous:string,name:string) => write("owner/categories","PUT",{previous,name}),
  collectCash: (id:number) => write("owner/orders/"+id+"/cash","PUT"),
  advance: (order: Order) => order.status !== "COMPLETED" && write("kitchen/orders/" + order.id, "PUT", {status: nextStatus[order.status]}),
};
