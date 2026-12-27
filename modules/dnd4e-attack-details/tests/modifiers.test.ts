import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { attributeEffectBonus, buildModifiers, globalModifierCandidates, type ModifierInput } from "../src/attack/modifiers.js";
import type { ModifierTag } from "../src/attack/types.js";

/** The modifiers of a roll without their places in the formula, which have tests of their own. */
function withoutRefs(modifierInput: ModifierInput): ModifierTag[] {
  return buildModifiers(modifierInput).map((tag) => {
    const copy = { ...tag };
    delete copy.ref;
    return copy;
  });
}

function input(overrides: Partial<ModifierInput> = {}): ModifierInput {
  return {
    expressionArr: ["1d20", "@wepAttack + @powerMod + @lvhalf"],
    parts: ["1d20", "(3 + (3)) + 7 + 7"],
    formulaInnerData: { wepAttack: "(3 + (3))", powerMod: "7", lvhalf: "7" },
    abilityKey: "con",
    weapon: null,
    commonBonuses: null,
    ammoBonus: 0,
    effectCandidates: [],
    natural: 7,
    total: 27,
    ...overrides,
  };
}

describe("buildModifiers", () => {
  it("reads the roll stored by dnd4e for a PC weapon attack (Scales of War sample)", () => {
    const tags = withoutRefs(
      input({
        expressionArr: ["1d20", "@wepAttack + @powerMod + @lvhalf", "@bonus", "@bloodied", "@comAdv"],
        parts: ["1d20", "(3 + (3)) + 7 + 7", "@bonus", "@bloodied", "@comAdv"],
        weapon: { formula: "@profBonus + @enhance", values: { profBonus: 3, enhance: "(3)" } },
        commonBonuses: {
          bloodied: { shouldApply: true, value: 0 },
          comAdv: { shouldApply: true, value: 2 },
          cover: { shouldApply: false, value: -2 },
        },
        natural: 5,
        total: 27,
      })
    );
    assert.deepEqual(tags, [
      { slug: "proficiency", value: 3 },
      { slug: "enhancement", value: 3 },
      { slug: "ability:con", value: 7 },
      { slug: "halfLevel", value: 7 },
      { slug: "common:comAdv", value: 2 },
    ]);
  });

  it("keeps @wepAttack whole without a weapon breakdown", () => {
    assert.deepEqual(withoutRefs(input()), [
      { slug: "weapon", value: 6 },
      { slug: "ability:con", value: 7 },
      { slug: "halfLevel", value: 7 },
    ]);
  });

  it("keeps @wepAttack whole when the weapon breakdown does not add up", () => {
    const tags = withoutRefs(input({ weapon: { formula: "@profBonus + @enhance", values: { profBonus: 2, enhance: 3 } } }));
    assert.deepEqual(tags[0], { slug: "weapon", value: 6 });
  });

  it("shows a monster's flat attack bonus as one tag", () => {
    const tags = withoutRefs(
      input({ expressionArr: ["1d20", "12"], parts: ["1d20", "12"], formulaInnerData: {}, abilityKey: "form", natural: 16, total: 28 })
    );
    assert.deepEqual(tags, [{ slug: "base", value: 12 }]);
  });

  it("pools numbers in the formula into the base tag and names direct ability variables", () => {
    const tags = withoutRefs(
      input({
        expressionArr: ["1d20", "@strMod + 2 + @lvhalf + 3"],
        parts: ["1d20", "4 + 2 + 5 + 3"],
        formulaInnerData: { strMod: "4", lvhalf: "5" },
        natural: 10,
        total: 24,
      })
    );
    assert.deepEqual(tags, [
      { slug: "ability:str", value: 4 },
      { slug: "base", value: 5 },
      { slug: "halfLevel", value: 5 },
    ]);
  });

  it("falls back to one base tag when the formula is not a plain sum of known values", () => {
    const tags = withoutRefs(
      input({
        expressionArr: ["1d20", "@custom * 2 + @lvhalf"],
        parts: ["1d20", "3 * 2 + 5"],
        formulaInnerData: { lvhalf: "5" },
        natural: 10,
        total: 21,
      })
    );
    assert.deepEqual(tags, [{ slug: "base", value: 11 }]);
  });

  it("drops zero modifiers and puts the dialog bonus into a situational tag", () => {
    const tags = withoutRefs(
      input({
        expressionArr: ["1d20", "@wepAttack + @powerMod + @lvhalf", "@bonus"],
        parts: ["1d20", "(0) + 7 + 7", "@bonus"],
        formulaInnerData: { wepAttack: "(0)", powerMod: "7", lvhalf: "7" },
        natural: 10,
        total: 27,
      })
    );
    assert.deepEqual(tags, [
      { slug: "ability:con", value: 7 },
      { slug: "halfLevel", value: 7 },
      { slug: "situational", value: 3 },
    ]);
  });

  it("labels the system's collapsed common bonuses as situational", () => {
    const tags = withoutRefs(
      input({ expressionArr: ["1d20", "12", 2], parts: ["1d20", "12", 2], formulaInnerData: {}, natural: 10, total: 24 })
    );
    assert.deepEqual(tags, [
      { slug: "base", value: 12 },
      { slug: "situational", value: 2 },
    ]);
  });

  it("adds effect bonuses, common bonuses and ammunition after the base", () => {
    const tags = withoutRefs(
      input({
        expressionArr: ["1d20", "12", "@ammo", "@charge", "@powerEffectBonus", "@untypedEffectBonus"],
        parts: ["1d20", "12", "@ammo", "@charge", "1", "-2"],
        formulaInnerData: { powerEffectBonus: "1", untypedEffectBonus: "-2" },
        commonBonuses: { charge: { shouldApply: true, value: 1 } },
        ammoBonus: 1,
        effectCandidates: [
          { name: "Bless", type: "power", value: 1 },
          { name: "Weakened Aim", type: "untyped", value: -2 },
        ],
        natural: 10,
        total: 23,
      })
    );
    assert.deepEqual(tags, [
      { slug: "base", value: 12 },
      { slug: "effect:power", value: 1, label: "Bless" },
      { slug: "effect:untyped", value: -2, label: "Weakened Aim" },
      { slug: "common:charge", value: 1 },
      { slug: "ammo", value: 1 },
    ]);
  });

  it("reports what it could not read as 'other' so the tags always add up to the total", () => {
    const tags = withoutRefs(
      input({ expressionArr: ["1d20", "12", "1d4"], parts: ["1d20", "12", "1d4"], formulaInnerData: {}, natural: 10, total: 25 })
    );
    assert.deepEqual(tags, [
      { slug: "base", value: 12 },
      { slug: "other", value: 3 },
    ]);
    assert.equal(tags.reduce((sum, tag) => sum + tag.value, 0), 25 - 10);
  });

  it("skips the remainder when the roll has no d20", () => {
    const tags = withoutRefs(input({ expressionArr: ["12"], parts: ["12"], formulaInnerData: {}, natural: null, total: 12 }));
    assert.deepEqual(tags, [{ slug: "base", value: 12 }]);
  });
});

