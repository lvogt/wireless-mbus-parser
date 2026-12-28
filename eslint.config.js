// @ts-check
import eslint from "@eslint/js";
import tseslint from "typescript-eslint";

export default [
  { files: ["**/*.{js,mjs,cjs,ts}", "tsdown.config.ts", "vitest.config.ts"] },
  { ignores: ["node_modules", "dist/**", "coverage/**"] },
  {
    linterOptions: {
      reportUnusedDisableDirectives: "error",
    },
  },
  {
    rules: {
      "no-restricted-imports": ["error", { patterns: ["\\..*"] }],
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
  eslint.configs.recommended,
  ...tseslint.configs.strict,
  ...tseslint.configs.stylistic,
];
