import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import react from "eslint-plugin-react";
import globals from "globals";
import { defineConfig, globalIgnores } from "eslint/config";

const reactHooksRules = { ...reactHooks.configs.recommended.rules };
// Only the hooks-order rule stays an error; every other React Compiler /
// exhaustive-deps diagnostic is downgraded to warn for this codebase.
for (const key of Object.keys(reactHooksRules)) {
  if (key !== "react-hooks/rules-of-hooks") reactHooksRules[key] = "warn";
}

export default defineConfig([
  globalIgnores([".output/**", "dist/**", "node_modules/**", "src/routeTree.gen.ts"]),
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: {
      "react-hooks": reactHooks,
      react,
    },
    languageOptions: {
      globals: { ...globals.browser },
    },
    rules: {
      ...reactHooksRules,
      "react-hooks/rules-of-hooks": "error",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
  {
    files: ["**/*.cjs"],
    languageOptions: {
      globals: { ...globals.node },
    },
    rules: {
      "@typescript-eslint/no-require-imports": "off",
    },
  },
]);
