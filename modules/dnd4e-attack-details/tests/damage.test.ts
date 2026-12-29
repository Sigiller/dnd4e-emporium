import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildDamageFlag, damageGroups, missingTermTypes, readDamageFlag, termTypes, type DamageRollSnapshot, type DamageSnapshot, type DamageTerm } from "../src/damage/flag.js";
import { effectiveTypes, tidyFormula, tidyPieces, topLevelOperators } from "../src/damage/formula.js";
import { buildDamageModifiers, type DamageModifierInput } from "../src/damage/modifiers.js";

function input(overrides: Partial<DamageModifierInput> = {}): DamageModifierInput {
  return {
    expressionArr: ["@powBase + @powerMod + @wepDamage"],
    parts: ["(1d8 + 7 + ((3)))[psychic]"],
    formulaInnerData: { powBase: "1d8", powerMod: "7", wepDamage: "((3))", powMax: "8", wepCritBonus: "(3d8[psychic])" },
    abilityKey: "con",
    weapon: { formula: "@enhance", values: { enhance: "(3)" } },
    implement: null,
    effectCandidates: [],
    dialogBonus: null,
    ...overrides,
  };
}

describe("tidyFormula", () => {
  it("drops damage type tags and the brackets left by substitution", () => {
    assert.equal(tidyFormula("(1d8 + 7 + ((3)))[psychic]"), "1d8 + 7 + 3");
    assert.equal(tidyFormula("(3d8[psychic])"), "3d8");
    assert.equal(tidyFormula("(7)[psychic]"), "7");
  });

  it("drops the brackets of groups that are only added", () => {
    assert.equal(tidyFormula("(1d8 + 5)[fire] + (1d6)[cold]"), "1d8 + 5 + 1d6");
    assert.equal(tidyFormula("(1d8[psychic] + 7[psychic] + ((3))[psychic])[psychic] + (2[psychic])[psychic] + (1[psychic])[psychic]"), "1d8 + 7 + 3 + 2 + 1");
    assert.equal(tidyFormula("(8 + 7 + ((3)) + (3d8[psychic]))[psychic] + (2)"), "8 + 7 + 3 + 3d8 + 2");
    assert.equal(tidyFormula("2 + (1d6 - 1) - 3"), "2 + 1d6 - 1 - 3");
  });

  it("tidies an attack formula the same way", () => {
    assert.deepEqual(tidyPieces(["1d20", " + ", "(3 + (3))", " + ", "7", " + ", "7", " + ", "0"]), ["1d20", " + ", "3 + 3", " + ", "7", " + ", "7", "", ""]);
    assert.equal(tidyFormula("1d20 + (3 + (3)) + 7 + (-2) + 2"), "1d20 + 3 + 3 + 7 + (-2) + 2");
    assert.equal(tidyFormula("(-2) + 1d20"), "-2 + 1d20");
  });

  it("keeps the brackets that change the result", () => {
    assert.equal(tidyFormula("((1d8 + 7)/2)"), "(1d8 + 7)/2");
    assert.equal(tidyFormula("10 - (1d6 + 2)"), "10 - (1d6 + 2)");
    assert.equal(tidyFormula("(1d8 + 2) * 2 + (3)"), "(1d8 + 2) * 2 + 3");
    assert.equal(tidyFormula("max(1d8 + 0, 2) + (1 + 2)"), "max(1d8 + 0, 2) + 1 + 2");
  });

  it("drops the empty bonus of the roll dialog", () => {
    assert.equal(tidyFormula("(8 + 7 + ((3)))[psychic] + (0) + (2[psychic])[psychic]"), "8 + 7 + 3 + 2");
    assert.equal(tidyFormula("(1d8 + 7)[psychic] + (0)"), "1d8 + 7");
    assert.equal(tidyFormula("1d8 - 0 + 10 + 0.5 + 0d6"), "1d8 + 10 + 0.5 + 0d6");
    assert.equal(tidyFormula("(0)"), "0");
  });
});

