import type { FoodItem } from "@/types/food";

export type Staff = { restaurantId: string; role: "OWNER" | "KITCHEN" };
export type Settings = {
  openingHours: string; pickupAddress: string; pickupEnabled: boolean; prepMinutes: number;
  deliveryAreas: { name: string; feeMinor: number }[];
};
export type Order = { id: number; reference: string; status: "NEW" | "ACCEPTED" | "COMPLETED"; items: string; totalMinor: number };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch("/api/v1/" + path, { cache: "no-store", ...init });
  if (!response.ok) {
    if (response.status === 401 && path !== "login") window.location.replace("/login");
    const messages: Record<number, string> = {
      400: "Check the values and try again.", 401: "Sign-in failed. Check your username and password.",
      403: "Access denied. Sign in again.", 409: "This order has already changed. Refresh the queue."
    };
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
  saveDish: (id: number, priceMinor: number, available: boolean) => write("owner/dishes/" + id, "PUT", { priceMinor, available }),
  orders: () => request<Order[]>("staff/orders"),
  advance: (order: Order) => write("kitchen/orders/" + order.id, "PUT", {status: order.status === "NEW" ? "ACCEPTED" : "COMPLETED"}),
};
