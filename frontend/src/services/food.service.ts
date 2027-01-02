import { FoodItem } from "@/types/food";
import { apiRequest } from "./api";

export const foodService = {
  getAll: (slug?: string) => apiRequest<FoodItem[]>(slug ? `/v1/restaurants/${encodeURIComponent(slug)}/foods` : "/v1/foods"),
  getById: (id: number) => apiRequest<FoodItem>(`/v1/foods/${id}`),
};