describe("attributeEffectBonus", () => {
  it("names the single effect that matches a typed bonus", () => {
    assert.deepEqual(
      attributeEffectBonus("power", 2, [
        { name: "Bless", type: "power", value: 1 },
        { name: "Battle Cry", type: "power", value: 2 },
        { name: "Sharp", type: "item", value: 2 },
      ]),
      [{ slug: "effect:power", value: 2, label: "Battle Cry" }]
    );
  });

  it("stays generic and lists the candidates when several effects match", () => {
    assert.deepEqual(
      attributeEffectBonus("power", 1, [
        { name: "Bless", type: "power", value: 1 },
        { name: "Inspire", type: "power", value: 1 },
      ]),
      [{ slug: "effect:power", value: 1, sources: ["Bless", "Inspire"] }]
    );
  });

  it("stays generic without candidates", () => {
    assert.deepEqual(attributeEffectBonus("feat", 1, []), [{ slug: "effect:feat", value: 1 }]);
  });

  it("splits an untyped bonus per effect when the candidates add up", () => {
    assert.deepEqual(
      attributeEffectBonus("untyped", 1, [
        { name: "Aid", type: "untyped", value: 2 },
        { name: "Shaken", type: "untyped", value: -1 },
      ]),
      [
        { slug: "effect:untyped", value: 2, label: "Aid" },
        { slug: "effect:untyped", value: -1, label: "Shaken" },
      ]
    );
  });

  it("keeps an untyped bonus whole when the candidates do not add up", () => {
    assert.deepEqual(
      attributeEffectBonus("untyped", 2, [
        { name: "Aid", type: "untyped", value: 2 },
        { name: "Elsewhere", type: "untyped", value: 3 },
      ]),
      [{ slug: "effect:untyped", value: 2, sources: ["Aid", "Elsewhere"] }]
    );
  });
});

