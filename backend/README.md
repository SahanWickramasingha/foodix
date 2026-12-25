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
