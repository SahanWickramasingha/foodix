# Foodix restaurant pilot

Run both services from the repository root in separate PowerShell terminals.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\backend\dev.ps1
```

```powershell
cd frontend
npm ci
npm run dev
```

Open [the menu](http://localhost:3000/menu) or [staff sign-in](http://localhost:3000/login). The Next.js server proxies API requests to Spring Boot on port 8081. The development script starts PostgreSQL on port 55438.

Restaurant storefronts use `/r/{slug}` with scoped menu, cart and checkout routes. Existing Foodix URLs continue to use the `foodix` restaurant. The backend resolves each public slug to an active restaurant before reading the menu or calculating a COD quote. It uses the signed-in staff account to scope owner and kitchen data. Restaurant IDs in browser requests cannot select another tenant; carts and pending COD submissions are stored separately by restaurant. Flyway V6 adds restaurant identity and branding without changing existing Foodix IDs or orders.

Owners can edit their restaurant's name, logo URL, brand colors, contact, address, daily hours, delivery areas and fees, minimum delivery subtotal, and pickup preparation settings in the **Restaurant settings** section of `/staff`. Changes are scoped to the signed-in owner's restaurant. Tenant storefront headers, footers, titles, favicon and accent colors reflect these settings; Foodix defaults remain available when a logo or color is not configured.

The local development usernames are `owner`, `kitchen`, and `second-owner`. The startup script creates their passwords in `backend/.local/<username>.password`. The dev profile also creates `second-demo` and `third-demo` storefronts with distinct branding, menus, prices and delivery rules, plus a DEV-001 kitchen fixture. These accounts and sample restaurants exist only in the development profile.

For a clean local regression run, use `powershell -NoProfile -ExecutionPolicy Bypass -File .\backend\dev.ps1 -Verify`, then `npm run lint`, `npx tsc --noEmit`, and `npm run build` from `frontend`. With the development backend running, `node .foodix-refresh/browser.cjs --cod` checks customer and staff flows at mobile, tablet and desktop widths and creates a local test COD order. The backend verification script creates and removes a separate test database.

## Pilot behavior

The catalog starts with 125 dishes in 15 sections. Flyway applies the catalog seed once. Starting the service again preserves owner updates. Prices use integer LKR minor units. Customer orders use server-calculated item prices and delivery fees. COD confirmation saves the order, line prices and a retry key in one transaction. Kitchen status changes have a staff identity and timestamp. Owners record cash collection separately.

## Settings for launch

Confirm the public restaurant name, street address, customer contact number or email, daily delivery hours in Colombo time, delivery area names, fee per area, minimum delivery subtotal, and dish prices and availability. Confirm staff accounts and who records COD collections. Confirm pickup address and preparation time if the seller enables pickup in settings. Customer checkout offers delivery only.

The development profile initializes an untouched Foodix restaurant with a clearly labeled Colombo test area, a fee of LKR 150, a minimum of LKR 100, and 24-hour ordering. In the owner screen, blank hours close ordering and equal opening and closing times enable a full day. The pilot uses one daily time range. Weekday and holiday exceptions would need additional implementation.

See [backend setup](backend/README.md) and [frontend verification](frontend/README.md).
