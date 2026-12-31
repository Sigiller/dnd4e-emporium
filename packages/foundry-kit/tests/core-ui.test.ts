import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mountGlobalStyles } from "../src/react/core-ui.js";

describe("mountGlobalStyles", () => {
  it("keeps the host of an earlier call with the same class", () => {
    const existing = { className: "mod-global-styles" };
    const selectors: string[] = [];
    let created = 0;
    (globalThis as { document?: unknown }).document = {
      body: {
        querySelector: (selector: string) => {
          selectors.push(selector);
          return existing;
        },
      },
      createElement: () => {
        created += 1;
        return {};
      },
    };
    assert.equal(mountGlobalStyles(null, "mod-global-styles"), existing);
    assert.deepEqual(selectors, [":scope > .mod-global-styles"]);
    assert.equal(created, 0);
    delete (globalThis as { document?: unknown }).document;
  });
});
