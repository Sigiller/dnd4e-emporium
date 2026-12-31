import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fox4eTokens } from "../src/styles/fox4e.js";

describe("fox4eTokens", () => {
  it("holds only non-empty string values", () => {
    for (const [key, value] of Object.entries(fox4eTokens)) {
      assert.equal(typeof value, "string", key);
      assert.notEqual(value.trim(), "", key);
    }
  });

  it("has hex colours for colour, row and border tokens", () => {
    for (const [key, value] of Object.entries(fox4eTokens)) {
      if (key.startsWith("colour") || key.startsWith("backgroundRow") || key === "borderMuted") {
        assert.match(value, /^#[0-9a-f]{6}$/, key);
      }
    }
  });
});
