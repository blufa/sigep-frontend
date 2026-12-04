import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Worker pdf.js copié dans public/ par le script "prebuild"/"postinstall" (voir package.json) —
    // code minifié tiers, jamais écrit par nous, pas commité (voir .gitignore).
    "public/pdf.worker.min.mjs",
  ]),
]);

export default eslintConfig;