describe("tidyPieces", () => {
  it("keeps every piece of text in its place", () => {
    // The text nodes of the system's line: brackets and operators between the spans of the variables.
    assert.deepEqual(tidyPieces(["(", "1d8", " + ", "7", " + ", "((3))", ")[psychic] + ", "(0)", " + ", "(2[psychic])", "[psychic]"]), [
      "",
      "1d8",
      " + ",
      "7",
      " + ",
      "3",
      "",
      "",
      " + ",
      "2",
      "",
    ]);
  });

  it("finds brackets and tags that are split between pieces", () => {
    assert.deepEqual(tidyPieces(["(", "3", ") + (1d6[fi", "re]", ")"]), ["", "3", " + 1d6", "", ""]);
  });
});

describe("buildDamageModifiers", () => {
  it("names the dice, the ability and the weapon's enhancement, each with its place in the formula", () => {
    assert.deepEqual(buildDamageModifiers(input()), [
      { slug: "damageDice", value: 0, text: "1d8", ref: { part: 0, inner: 0 } },
      { slug: "ability:con", value: 7, ref: { part: 0, inner: 1 } },
      { slug: "enhancement", value: 3, ref: { part: 0, inner: 2, term: 0, terms: 1 } },
    ]);
  });

  it("reads a critical hit: maximized dice and the weapon's critical dice", () => {
    const crit = input({
      expressionArr: ["@powMax + @powerMod + @wepDamage + @wepCritBonus"],
      parts: ["(8 + 7 + ((3)) + (3d8[psychic]))[psychic]"],
    });
    assert.deepEqual(
      buildDamageModifiers(crit).map((tag) => [tag.slug, tag.text ?? tag.value]),
      [
        ["maxDice", 8],
        ["ability:con", 7],
        ["enhancement", 3],
        ["critBonus", "3d8"],
      ]
    );
  });

  it("leaves out terms worth nothing and keeps a single variable's part as a whole", () => {
    const tags = buildDamageModifiers(input({ expressionArr: ["@powerMod"], parts: ["(7)[psychic]"], formulaInnerData: { powerMod: "7" }, weapon: null }));
    assert.deepEqual(tags, [{ slug: "ability:con", value: 7, ref: { part: 0 } }]);
    const unarmed = buildDamageModifiers(input({ formulaInnerData: { powBase: "1d8", powerMod: "7", wepDamage: "0" }, weapon: null }));
    assert.deepEqual(
      unarmed.map((tag) => tag.slug),
      ["damageDice", "ability:con"]
    );
  });

  it("reads a monster's written-out formula as dice and a flat bonus", () => {
    const monster = input({ expressionArr: ["@powBase + 3"], parts: ["(4d4 + 3)[physical]"], formulaInnerData: { powBase: "4d4" }, abilityKey: null, weapon: null });
    assert.deepEqual(buildDamageModifiers(monster), [
      { slug: "damageDice", value: 0, text: "4d4", ref: { part: 0, inner: 0 } },
      { slug: "damageBonus", value: 3, ref: { part: 0 } },
    ]);
  });

  it("keeps the weapon's bonus whole when it does not add up to its formula", () => {
    const tags = buildDamageModifiers(input({ weapon: { formula: "@enhance", values: { enhance: "(2)" } } }));
    assert.deepEqual(tags[2], { slug: "weapon", value: 3, ref: { part: 0, inner: 2 } });
  });

  it("names the parts the system adds around the formula", () => {
    const tags = buildDamageModifiers(
      input({
        expressionArr: ["@powBase + @powerMod", "@extraDamage", "@featEffectBonus", "@untypedEffectBonus", "@bonus"],
        parts: ["(1d8 + 7)[fire]", "(1d6)[cold]", "@featEffectBonus", "@untypedEffectBonus", "(2)"],
        formulaInnerData: { powBase: "1d8", powerMod: "7", featEffectBonus: "2", untypedEffectBonus: "1" },
        weapon: null,
        effectCandidates: [
          { name: "Weapon Focus", type: "feat", value: 2 },
          { name: "Bless", type: "untyped", value: 1 },
        ],
      })
    );
    assert.deepEqual(tags.slice(2), [
      { slug: "extraDamage", value: 0, text: "1d6", ref: { part: 1 } },
      { slug: "effect:feat", value: 2, label: "Weapon Focus", ref: { part: 2 } },
      { slug: "effect:untyped", value: 1, label: "Bless", ref: { part: 3 } },
      { slug: "situational", value: 2, ref: { part: 4 } },
    ]);
  });

  it("takes the dialog bonus of a critical or miss roll from the roll data and drops an empty one", () => {
    const crit = { expressionArr: ["@powMax + @powerMod", "@bonus"], parts: ["(8 + 7)[psychic]", "@bonus"], formulaInnerData: { powMax: "8", powerMod: "7" }, weapon: null };
    assert.equal(buildDamageModifiers(input({ ...crit, dialogBonus: 0 })).length, 2);
    assert.equal(buildDamageModifiers(input(crit)).length, 2);
    assert.deepEqual(buildDamageModifiers(input({ ...crit, dialogBonus: "2" }))[2], { slug: "situational", value: 2, ref: { part: 1 } });
    assert.deepEqual(buildDamageModifiers(input({ ...crit, dialogBonus: "1d6[fire]" }))[2], { slug: "situational", value: 0, text: "1d6", ref: { part: 1 } });
  });

  it("reads a flat amount that carries a damage type tag as a number", () => {
    const tags = buildDamageModifiers(input({ expressionArr: ["@powBase", "@pow2ndryDamage"], parts: ["(1d8)[psychic]", "(2)[cold,lightning]"], formulaInnerData: { powBase: "1d8" }, weapon: null }));
    assert.deepEqual(tags[1], { slug: "secondaryDamage", value: 2, ref: { part: 1 } });
  });

  it("leaves out a variable the system gave no value for", () => {
    const tags = buildDamageModifiers(input({ expressionArr: ["@powBase + @highCrit", "@extraDamage"], parts: ["(1d8 + 1d10)", "@extraDamage"], formulaInnerData: { powBase: "1d8" } }));
    assert.deepEqual(tags, [{ slug: "damageDice", value: 0, text: "1d8", ref: { part: 0, inner: 0 } }]);
  });

  it("falls back to the whole formula when the roll has no expression of its own", () => {
    const miss = input({ expressionArr: ["(1d8 + 7 + ((3)))[psychic]"], parts: ["(1d8 + 7 + ((3)))[psychic]"] });
    assert.deepEqual(buildDamageModifiers(miss), [{ slug: "damageDice", value: 0, text: "1d8 + 7 + 3", ref: { part: 0 } }]);
  });
});

