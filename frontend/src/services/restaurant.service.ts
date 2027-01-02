import { apiRequest } from "./api";

export type Restaurant = {
  id: string; slug: string; name: string; logo: string;
  primaryColor: string; secondaryColor: string; contact: string;
  address: string; currency: string; active: boolean;
};

export const restaurantService = {
  get: (slug: string) => apiRequest<Restaurant>(`/v1/restaurants/${encodeURIComponent(slug)}`),
};
