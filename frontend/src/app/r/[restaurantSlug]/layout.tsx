import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { Restaurant } from "@/services/restaurant.service";

export const dynamic = "force-dynamic";

type Props = { children: React.ReactNode; params: Promise<{ restaurantSlug: string }> };

async function restaurantForSlug(restaurantSlug: string): Promise<Restaurant> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(restaurantSlug)) notFound();
  const origin = (process.env.FOODIX_API_ORIGIN?.trim() || "http://127.0.0.1:8081").replace(/\/+$/, "");
  const response = await fetch(`${origin}/api/v1/restaurants/${encodeURIComponent(restaurantSlug)}`, { cache: "no-store" });
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("Restaurant configuration is unavailable.");
  return response.json() as Promise<Restaurant>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const restaurant = await restaurantForSlug((await params).restaurantSlug);
  return {
    title: { default: restaurant.name, template: `%s | ${restaurant.name}` },
    description: `Browse the menu and order from ${restaurant.name}.`,
    icons: { icon: restaurant.logo || "/images/brands/foodix.svg" },
  };
}

export default async function RestaurantLayout({ children, params }: Props) {
  await restaurantForSlug((await params).restaurantSlug);
  return children;
}