describe("damageGroups", () => {
  const psychic = (total: number): DamageTerm => ({ flavor: "psychic", total });
  const plus: DamageTerm = { operator: "+" };

  it("adds up the terms of each damage type", () => {
    assert.deepEqual(damageGroups([{ flavor: "fire", total: 9 }, plus, { flavor: "cold", total: 4 }, plus, { flavor: "fire", total: 2 }]), [
      { types: ["fire"], total: 11 },
      { types: ["cold"], total: 4 },
    ]);
  });

  it("keeps several types on one term together", () => {
    assert.deepEqual(damageGroups([{ flavor: "fire, cold", total: 7 }, plus, psychic(3)]), [
      { types: ["fire", "cold"], total: 7 },
      { types: ["psychic"], total: 3 },
    ]);
  });

  it("spreads damage without a type over the typed terms, as dnd4e does when it applies the roll", () => {
    assert.deepEqual(damageGroups([psychic(16), plus, { total: 2 }]), [{ types: ["psychic"], total: 18 }]);
    assert.deepEqual(damageGroups([psychic(10), plus, { flavor: "fire", total: 4 }, plus, { total: 3 }]), [
      { types: ["psychic"], total: 12 },
      { types: ["fire"], total: 5 },
    ]);
  });

  it("calls a roll without any type physical damage", () => {
    assert.deepEqual(damageGroups([{ total: 9 }, plus, { total: 2 }]), [{ types: ["physical"], total: 11 }]);
  });

  it("finds the types inside the brackets dnd4e puts around a critical formula", () => {
    const crit: DamageTerm[] = [{ total: 34, inner: [{ flavor: "psychic", total: 34, inner: [psychic(8), plus, psychic(26)] }] }, plus, { total: 2, inner: [{ total: 2 }] }];
    assert.deepEqual(damageGroups(crit), [{ types: ["psychic"], total: 36 }]);
    assert.deepEqual(termTypes(crit), [["psychic"], []]);
  });

  it("subtracts a term after a minus, brackets included", () => {
    assert.deepEqual(damageGroups([psychic(10), { operator: "-" }, { total: 5, inner: [{ flavor: "fire", total: 3 }, plus, { flavor: "fire", total: 2 }] }]), [
      { types: ["psychic"], total: 10 },
      { types: ["fire"], total: -5 },
    ]);
  });

  it("gives no groups for a roll that is not a plain sum", () => {
    assert.deepEqual(damageGroups([{ flavor: "fire", total: 9 }, { operator: "/" }, { total: 2 }]), []);
    assert.deepEqual(damageGroups([{ flavor: "fire" }]), []);
  });
});

