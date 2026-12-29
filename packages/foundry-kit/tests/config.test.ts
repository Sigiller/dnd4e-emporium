import assert from "node:assert/strict";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { moduleEslintConfig } from "../config/eslint.js";
import { DEDUPED_PACKAGES, FOUNDRY_EXTERNALS, defineModuleConfig } from "../config/vite.js";

describe("defineModuleConfig", () => {
  const dirname = "/repo/modules/dnd4e-example";
  const config = defineModuleConfig({ dirname, externals: ["libWrapper"] });
  const rollup = config.build?.rollupOptions;
  const external = rollup?.external;
  const isExternal = (id: string): boolean => typeof external === "function" && external(id, undefined, false) === true;

  it("builds src/main.ts of the module into its dist/main.js", () => {
    const lib = config.build?.lib;
    assert.ok(lib);
    assert.equal(lib.entry, resolve(dirname, "src/main.ts"));
    assert.deepEqual(lib.formats, ["es"]);
    assert.equal(config.build?.outDir, resolve(dirname, "dist"));
    assert.ok(rollup && !Array.isArray(rollup.output));
    assert.equal(rollup.output?.entryFileNames, "main.js");
  });

  it("leaves Foundry globals, extra externals and /systems/ imports to the runtime", () => {
    for (const id of FOUNDRY_EXTERNALS) assert.ok(isExternal(id), id);
    assert.ok(isExternal("libWrapper"));
    assert.ok(isExternal("/systems/dnd4e/module/helper.js"));
  });

  it("bundles npm packages and the module's own files", () => {
    assert.ok(!isExternal("react"));
    assert.ok(!isExternal("styled-components"));
    assert.ok(!isExternal("./app/mount.js"));
  });

  it("dedupes React and styled-components and sets NODE_ENV for React", () => {
    assert.deepEqual(config.resolve?.dedupe, DEDUPED_PACKAGES);
    assert.equal(config.define?.["process.env.NODE_ENV"], JSON.stringify("production"));
  });
});

describe("moduleEslintConfig", () => {
  /** tseslint.config() spreads `extends` into blocks of their own; the module's own rules come last. */
  const sourceBlock = (react: boolean) =>
    moduleEslintConfig({ dirname: "/repo/modules/dnd4e-example", react })
      .filter((block) => block.files?.some((pattern) => String(pattern).startsWith("src/")))
      .at(-1);

  it("lints .tsx with react-hooks rules for React modules", () => {
    const block = sourceBlock(true);
    assert.deepEqual(block?.files, ["src/**/*.{ts,tsx}"]);
    assert.equal(block?.rules?.["react-hooks/rules-of-hooks"], "error");
  });

  it("leaves react-hooks out for modules without React", () => {
    const block = sourceBlock(false);
    assert.deepEqual(block?.files, ["src/**/*.ts"]);
    assert.equal(block?.rules?.["react-hooks/rules-of-hooks"], undefined);
  });

  it("adds extra ignores and test files", () => {
    const config = moduleEslintConfig({
      dirname: "/repo/modules/dnd4e-example",
      ignores: ["e2e/**"],
      testFiles: ["tests/**/*.ts", "scripts/**/*.ts"],
    });
    assert.ok(config.some((block) => block.ignores?.includes("e2e/**")));
    assert.ok(config.some((block) => block.files?.includes("scripts/**/*.ts")));
  });
});
