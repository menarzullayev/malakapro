import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";
import layers from "./eslint-rules/layers.mjs";

export default defineConfig(
  globalIgnores([
    "**/dist/**",
    "**/node_modules/**",
    "coverage/**",
    "graphify-out/**",
    "claude-design/**",
    "content/**",
    ".design-sync/**",
    "api/prisma/*.cjs",
    "api/prisma/*.mjs",
    "api/prisma/*.d.cts",
    "api/prisma.config.ts",
  ]),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // TypeScript already reports unknown names, with real types.
      "no-undef": "off",
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      // Existing code: these rewrites change behaviour on falsy values, or are style-only, and
      // the PR that adopts the strict rules must review each one. shortcut: off until the
      // per-module cleanup (ISS in HANDOFF), then re-enable.
      "@typescript-eslint/prefer-nullish-coalescing": "off",
      "@typescript-eslint/prefer-optional-chain": "off",
      "@typescript-eslint/no-confusing-void-expression": "off",
      "@typescript-eslint/no-unnecessary-condition": "off",
      // Nest decorates empty classes (modules); the rule's own exception for decorators applies.
      "@typescript-eslint/no-extraneous-class": ["error", { allowWithDecorator: true }],
      // React event props take async handlers; errors there are shown in the UI, not thrown.
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
      "@typescript-eslint/no-empty-function": ["error", { allow: ["arrowFunctions"] }],
      // shortcut: async service methods keep their Promise return type (removing async would change error delivery).
      "@typescript-eslint/require-await": "off",
      // shortcut: catch callbacks keep the untyped error they already handle; typed with the L3 layer.
      "@typescript-eslint/use-unknown-in-catch-callback-variable": "off",
      "@typescript-eslint/prefer-promise-reject-errors": "off",
      // shortcut: the body is untyped JSON at runtime, so "!!" is the boundary coercion, not a no-op.
      "@typescript-eslint/no-unnecessary-type-conversion": "off",
      // Underscore-prefixed parameters are the intentional "unused" marker (interface conformance).
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      // shortcut: benign reassignments before a try/catch; rewrite when the modules are cleaned.
      "no-useless-assignment": "off",
    },
  },
  {
    // The React frontend: its cleanup (unused imports and styles, fire-and-forget promises in
    // effects, numeric string concatenation in labels) is a separate change, not part of tooling.
    // shortcut: remove these overrides in the webapp cleanup PR, then the rules return.
    files: ["webapp/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-floating-promises": "off",
      "@typescript-eslint/no-unnecessary-type-conversion": "off",
      "@typescript-eslint/prefer-find": "off",
      "@typescript-eslint/no-unused-expressions": "off",
      "@typescript-eslint/restrict-plus-operands": "off",
      "@typescript-eslint/no-deprecated": "off",
      "@typescript-eslint/no-base-to-string": "off",
      // Timers and event props run async bodies that catch their own errors.
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { arguments: false, attributes: false } },
      ],
    },
  },
  {
    // Operator scripts are CommonJS (run with node directly, no build).
    files: ["scripts/**/*.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  {
    // 0007 L3 layers and module boundaries (eslint-rules/layers.mjs, tested in api/test/layers-rule.test.mjs
    // and bot/test/layers-rule.test.mjs).
    files: ["api/src/**/*.ts", "bot/src/**/*.ts"],
    plugins: { local: { rules: { layers } } },
    rules: { "local/layers": "error" },
  },
  {
    // Plain JavaScript (tests, Prisma helpers, this file): no type information.
    files: ["**/*.js", "**/*.mjs", "**/*.cjs"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  prettier,
);