describe("termTypes", () => {
  it("lists the types of each top-level term", () => {
    assert.deepEqual(termTypes([{ flavor: "psychic", total: 14 }, { operator: "+" }, { flavor: "cold,lightning", total: 2 }, { operator: "+" }, { total: 0 }]), [
      ["psychic"],
      ["cold", "lightning"],
      [],
    ]);
  });

  it("gives brackets that mix types none of their own", () => {
    assert.deepEqual(termTypes([{ total: 9, inner: [{ flavor: "fire", total: 5 }, { operator: "+" }, { flavor: "cold", total: 4 }] }]), [[]]);
  });
});

describe("missingTermTypes", () => {
  const plus: DamageTerm = { operator: "+" };

  it("names the type of the brackets around a critical formula, and of nothing else", () => {
    const crit: DamageTerm[] = [
      { total: 34, inner: [{ flavor: "psychic", total: 34, inner: [{ flavor: "psychic", total: 8 }, plus, { flavor: "psychic", total: 26 }] }] },
      plus,
      { total: 2, inner: [{ total: 2 }] },
      plus,
      { flavor: "fire", total: 3 },
    ];
    assert.deepEqual(missingTermTypes(crit), ["psychic", null, null, null, null]);
  });

  it("keeps several types of one term together", () => {
    assert.deepEqual(missingTermTypes([{ total: 5, inner: [{ flavor: "cold,lightning", total: 5 }] }]), ["cold,lightning"]);
  });

  it("leaves brackets that mix types, and terms that have their tag, alone", () => {
    assert.deepEqual(missingTermTypes([{ total: 9, inner: [{ flavor: "fire", total: 5 }, plus, { flavor: "cold", total: 4 }] }, plus, { flavor: "fire", total: 1, inner: [{ total: 1 }] }]), [
      null,
      null,
      null,
    ]);
  });
});

describe("topLevelOperators", () => {
  it("finds the signs between the terms, outside brackets and type tags", () => {
    assert.deepEqual(topLevelOperators(["(", "1d8", " + ", "7", ")[psychic] + ", "(1d6)", "[fire,cold] - ", "2"]), [
      { piece: 4, offset: 11 },
      { piece: 6, offset: 12 },
    ]);
    assert.deepEqual(topLevelOperators(["(4d4 + 3)[physical]"]), []);
  });

  it("leaves a sign that belongs to a number alone", () => {
    assert.deepEqual(topLevelOperators(["-2 + ", "3", " + -1"]), [
      { piece: 0, offset: 3 },
      { piece: 2, offset: 1 },
    ]);
  });

  it("gives up on a formula that multiplies or divides at the top level", () => {
    assert.equal(topLevelOperators(["(1d8 + 7)/2"]), null);
    assert.deepEqual(topLevelOperators(["((1d8 + 7)/2)"]), []);
  });
});

describe("effectiveTypes", () => {
  it("draws a term without a type with the typed term before it, or after it at the start", () => {
    assert.deepEqual(effectiveTypes([["psychic"], [], ["fire"], []]), [["psychic"], ["psychic"], ["fire"], ["fire"]]);
    assert.deepEqual(effectiveTypes([[], ["fire"]]), [["fire"], ["fire"]]);
  });

  it("draws a roll without any type as physical damage", () => {
    assert.deepEqual(effectiveTypes([[], []]), [["physical"], ["physical"]]);
    assert.deepEqual(effectiveTypes([]), []);
  });
});

