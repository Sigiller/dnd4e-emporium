import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildKeywords, keywordLabel, type KeywordInput } from "../src/attack/keywords.js";

function input(overrides: Partial<KeywordInput> = {}): KeywordInput {
  return { damageTypes: [], effectTypes: [], powerSources: [], customKeywords: [], ...overrides };
}

describe("buildKeywords", () => {
  it("lists effect types, power sources and custom keywords, then the damage types", () => {
    assert.deepEqual(
      buildKeywords(
        input({ damageTypes: ["fire", "radiant"], effectTypes: ["augmentable"], powerSources: ["psionic"], customKeywords: [" Spirit ", ""] })
      ),
      [
        { kind: "keyword", key: "augmentable" },
        { kind: "keyword", key: "psionic" },
        { kind: "custom", key: "Spirit", label: "Spirit" },
        { kind: "damage", key: "fire" },
        { kind: "damage", key: "radiant" },
      ]
    );
  });

  it("leaves out physical and untyped damage", () => {
    assert.deepEqual(buildKeywords(input({ damageTypes: ["physical", "damage", "ongoing"], powerSources: ["martial"] })), [
      { kind: "keyword", key: "martial" },
    ]);
    assert.deepEqual(buildKeywords(input({ damageTypes: ["physical", "cold"] })), [{ kind: "damage", key: "cold" }]);
  });

  it("lists a keyword that is both a damage type and an effect type once, as the damage type", () => {
    assert.deepEqual(buildKeywords(input({ damageTypes: ["poison"], effectTypes: ["poison", "charm"] })), [
      { kind: "keyword", key: "charm" },
      { kind: "damage", key: "poison" },
    ]);
  });

  it("keeps poison as a plain keyword when the attack deals no poison damage", () => {
    assert.deepEqual(buildKeywords(input({ damageTypes: ["physical"], effectTypes: ["poison"] })), [{ kind: "keyword", key: "poison" }]);
  });

  it("gives no tags to a power without keywords", () => {
    assert.deepEqual(buildKeywords(input({ damageTypes: ["physical"], powerSources: [""] })), []);
  });
});

describe("keywordLabel", () => {
  const labels = { fire: "Fire", arcane: "Arcane" };

  it("resolves keys against the system's tables and keeps custom text", () => {
    assert.equal(keywordLabel({ kind: "keyword", key: "fire" }, labels), "Fire");
    assert.equal(keywordLabel({ kind: "custom", key: "Spirit", label: "Spirit" }, labels), "Spirit");
  });

  it("falls back to the key when the table has no entry", () => {
    assert.equal(keywordLabel({ kind: "keyword", key: "homebrew" }, labels), "homebrew");
  });
});
