import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  {
    rules: {
      // Existing effects initialize UI state; keep them visible without blocking deployment.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  globalIgnores([".next/**", ".next-production/**", "out/**", "build/**", "next-env.d.ts"]),
]);
