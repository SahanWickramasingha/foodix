import CartPanel from "@/components/cart/cart-panel";
export const metadata = { title: "Cart" };

export default function RestaurantCartPage() {
  return <section className="container-shell py-8 sm:py-12"><CartPanel /></section>;
}
