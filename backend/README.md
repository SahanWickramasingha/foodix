# Foodix backend

Install JDK 17+, Maven 3.9 and PostgreSQL with its Windows command-line tools. From the project root run:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\backend\dev.ps1
```

The API health endpoint is http://127.0.0.1:8081/api/v1/health. Local database files and generated development credentials are stored in backend/.local. Leave this terminal running while using the storefront.

Run the integration suite with:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\backend\dev.ps1 -Verify
```

Verification creates a fresh database in the local PostgreSQL cluster, applies the migrations, exercises the API and removes that database. The dev profile creates local test accounts and fixture orders. For a seller deployment, provision staff credentials and restaurant settings separately.

## Restaurant storefronts

Flyway V6 adds a unique slug, name, logo path, brand colors, contact, address, currency and active flag to each existing restaurant. It preserves restaurant IDs, dishes, staff, orders and settings. Existing Foodix URLs remain aliases for the `foodix` slug. Inactive or unknown slugs return 404 from public endpoints.

Public endpoints:

- `GET /api/v1/restaurants/{slug}`: active restaurant configuration
- `GET /api/v1/restaurants/{slug}/foods`: that restaurant's menu
- `GET /api/v1/restaurants/{slug}/checkout/areas` and `/restaurant`: delivery settings
- `POST /api/v1/restaurants/{slug}/checkout/quote` and `/orders`: tenant-scoped COD checkout

The existing `/api/v1/foods` and `/api/v1/checkout/*` paths continue to use Foodix. The server resolves the slug to a restaurant ID; checkout never accepts a restaurant ID from the request body. Development mode supplies `second-demo` and `third-demo`, each with its own menu and delivery area.

## Owner restaurant settings

`GET` and `PUT /api/v1/owner/restaurant` read and update the authenticated owner's restaurant. The request contains `name`, `logo`, `primaryColor`, `secondaryColor`, `contact`, `address`, `openingHours`, `pickupAddress`, `pickupEnabled`, `prepMinutes`, `deliveryAreas`, and `minimumMinor`. The server derives the restaurant ID from the staff session and does not accept another restaurant ID. CSRF protection applies to updates.

Logo values may be empty, a local `/images/` PNG, JPEG, WebP or SVG path, or an HTTPS URL. Colors use six-digit hex values and must provide readable contrast for dark button text and light text on the secondary background. Opening hours use `HH:mm-HH:mm` in Colombo time; an empty value closes ordering. Delivery area names must be unique after trimming and case folding. Updates merge with stored settings so existing extra JSON fields are retained.
