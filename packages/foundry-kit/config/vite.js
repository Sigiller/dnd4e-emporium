// @ts-check
import { resolve } from "node:path";
import { defineConfig } from "vite";

/**
 * Bare imports that resolve to Foundry globals at runtime; they are never bundled. Imports of
 * `/systems/...` (the dnd4e system's own files) are external too.
 */
export const FOUNDRY_EXTERNALS = [
  "foundry",
  "game",
  "canvas",
  "ui",
  "CONFIG",
  "CONST",
  "Hooks",
  "Actor",
  "Item",
  "Folder",
  "User",
  "Application",
  "Handlebars",
  "TextEditor",
  "fromUuid",
  "fromUuidSync",
];

/** Each module bundles its own copy of these; dedupe keeps it to one copy inside a bundle. */
export const DEDUPED_PACKAGES = ["react", "react-dom", "styled-components"];

/**
 * @typedef {object} ModuleViteOptions
 * @property {string} dirname The module's folder (pass `__dirname` from its vite.config.ts).
 * @property {string[]} [externals] More bare imports to leave to the runtime.
 */

/**
 * Vite config of a module: library build of `src/main.ts` into `dist/main.js` (ES module, one
 * file, source map), Foundry globals external.
 *
 * @param {ModuleViteOptions} options
 * @returns {import("vite").UserConfig}
 */
export function defineModuleConfig({ dirname, externals = [] }) {
  const external = new Set([...FOUNDRY_EXTERNALS, ...externals]);
  return defineConfig({
    define: {
      // React's jsx-runtime reads process.env.NODE_ENV; Foundry has no `process`.
      "process.env.NODE_ENV": JSON.stringify("production"),
    },
    resolve: {
      dedupe: DEDUPED_PACKAGES,
    },
    build: {
      lib: {
        entry: resolve(dirname, "src/main.ts"),
        formats: ["es"],
        fileName: "main",
      },
      outDir: resolve(dirname, "dist"),
      emptyOutDir: true,
      sourcemap: true,
      rollupOptions: {
        external: (id) => external.has(id) || id.startsWith("/systems/"),
        output: {
          inlineDynamicImports: true,
          assetFileNames: "main.[ext]",
          entryFileNames: "main.js",
        },
      },
    },
  });
}