describe("buildDamageFlag", () => {
  const snapshot: DamageSnapshot = {
    itemUuid: "Actor.a.Item.i",
    attackerPlayerOwned: true,
    keywords: [{ kind: "damage", key: "psychic" }],
    abilityKey: "con",
    hitFormula: "@powBase + @powerMod + @wepDamage",
    weapon: { formula: "@enhance", values: { enhance: "(3)" } },
    implement: null,
    effectCandidates: [],
  };
  const roll: DamageRollSnapshot = {
    expressionArr: ["@powBase + @powerMod + @wepDamage"],
    parts: ["(1d8 + 7 + ((3)))[psychic]"],
    formulaInnerData: { powBase: "1d8", powerMod: "7", wepDamage: "((3))" },
    hitType: "crit",
    divisor: 1,
    terms: [{ flavor: "psychic", total: 12 }],
  };

  it("stores the hit type, the modifiers and the damage by type, and reads back", () => {
    const flag = buildDamageFlag(snapshot, roll);
    assert.equal(flag.hitType, "crit");
    assert.equal(flag.modifiers.length, 3);
    assert.deepEqual(flag.groups, [{ types: ["psychic"], total: 12 }]);
    assert.deepEqual(flag.termTypes, [["psychic"]]);
    assert.deepEqual(readDamageFlag(JSON.parse(JSON.stringify(flag))), flag);
  });

  it("reads the dialog bonus of a critical roll off the roll's terms", () => {
    const crit: DamageRollSnapshot = {
      ...roll,
      expressionArr: ["@powMax + @powerMod", "@bonus", "@featEffectBonus"],
      parts: ["(8 + 7)[psychic]", "@bonus", "2"],
      formulaInnerData: { powMax: "8", powerMod: "7", featEffectBonus: "2" },
      terms: [{ flavor: "psychic", total: 15, formula: "(8 + 7)" }, { operator: "+" }, { total: 2, formula: "(2)" }, { operator: "+" }, { total: 2, formula: "(2)" }],
    };
    assert.deepEqual(buildDamageFlag(snapshot, crit).modifiers[2], { slug: "situational", value: 2, ref: { part: 1 } });
    const none = { ...crit, terms: [{ flavor: "psychic", total: 15 }, { operator: "+" }, { total: 0, formula: "(0)" }, { operator: "+" }, { total: 2 }] };
    assert.deepEqual(
      buildDamageFlag(snapshot, none).modifiers.map((tag) => tag.slug),
      ["maxDice", "ability:con", "effect:feat"]
    );
  });

  it("breaks half damage on a miss down by the power's hit formula", () => {
    const miss: DamageRollSnapshot = { ...roll, hitType: "miss", divisor: 2, expressionArr: ["(1d8 + 7 + ((3)))[psychic]"] };
    const flag = buildDamageFlag(snapshot, miss);
    assert.deepEqual(
      flag.modifiers.map((tag) => [tag.slug, tag.text ?? tag.value]),
      [
        ["damageDice", "1d8"],
        ["ability:con", 7],
        ["enhancement", 3],
      ]
    );
    // A miss formula of its own is not the hit formula; it stays whole.
    const other = buildDamageFlag(snapshot, { ...miss, expressionArr: ["(2d6 + 7)[psychic]"], parts: ["(2d6 + 7)[psychic]"] });
    assert.deepEqual(other.modifiers, [{ slug: "damageDice", value: 0, text: "2d6 + 7", ref: { part: 0 } }]);
  });

  it("treats an unknown hit type as a normal hit and rejects other shapes", () => {
    assert.equal(buildDamageFlag(snapshot, { ...roll, hitType: "heal" }).hitType, "normal");
    assert.equal(readDamageFlag({ v: 99, modifiers: [], keywords: [], groups: [] }), null);
    assert.equal(readDamageFlag(null), null);
  });
});
