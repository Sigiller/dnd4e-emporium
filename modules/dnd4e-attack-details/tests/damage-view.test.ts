import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildDamageView } from "../src/chat/damage-view.js";
import type { CardLabels, Viewer } from "../src/chat/view.js";
import type { DamageFlag } from "../src/damage/types.js";

const labels: CardLabels = {
  keywords: { fire: "Fire", cold: "Cold", arcane: "Arcane", physical: "Physical" },
  abilities: { con: "Constitution" },
  defences: {},
  commonBonuses: {},
  systemStates: {},
  localize: (key) => key.replace("dnd4e-attack-details.", ""),
  format: (key, data) => `${key.replace("dnd4e-attack-details.", "")}${JSON.stringify(data)}`,
};

function viewer(overrides: Partial<Viewer> = {}): Viewer {
  return { isGM: false, defenceVisibility: "gm", marginVisibility: "all", showNpcModifiers: true, showKeywords: true, showModifiers: true, ...overrides };
}

function flag(overrides: Partial<DamageFlag> = {}): DamageFlag {
  return {
    v: 1,
    itemUuid: null,
    attackerPlayerOwned: true,
    keywords: [
      { kind: "keyword", key: "arcane" },
      { kind: "damage", key: "fire" },
    ],
    hitType: "normal",
    divisor: 1,
    modifiers: [
      { slug: "damageDice", value: 0, text: "2d6", ref: { part: 0, inner: 0 } },
      { slug: "ability:con", value: 7, ref: { part: 0, inner: 1 } },
      // Stored by an earlier version for a bonus without an amount; such a bonus is not drawn.
      { slug: "situational", value: 0, text: "" },
      { slug: "damageBonus", value: 0 },
    ],
    groups: [{ types: ["fire"], total: 14 }],
    termTypes: [["fire"]],
    ...overrides,
  };
}

describe("buildDamageView", () => {
  it("shows the modifiers, dice as written, and no bonus worth nothing", () => {
    const view = buildDamageView(flag(), viewer(), labels);
    assert.deepEqual(view.modifiers, [
      { text: "modifier.damageDice 2d6", tooltip: null, ref: { part: 0, inner: 0 } },
      { text: "Constitution +7", tooltip: null, ref: { part: 0, inner: 1 } },
    ]);
    assert.equal(view.hit, null);
  });

  it("shows the damage type of the formula and no total by type for one type", () => {
    const view = buildDamageView(flag(), viewer(), labels);
    assert.deepEqual(view.terms, [{ keys: ["fire"], label: "Fire" }]);
    assert.deepEqual(view.totals, []);
  });

  it("names a critical hit and a miss", () => {
    assert.deepEqual(buildDamageView(flag({ hitType: "crit" }), viewer(), labels).hit, { outcome: "critical", label: "outcome.critical" });
    assert.deepEqual(buildDamageView(flag({ hitType: "miss" }), viewer(), labels).hit, { outcome: "miss", label: "outcome.miss" });
  });

  it("draws each term with its types, an untyped one with its neighbour", () => {
    const view = buildDamageView(flag({ termTypes: [["fire"], [], ["cold", "fire"]] }), viewer(), labels);
    assert.deepEqual(view.terms, [
      { keys: ["fire"], label: "Fire" },
      { keys: ["fire"], label: "Fire" },
      { keys: ["cold", "fire"], label: "Cold, Fire" },
    ]);
    assert.deepEqual(buildDamageView(flag({ termTypes: [[]] }), viewer(), labels).terms, [{ keys: ["physical"], label: "Physical" }]);
  });

  it("leaves the formula plain for a card stored without the types of its terms", () => {
    const { termTypes: _dropped, ...old } = flag();
    assert.deepEqual(buildDamageView(old, viewer(), labels).terms, []);
  });

  it("splits the total by damage type when there is more than one", () => {
    const groups = [
      { types: ["fire"], total: 9 },
      { types: ["cold", "fire"], total: 4 },
      { types: [], total: 2 },
    ];
    assert.deepEqual(buildDamageView(flag({ groups }), viewer(), labels).totals, [
      { keys: ["fire"], label: "Fire", total: 9 },
      { keys: ["cold", "fire"], label: "Cold, Fire", total: 4 },
      { keys: ["physical"], label: "Physical", total: 2 },
    ]);
    assert.deepEqual(buildDamageView(flag({ groups, divisor: 2 }), viewer(), labels).totals, []);
  });

  it("hides a monster's modifiers from players when the setting is off, and marks them for the GM", () => {
    const npc = flag({ attackerPlayerOwned: false });
    assert.deepEqual(buildDamageView(npc, viewer({ showNpcModifiers: false }), labels).modifiers, []);
    const forGm = buildDamageView(npc, viewer({ isGM: true, showNpcModifiers: false }), labels);
    assert.equal(forGm.modifiers.length, 2);
    assert.equal(forGm.modifiersGmOnly, true);
  });
});
