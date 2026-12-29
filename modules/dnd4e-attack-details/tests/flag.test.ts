import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FLAG_VERSION } from "../src/constants.js";
import { buildAttackFlag, matchesSnapshot, readAttackFlag, type AttackSnapshot, type RollSnapshot } from "../src/attack/flag.js";

function snapshot(overrides: Partial<AttackSnapshot> = {}): AttackSnapshot {
  return {
    itemUuid: "Actor.a.Item.i",
    attackerPlayerOwned: false,
    keywords: [{ kind: "damage", key: "fire" }],
    abilityKey: "form",
    weapon: null,
    ammoBonus: 0,
    attackerCandidates: [],
    targets: [
      { tokenId: "t1", playerOwned: false, commonBonuses: { comAdv: { shouldApply: true, value: 2 } }, grantedCandidates: [] },
      { tokenId: "t2", playerOwned: true, commonBonuses: { comAdv: { shouldApply: false, value: 2 } }, grantedCandidates: [] },
    ],
    defences: [
      { tokenId: "t1", key: "ac", value: 24, sheetValue: 22, adjustments: [], immune: false },
      { tokenId: "t2", key: "ac", value: 22, sheetValue: 22, adjustments: [], immune: false },
    ],
    ...overrides,
  };
}

function roll(overrides: Partial<RollSnapshot> = {}): RollSnapshot {
  return {
    expressionArr: ["1d20", "12", "@comAdv"],
    parts: ["1d20", "12", "@comAdv"],
    formulaInnerData: {},
    natural: 10,
    total: 24,
    critRange: 20,
    fumbleRange: 1,
    targetTokenId: "t1",
    systemHitState: "hit",
    ...overrides,
  };
}

describe("matchesSnapshot", () => {
  it("requires the same targets in the same order", () => {
    const rolls = [roll(), roll({ targetTokenId: "t2" })];
    assert.equal(matchesSnapshot(snapshot(), rolls), true);
    assert.equal(matchesSnapshot(snapshot(), [...rolls].reverse()), false);
    assert.equal(matchesSnapshot(snapshot(), [roll()]), false);
    assert.equal(matchesSnapshot(snapshot(), []), false);
  });

  it("matches a roll without a target", () => {
    const untargeted = snapshot({ targets: [{ tokenId: null, playerOwned: false, commonBonuses: null, grantedCandidates: [] }], defences: [] });
    assert.equal(matchesSnapshot(untargeted, [roll({ targetTokenId: null })]), true);
    assert.equal(matchesSnapshot(untargeted, [roll()]), false);
  });
});

describe("buildAttackFlag", () => {
  it("pairs each roll with its target, defence and common bonuses", () => {
    const flag = buildAttackFlag(snapshot(), [roll(), roll({ targetTokenId: "t2", total: 22, parts: ["1d20", "12"], expressionArr: ["1d20", "12"] })]);
    assert.equal(flag.v, FLAG_VERSION);
    assert.equal(flag.itemUuid, "Actor.a.Item.i");
    assert.deepEqual(flag.rolls[0]?.target, { tokenId: "t1", playerOwned: false });
    assert.deepEqual(flag.rolls[0]?.defence, { key: "ac", value: 24, base: 22 });
    assert.deepEqual(flag.rolls[0]?.modifiers, [
      { slug: "base", value: 12, ref: { part: 1 } },
      { slug: "common:comAdv", value: 2, ref: { part: 2 } },
    ]);
    assert.deepEqual(flag.rolls[1]?.target, { tokenId: "t2", playerOwned: true });
    assert.deepEqual(flag.rolls[1]?.modifiers, [{ slug: "base", value: 12, ref: { part: 1 } }]);
  });

  it("takes the target's temporary effects out of the base defence", () => {
    const adjustments = [
      { label: "Defense Up +2", value: 2 },
      { label: "Defense Down −5", value: -5 },
    ];
    const withStatuses = snapshot({ defences: [{ tokenId: "t1", key: "ac", value: 21, sheetValue: 19, adjustments, immune: false }] });
    const flag = buildAttackFlag(withStatuses, [roll(), roll({ targetTokenId: "t2" })]);
    assert.deepEqual(flag.rolls[0]?.defence, { key: "ac", value: 21, base: 22, adjustments });
  });

  it("leaves target and defence empty for a roll without a target", () => {
    const untargeted = snapshot({ targets: [{ tokenId: null, playerOwned: false, commonBonuses: null, grantedCandidates: [] }], defences: [] });
    const flag = buildAttackFlag(untargeted, [roll({ targetTokenId: null, expressionArr: ["1d20", "12"], parts: ["1d20", "12"], total: 22 })]);
    assert.equal(flag.rolls[0]?.target, null);
    assert.equal(flag.rolls[0]?.defence, null);
    assert.equal(flag.rolls[0]?.immune, false);
  });

  it("uses effects granted by the target when naming a bonus", () => {
    const withGrant = snapshot({
      targets: [{ tokenId: "t1", playerOwned: false, commonBonuses: null, grantedCandidates: [{ name: "Exposed", type: "power", value: 2 }] }],
      defences: [{ tokenId: "t1", key: "ac", value: 22, sheetValue: 22, adjustments: [], immune: false }],
    });
    const flag = buildAttackFlag(withGrant, [
      roll({ expressionArr: ["1d20", "12", "@powerEffectBonus"], parts: ["1d20", "12", "2"], formulaInnerData: { powerEffectBonus: "2" } }),
    ]);
    assert.deepEqual(flag.rolls[0]?.modifiers, [
      { slug: "base", value: 12, ref: { part: 1 } },
      { slug: "effect:power", value: 2, label: "Exposed", ref: { part: 2 } },
    ]);
  });
});

describe("readAttackFlag", () => {
  it("accepts a flag of the current version and rejects anything else", () => {
    const flag = buildAttackFlag(snapshot(), [roll(), roll({ targetTokenId: "t2" })]);
    assert.equal(readAttackFlag(flag), flag);
    assert.equal(readAttackFlag({ ...flag, v: FLAG_VERSION + 1 }), null);
    assert.equal(readAttackFlag(undefined), null);
    assert.equal(readAttackFlag({ v: FLAG_VERSION }), null);
  });
});
