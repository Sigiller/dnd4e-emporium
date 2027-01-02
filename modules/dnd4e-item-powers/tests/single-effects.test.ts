import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { earlierCopies, singleKey, type EffectRecord } from "../src/single-effects.js";

function effect(id: string, key?: unknown, scope = "dnd4e-item-powers"): EffectRecord {
  return { id, flags: key === undefined ? {} : { [scope]: { single: key } } };
}

describe("singleKey", () => {
  it("is the flag's value when it is a non-empty string", () => {
    assert.equal(singleKey(effect("a", "timed-1")), "timed-1");
    for (const value of ["", 1, true, null, { key: "x" }]) assert.equal(singleKey(effect("a", value)), null);
    assert.equal(singleKey(effect("a")), null);
    assert.equal(singleKey(effect("a", "timed-1", "some-other-module")), null);
  });
});

describe("earlierCopies", () => {
  it("names the other effects of the actor with the same key", () => {
    const created = effect("new", "timed-1");
    const effects = [effect("old1", "timed-1"), effect("other", "timed-2"), effect("plain"), created, effect("old2", "timed-1")];
    assert.deepEqual(earlierCopies(effects, created).map((e) => e.id), ["old1", "old2"]);
  });

  it("replaces nothing for an effect without the flag", () => {
    const created = effect("new");
    assert.deepEqual(earlierCopies([effect("old1", "timed-1"), effect("plain"), created], created), []);
  });
});
