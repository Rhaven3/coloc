//  @ts-check

import { tanstackConfig } from "@tanstack/eslint-config";

export default [
  ...tanstackConfig,
  {
    rules: {
      "import/no-cycle": "off",
      "import/order": "off",
      "sort-imports": "off",
      "@typescript-eslint/array-type": "off",
      "@typescript-eslint/require-await": "off",
      "pnpm/json-enforce-catalog": "off",
    },
  },
  {
    // Service worker servi tel quel, hors du projet TypeScript : lint sans les règles qui ont besoin des types.
    files: ["public/**/*.js"],
    languageOptions: { parserOptions: { project: null, projectService: false } },
    rules: {
      "@typescript-eslint/naming-convention": "off",
      "@typescript-eslint/no-for-in-array": "off",
      "@typescript-eslint/no-unnecessary-condition": "off",
      "@typescript-eslint/no-unnecessary-type-assertion": "off",
    },
  },
  {
    ignores: ["eslint.config.js", "prettier.config.js"],
  },
];
