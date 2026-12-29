import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { detailVisibility, isDetailVisibility, modifiersVisibility } from "../src/attack/visibility.js";

describe("detailVisibility", () => {
  it("shows player-owned targets to everyone under 'owned'", () => {
    assert.deepEqual(detailVisibility({ isGM: false, setting: "owned", targetPlayerOwned: true }), { visible: true, gmOnly: false });
    assert.deepEqual(detailVisibility({ isGM: false, setting: "owned", targetPlayerOwned: false }), { visible: false, gmOnly: false });
  });

  it("marks what only the GM sees", () => {
    assert.deepEqual(detailVisibility({ isGM: true, setting: "owned", targetPlayerOwned: false }), { visible: true, gmOnly: true });
    assert.deepEqual(detailVisibility({ isGM: true, setting: "gm", targetPlayerOwned: true }), { visible: true, gmOnly: true });
  });

  it("does not mark what everyone sees", () => {
    assert.deepEqual(detailVisibility({ isGM: true, setting: "all", targetPlayerOwned: false }), { visible: true, gmOnly: false });
    assert.deepEqual(detailVisibility({ isGM: true, setting: "owned", targetPlayerOwned: true }), { visible: true, gmOnly: false });
  });

  it("follows 'all' and 'gm' for players", () => {
    assert.equal(detailVisibility({ isGM: false, setting: "all", targetPlayerOwned: false }).visible, true);
    assert.equal(detailVisibility({ isGM: false, setting: "gm", targetPlayerOwned: true }).visible, false);
  });

  it("hides the detail from the GM too under 'off'", () => {
    assert.deepEqual(detailVisibility({ isGM: true, setting: "off", targetPlayerOwned: true }), { visible: false, gmOnly: false });
    assert.deepEqual(detailVisibility({ isGM: false, setting: "off", targetPlayerOwned: true }), { visible: false, gmOnly: false });
  });
});

describe("modifiersVisibility", () => {
  it("always shows a player-owned attacker's modifiers", () => {
    assert.deepEqual(modifiersVisibility({ isGM: false, showNpcModifiers: false, attackerPlayerOwned: true }), { visible: true, gmOnly: false });
  });

  it("hides other attackers' modifiers from players when the setting is off", () => {
    assert.deepEqual(modifiersVisibility({ isGM: false, showNpcModifiers: false, attackerPlayerOwned: false }), { visible: false, gmOnly: false });
    assert.deepEqual(modifiersVisibility({ isGM: true, showNpcModifiers: false, attackerPlayerOwned: false }), { visible: true, gmOnly: true });
    assert.deepEqual(modifiersVisibility({ isGM: false, showNpcModifiers: true, attackerPlayerOwned: false }), { visible: true, gmOnly: false });
  });
});

describe("isDetailVisibility", () => {
  it("accepts only the known values", () => {
    assert.equal(isDetailVisibility("owned"), true);
    assert.equal(isDetailVisibility("off"), true);
    assert.equal(isDetailVisibility("none"), false);
    assert.equal(isDetailVisibility(undefined), false);
  });
});
