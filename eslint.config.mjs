import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";

const PURE = [
  "src/validators/**",
  "src/format/**",
  "src/tax/**",
  "src/upi/**",
  "src/data/**",
  "src/zod/**",
  "src/lookup/core.ts",
  "src/lookup/pin.ts",
  "src/lookup/ifsc.ts",
  "src/lookup/keys.ts",
];

export default tseslint.config(
  { ignores: ["dist", "coverage", "node_modules", "playground/dist", ".changeset"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  {
    // Pure modules must stay framework-free and safe for server code.
    files: PURE,
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["react", "react/*", "react-dom", "react-dom/*"], message: "Pure modules must not import React." }] },
      ],
      "no-restricted-globals": ["error", "window", "document", "localStorage", "sessionStorage", "navigator"],
    },
  },
  {
    files: ["**/*.mjs"],
    languageOptions: { globals: globals.node },
  },
);
