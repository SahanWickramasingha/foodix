# Foodix Frontend

Premium dark/orange restaurant ordering UI built with:

- Next.js 15 App Router
- React 19
- TypeScript
- Tailwind CSS
- Zustand cart state
- Lucide React icons

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Environment

Copy `.env.example` to `.env.local` when the Spring Boot backend is ready.

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api
```

## Pages

- `/` Home
- `/menu` Menu + category filters
- `/cart` Cart with quantity controls and promo UI
- `/checkout` Checkout UI
- `/about`
- `/offers`
- `/contact`
- `/login`

## Backend integration plan

Create API service modules later for:

- Auth
- Menu / products
- Cart sync (optional)
- Orders
- Offers / promo validation
- Payments

Edit `src/data/menu.ts` to set Foodix demo prices (`priceMinor`, 100 per LKR), availability, featured items and delivery fee. Keep IDs stable. The menu, offers, cart and checkout use this catalog. A null delivery fee means pending confirmation. Checkout is a preview until the order API is connected.

The item-level audit in `../docs/menu-benchmark.csv` maps the [reference ordering page](https://landofkingscafe.com/order-online/) to Foodix IDs. It contains 125 listings across 21 categories. Benchmark prices are whole LKR. All seed prices match the benchmark pending seller approval, including the LKR 65 egg roll.

Foodix groups the dishes into 15 browsing sections in `src/data/menu.ts`. Each dish has a locally stored Foodix-generated WebP photograph in `public/images/menu/`, named by permanent item ID. The photo register in `../docs/menu-photos.csv` records the dish and generation prompt for each image.