describe("globalModifierCandidates", () => {
  it("names the effects behind an untyped global modifier and keeps the unexplained rest generic", () => {
    assert.deepEqual(
      globalModifierCandidates({ untyped: -1, feat: 0 }, [{ name: "Shaken", type: "untyped", value: -2 }], "Global"),
      [
        { name: "Shaken", type: "untyped", value: -2, always: true },
        { name: "Global", type: "untyped", value: 1, always: true },
      ]
    );
    assert.deepEqual(globalModifierCandidates({ untyped: -2 }, [{ name: "Shaken", type: "untyped", value: -2 }], "Global"), [
      { name: "Shaken", type: "untyped", value: -2, always: true },
    ]);
  });

  it("gives a typed global modifier to the effect that equals it, else to a generic candidate", () => {
    assert.deepEqual(globalModifierCandidates({ feat: 1 }, [{ name: "Expertise", type: "feat", value: 1 }], "Global"), [
      { name: "Expertise", type: "feat", value: 1, always: true },
    ]);
    assert.deepEqual(globalModifierCandidates({ feat: 2 }, [{ name: "Expertise", type: "feat", value: 1 }], "Global"), [
      { name: "Global", type: "feat", value: 2, always: true },
    ]);
  });

  it("keeps untyped effects that cancel out", () => {
    const named = [
      { name: "Attack Up +3", type: "untyped", value: 3 },
      { name: "Attack Down −3", type: "untyped", value: -3 },
    ];
    assert.deepEqual(globalModifierCandidates({ untyped: 0 }, named, "Global"), [
      { name: "Attack Up +3", type: "untyped", value: 3, always: true },
      { name: "Attack Down −3", type: "untyped", value: -3, always: true },
    ]);
  });

  it("returns nothing when every global modifier is zero", () => {
    assert.deepEqual(globalModifierCandidates({ untyped: 0, feat: 0 }, [], "Global"), []);
  });
});

describe("buildModifiers with modifiers that cancel out", () => {
  const cancelling = [
    { name: "Attack Up +3", type: "untyped", value: 3, always: true },
    { name: "Attack Down −3", type: "untyped", value: -3, always: true },
  ];

  it("lists untyped modifiers the system dropped because they add up to zero", () => {
    assert.deepEqual(withoutRefs(input({ effectCandidates: cancelling })), [
      { slug: "weapon", value: 6 },
      { slug: "ability:con", value: 7 },
      { slug: "halfLevel", value: 7 },
      { slug: "effect:untyped", value: 3, label: "Attack Up +3" },
      { slug: "effect:untyped", value: -3, label: "Attack Down −3" },
    ]);
  });

  it("does not list conditional bonuses or ones that do not cancel out", () => {
    const conditional = cancelling.map((candidate) => ({ name: candidate.name, type: candidate.type, value: candidate.value }));
    assert.equal(withoutRefs(input({ effectCandidates: conditional })).length, 3);
    assert.equal(withoutRefs(input({ effectCandidates: cancelling.slice(0, 1) })).length, 3);
  });
});

describe("buildModifiers formula references", () => {
  const refs = (modifierInput: ModifierInput): Record<string, unknown> =>
    Object.fromEntries(buildModifiers(modifierInput).map((tag) => [tag.label ?? tag.slug, tag.ref]));

  it("points each modifier at its part, variable and weapon term", () => {
    assert.deepEqual(
      refs(
        input({
          expressionArr: ["1d20", "@wepAttack + @powerMod + @lvhalf", "@bonus", "@comAdv", "@powerEffectBonus", "@untypedEffectBonus"],
          parts: ["1d20", "(3 + (3)) + 7 + 7", "@bonus", "@comAdv", "1", "-2"],
          formulaInnerData: { wepAttack: "(3 + (3))", powerMod: "7", lvhalf: "7", powerEffectBonus: "1", untypedEffectBonus: "-2" },
          weapon: { formula: "@profBonus + @enhance", values: { profBonus: 3, enhance: "(3)" } },
          commonBonuses: { comAdv: { shouldApply: true, value: 2 } },
          effectCandidates: [
            { name: "Bless", type: "power", value: 1 },
            { name: "Shaken", type: "untyped", value: -2 },
          ],
          natural: 12,
          total: 34,
        })
      ),
      {
        proficiency: { part: 1, inner: 0, term: 0, terms: 2 },
        enhancement: { part: 1, inner: 0, term: 1, terms: 2 },
        "ability:con": { part: 1, inner: 1 },
        halfLevel: { part: 1, inner: 2 },
        Bless: { part: 4 },
        Shaken: { part: 5 },
        "common:comAdv": { part: 3 },
        situational: { part: 2 },
      }
    );
  });

  it("points a part that is one number or one variable at the part itself", () => {
    assert.deepEqual(refs(input({ expressionArr: ["1d20", "12"], parts: ["1d20", "12"], formulaInnerData: {}, natural: 8, total: 20 })), {
      base: { part: 1 },
    });
    assert.deepEqual(
      refs(input({ expressionArr: ["1d20", "@wepAttack"], parts: ["1d20", "6"], formulaInnerData: { wepAttack: "6" }, natural: 8, total: 14 })),
      { weapon: { part: 1 } }
    );
  });

  it("skips the parts the system leaves out of the formula", () => {
    assert.deepEqual(
      refs(input({ expressionArr: ["1d20", "", "12"], parts: ["1d20", "", "12"], formulaInnerData: {}, natural: 8, total: 20 })),
      { base: { part: 1 } }
    );
  });

  it("gives the unexplained remainder no place in the formula", () => {
    assert.deepEqual(refs(input({ expressionArr: ["1d20", "12"], parts: ["1d20", "12"], formulaInnerData: {}, natural: 8, total: 23 })), {
      base: { part: 1 },
      other: undefined,
    });
  });
});
