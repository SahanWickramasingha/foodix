export type FoodItem = {
  id: number;
  name: string;
  category: string;
  priceMinor: number;
  currency: string;
  available: boolean;
  image?: string;
  imageAlt?: string;
};

export type RestaurantCatalog = {
  restaurantId: string;
  currency: string;
  deliveryFeeMinor: number | null;
  featuredIds: number[];
  comboCategory: string;
  categories: string[];
  items: FoodItem[];
};

export type CartLine = { food: FoodItem; quantity: number };
