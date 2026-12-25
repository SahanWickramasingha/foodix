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

The local development usernames are `owner` and `kitchen`. The startup script creates their passwords in `backend/.local/owner.password` and `backend/.local/kitchen.password`. The dev profile also creates a second restaurant for isolation checks and a DEV-001 kitchen fixture.

## Pilot behavior

The catalog starts with 125 dishes in 15 sections. Flyway applies the catalog seed once. Starting the service again preserves owner updates. Prices use integer LKR minor units. Customer orders use server-calculated item prices and delivery fees. COD confirmation saves the order, line prices and a retry key in one transaction. Kitchen status changes have a staff identity and timestamp. Owners record cash collection separately.

## Settings for launch

Confirm the public restaurant name, street address, customer contact number or email, daily delivery hours in Colombo time, delivery area names, fee per area, minimum delivery subtotal, and dish prices and availability. Confirm staff accounts and who records COD collections. Confirm pickup address and preparation time if the seller enables pickup in settings. Customer checkout offers delivery only.

The development profile initializes an untouched Foodix restaurant with a clearly labeled Colombo test area, a fee of LKR 150, a minimum of LKR 100, and 24-hour ordering. In the owner screen, blank hours close ordering and equal opening and closing times enable a full day. The pilot uses one daily time range. Weekday and holiday exceptions would need additional implementation.

See [backend setup](backend/README.md) and [frontend verification](frontend/README.md).
