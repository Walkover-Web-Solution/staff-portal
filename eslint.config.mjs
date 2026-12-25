import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

/** Architecture rules from docs/decisions.md (D8): env, fetch and text stay in one place each. */
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    rules: {
      "no-restricted-properties": [
        "error",
        {
          object: "process",
          property: "env",
          message: "Read environment variables only through src/config/env.ts.",
        },
      ],
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },
  {
    files: [
      "src/config/env.ts",
      "next.config.ts",
      "playwright.config.ts",
      "src/app/sw.ts",
      // Runs in GitHub Actions, outside the app: it reads the deploy key and the runner's own variables.
      "scripts/deploy-embarko.mjs",
    ],
    rules: { "no-restricted-properties": "off" },
  },
  {
    files: [
      "src/app/**/page.tsx",
      "src/app/**/layout.tsx",
      "src/components/**",
      "src/features/**/components/**",
    ],
    rules: {
      "no-restricted-globals": [
        "error",
        {
          name: "fetch",
          message: "Pages and components never call fetch. Use a feature hook or service.",
        },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "public/sw.js",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
