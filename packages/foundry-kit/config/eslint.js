// @ts-check
import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

/** @typedef {"readonly" | "writable" | "off"} GlobalAccess */

/**
 * Foundry globals the modules use. TypeScript checks them through fvtt-types; this list only
 * keeps `no-undef`-style rules quiet in files typescript-eslint does not cover.
 *
 * @type {Record<string, GlobalAccess>}
 */
export const FOUNDRY_GLOBALS = {
  game: "readonly",
  ui: "readonly",
  foundry: "readonly",
  CONFIG: "readonly",
  CONST: "readonly",
  Hooks: "readonly",
  canvas: "readonly",
  Actor: "readonly",
  Item: "readonly",
  Folder: "readonly",
  ChatMessage: "readonly",
  RollTable: "readonly",
  fromUuid: "readonly",
  libWrapper: "readonly",
};

/** Rules shared by source and test files. */
/** @type {import("eslint").Linter.RulesRecord} */
const SHARED_RULES = {
  "@typescript-eslint/no-explicit-any": "error",
  "@typescript-eslint/ban-ts-comment": [
    "error",
    {
      "ts-ignore": true,
      "ts-nocheck": true,
      minimumDescriptionLength: 10,
    },
  ],
  "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports" }],
  "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
  "@typescript-eslint/restrict-template-expressions": "off",
  "@typescript-eslint/no-confusing-void-expression": "off",
  "@typescript-eslint/no-misused-promises": "off",
  "@typescript-eslint/require-await": "off",
  "@typescript-eslint/no-deprecated": "off",
  "@typescript-eslint/await-thenable": "off",
  "@typescript-eslint/no-unnecessary-condition": "off",
  "@typescript-eslint/no-unnecessary-type-conversion": "off",
  "@typescript-eslint/prefer-nullish-coalescing": "off",
  "@typescript-eslint/no-empty-object-type": "off",
  "@typescript-eslint/no-unnecessary-type-assertion": "off",
  "no-useless-assignment": "off",
  // fvtt-types declares documents without constructors the rule can follow: every
  // game.actors.get(...) or folder lookup is flagged (typescript-eslint 8.7x strict additions).
  "@typescript-eslint/no-unsafe-class-instance-assignment": "off",
  "@typescript-eslint/no-unsafe-never": "off",
};

/** Test files use node:test and loose fixtures. */
/** @type {import("eslint").Linter.RulesRecord} */
const TEST_RULES = {
  "@typescript-eslint/no-floating-promises": "off",
  "@typescript-eslint/no-unsafe-assignment": "off",
  "@typescript-eslint/no-unsafe-member-access": "off",
  "@typescript-eslint/no-unsafe-call": "off",
  "@typescript-eslint/no-unsafe-argument": "off",
};

/**
 * @typedef {object} ModuleEslintOptions
 * @property {string} dirname The package folder (pass `import.meta.dirname`).
 * @property {boolean} [react] Lint `.tsx` and apply react-hooks rules (default true).
 * @property {Record<string, GlobalAccess>} [globals] Extra browser-side globals.
 * @property {string[]} [testFiles] Files linted with tsconfig.test.json (default `tests/**\/*.ts`).
 * @property {string[]} [ignores] Extra ignored paths.
 */

/**
 * ESLint flat config of a module: typescript-eslint strictTypeChecked + stylisticTypeChecked for
 * `src/`, recommendedTypeChecked for tests, react-hooks when the module uses React.
 *
 * @param {ModuleEslintOptions} options
 */
export function moduleEslintConfig({
  dirname,
  react = true,
  globals: extraGlobals = {},
  testFiles = ["tests/**/*.ts"],
  ignores = [],
}) {
  return tseslint.config(
    { ignores: ["dist/**", "node_modules/**", "staging/**", ...ignores] },

    {
      files: react ? ["src/**/*.{ts,tsx}"] : ["src/**/*.ts"],
      extends: [js.configs.recommended, ...tseslint.configs.strictTypeChecked, ...tseslint.configs.stylisticTypeChecked],
      languageOptions: {
        globals: { ...globals.browser, ...FOUNDRY_GLOBALS, ...extraGlobals },
        parserOptions: {
          project: ["./tsconfig.json"],
          tsconfigRootDir: dirname,
        },
      },
      plugins: react ? { "react-hooks": reactHooks } : {},
      rules: {
        ...SHARED_RULES,
        ...(react ? { "react-hooks/rules-of-hooks": "error", "react-hooks/exhaustive-deps": "warn" } : {}),
      },
    },

    {
      files: testFiles,
      extends: [...tseslint.configs.recommendedTypeChecked, ...tseslint.configs.stylisticTypeChecked],
      languageOptions: {
        globals: globals.node,
        parserOptions: {
          project: ["./tsconfig.test.json"],
          tsconfigRootDir: dirname,
        },
      },
      rules: { ...SHARED_RULES, ...TEST_RULES },
    }
  );
}
