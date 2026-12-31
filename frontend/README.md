# Foodix storefront

With the backend running, install dependencies and start Next.js from this directory:

```powershell
npm ci
npm run dev
```

Open http://localhost:3000/menu. The default API origin is http://127.0.0.1:8081. To change it, copy .env.example to .env.local, set FOODIX_API_ORIGIN, and restart Next.js.

The backend supplies current prices, availability, categories and delivery settings. The original catalog and its 125 local WebP images retain stable dish IDs. The photo register is in ../docs/menu-photos.csv.

## Vercel deployment

Import `SahanWickramasingha/foodix` with these project settings:

- Root Directory: `frontend`
- Framework Preset: `Next.js`
- Build Command: `npm run build` (framework default)
- Install Command: `npm install` (framework default; uses `package-lock.json`)
- Output Directory: Next.js default (`.next`); leave the override disabled
- Production Branch: `main`

Set `FOODIX_API_ORIGIN` in Vercel Environment Variables for Production (and Preview if preview deployments need the API). Its value must be the publicly reachable backend origin, such as `https://api.example.com`, with no `/api` suffix. The Next.js rewrite sends same-origin browser requests from `/api/:path*` to `<FOODIX_API_ORIGIN>/api/:path*`. This variable is server-side and must be available during the build. Production builds fail with a clear error if it is missing. Keep the local `127.0.0.1:8081` default only for development.

The Spring Boot API and its PostgreSQL database must be hosted separately and available at that URL. Verify `https://api.example.com/api/v1/health` using your actual backend host before testing the storefront. The frontend does not need database credentials or a `NEXT_PUBLIC_` API variable.

## Verification

```powershell
npm run lint
npx --no-install tsc --noEmit
npm run build
```

With the development backend running and the production frontend built, run `node .foodix-refresh/browser.cjs --cod` from the repository root. This uses local Edge, tests four viewport widths and creates a clearly marked mobile test order. It signs in as kitchen staff to complete that order, then verifies an owner menu update and restores the original values. Use this command against development data only.
