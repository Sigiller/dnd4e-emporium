import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AttackFlag, AttackRollFlag } from "../src/attack/types.js";
import { buildCardView, isEmptyView, modifierLabel, type CardLabels, type Viewer } from "../src/chat/view.js";

const labels: CardLabels = {
  keywords: { fire: "Fire", arcane: "Arcane" },
  abilities: { con: "Constitution" },
  defences: { ac: "AC", wil: "Will" },
  commonBonuses: { comAdv: "Combat Advantage" },
  systemStates: { critical: "Critical Hit!", hit: "Probable Hit!" },
  localize: (key) => key.replace("dnd4e-attack-details.", ""),
  format: (key, data) => `${key.replace("dnd4e-attack-details.", "")}${JSON.stringify(data)}`,
};

function viewer(overrides: Partial<Viewer> = {}): Viewer {
  return { isGM: false, defenceVisibility: "owned", marginVisibility: "owned", showNpcModifiers: true, showKeywords: true, showModifiers: true, ...overrides };
}

function roll(overrides: Partial<AttackRollFlag> = {}): AttackRollFlag {
  return {
    target: { tokenId: "t1", playerOwned: false },
    defence: { key: "wil", value: 33, base: 33 },
    immune: false,
    natural: 10,
    total: 38,
    critRange: 20,
    fumbleRange: 1,
    systemHitState: "hit",
    modifiers: [
      { slug: "ability:con", value: 7 },
      { slug: "common:comAdv", value: 2 },
    ],
    ...overrides,
  };
}

function flag(overrides: Partial<AttackFlag> = {}): AttackFlag {
  return {
    v: 1,
    itemUuid: null,
    attackerPlayerOwned: true,
    keywords: [
      { kind: "keyword", key: "arcane" },
      { kind: "custom", key: "Spirit", label: "Spirit" },
      { kind: "damage", key: "fire" },
    ],
    rolls: [roll()],
    ...overrides,
  };
}

describe("buildCardView", () => {
  it("resolves keywords to their names and marks the damage types", () => {
    assert.deepEqual(buildCardView(flag(), viewer(), labels).keywords, [
      { text: "Arcane", damage: null },
      { text: "Spirit", damage: null },
      { text: "Fire", damage: "fire" },
    ]);
  });

  it("shows the GM the defence and margin of a monster target, marked GM-only", () => {
    const view = buildCardView(flag(), viewer({ isGM: true }), labels);
    assert.deepEqual(view.rolls[0]?.defence, { label: "Will", value: 33, base: null, tooltip: null, gmOnly: true });
    assert.equal(view.rolls[0]?.result?.label, "outcome.hit");
    assert.equal(view.rolls[0]?.result?.margin, "+5");
    assert.equal(view.rolls[0]?.result?.marginGmOnly, true);
  });

  it("hides a monster target's defence value and margin from players but keeps the outcome", () => {
    const view = buildCardView(flag(), viewer(), labels);
    assert.deepEqual(view.rolls[0]?.defence, { label: "Will", value: null, base: null, tooltip: null, gmOnly: false });
    assert.equal(view.rolls[0]?.result?.label, "outcome.hit");
    assert.equal(view.rolls[0]?.result?.margin, null);
  });

  it("shows players the defence of a player-owned target, with the base when adjusted", () => {
    const adjusted = roll({ target: { tokenId: "t1", playerOwned: true }, defence: { key: "ac", value: 26, base: 24 }, total: 24 });
    const view = buildCardView(flag({ rolls: [adjusted] }), viewer(), labels);
    assert.deepEqual(view.rolls[0]?.defence, {
      label: "AC",
      value: 26,
      base: 24,
      tooltip: 'defence.base{"base":24}, defence.thisAttack{"value":"+2"}',
      gmOnly: false,
    });
    assert.equal(view.rolls[0]?.result?.outcome, "miss");
    assert.equal(view.rolls[0]?.result?.margin, "−2");
    assert.equal(view.rolls[0]?.result?.marginGmOnly, false);
  });

  it("shows players the margin without the defence under the default settings, and marks only the defence for the GM", () => {
    const defaults = { defenceVisibility: "gm", marginVisibility: "all" } as const;
    const forPlayer = buildCardView(flag(), viewer(defaults), labels).rolls[0];
    assert.equal(forPlayer?.defence?.value, null);
    assert.equal(forPlayer?.result?.margin, "+5");
    assert.equal(forPlayer?.result?.marginGmOnly, false);
    const forGm = buildCardView(flag(), viewer({ isGM: true, ...defaults }), labels).rolls[0];
    assert.equal(forGm?.defence?.value, 33);
    assert.equal(forGm?.defence?.gmOnly, true);
    assert.equal(forGm?.result?.margin, "+5");
    assert.equal(forGm?.result?.marginGmOnly, false);
  });

  it("hides a detail that is switched off from the GM as well", () => {
    const view = buildCardView(flag(), viewer({ isGM: true, defenceVisibility: "off", marginVisibility: "off" }), labels).rolls[0];
    assert.deepEqual(view?.defence, { label: "Will", value: null, base: null, tooltip: null, gmOnly: false });
    assert.equal(view?.result?.label, "outcome.hit");
    assert.equal(view?.result?.margin, null);
    assert.equal(view?.result?.marginGmOnly, false);
  });

  it("notes an automatic hit and tells when the system labelled the roll differently", () => {
    const natural20 = roll({ natural: 20, total: 30, systemHitState: "critical" });
    const result = buildCardView(flag({ rolls: [natural20] }), viewer({ isGM: true }), labels).rolls[0]?.result;
    assert.equal(result?.outcome, "hit");
    assert.equal(result?.note, "outcome.natural20");
    assert.equal(result?.tooltip, 'outcome.systemDiffers{"text":"Critical Hit!"}');
  });

  it("names the target's temporary effects in the defence tooltip", () => {
    const adjustments = [
      { label: "Defense Up +2", value: 2 },
      { label: "Defense Down \u22125", value: -5 },
    ];
    const withStatuses = roll({ defence: { key: "ac", value: 21, base: 22, adjustments } });
    const defence = buildCardView(flag({ rolls: [withStatuses] }), viewer({ isGM: true }), labels).rolls[0]?.defence;
    assert.equal(defence?.value, 21);
    assert.equal(defence?.base, 22);
    assert.equal(defence?.tooltip, 'defence.base{"base":22}, Defense Up +2, Defense Down \u22125, defence.thisAttack{"value":"+2"}');
  });

  it("strikes nothing through when the target's effects cancel out, but still names them", () => {
    const adjustments = [
      { label: "Defense Up +2", value: 2 },
      { label: "Defense Down \u22122", value: -2 },
    ];
    const defence = buildCardView(flag({ rolls: [roll({ defence: { key: "ac", value: 22, base: 22, adjustments } })] }), viewer({ isGM: true }), labels)
      .rolls[0]?.defence;
    assert.equal(defence?.base, null);
    assert.equal(defence?.tooltip, 'defence.base{"base":22}, Defense Up +2, Defense Down \u22122');
  });

  it("has no result or defence for a roll without a target but keeps its modifiers", () => {
    const untargeted = roll({ target: null, defence: null, systemHitState: "" });
    const view = buildCardView(flag({ rolls: [untargeted] }), viewer(), labels);
    assert.equal(view.rolls[0]?.defence, null);
    assert.equal(view.rolls[0]?.result, null);
    assert.deepEqual(view.rolls[0]?.modifiers, [
      { text: "Constitution +7", tooltip: null, ref: null },
      { text: "Combat Advantage +2", tooltip: null, ref: null },
    ]);
  });

  it("hides a monster's modifiers from players when the setting is off", () => {
    const npc = flag({ attackerPlayerOwned: false });
    assert.deepEqual(buildCardView(npc, viewer({ showNpcModifiers: false }), labels).rolls[0]?.modifiers, []);
    const forGm = buildCardView(npc, viewer({ isGM: true, showNpcModifiers: false }), labels).rolls[0];
    assert.equal(forGm?.modifiers.length, 2);
    assert.equal(forGm?.modifiersGmOnly, true);
  });

  it("drops keywords and modifiers the user switched off", () => {
    const view = buildCardView(flag(), viewer({ showKeywords: false, showModifiers: false }), labels);
    assert.deepEqual(view.keywords, []);
    assert.deepEqual(view.rolls[0]?.modifiers, []);
    assert.equal(isEmptyView(view), false);
    const bare = buildCardView(flag({ rolls: [roll({ target: null, defence: null })] }), viewer({ showKeywords: false, showModifiers: false }), labels);
    assert.equal(isEmptyView(bare), true);
  });

  it("shows only the defence name for an immune target", () => {
    const immune = roll({ immune: true, systemHitState: "immune" });
    const view = buildCardView(flag({ rolls: [immune] }), viewer({ isGM: true }), labels);
    assert.equal(view.rolls[0]?.defence?.value, null);
    assert.equal(view.rolls[0]?.result?.outcome, "immune");
    assert.equal(view.rolls[0]?.result?.margin, null);
  });
});

describe("modifierLabel", () => {
  it("names each kind of modifier", () => {
    assert.equal(modifierLabel({ slug: "ability:con", value: 1 }, labels), "Constitution");
    assert.equal(modifierLabel({ slug: "ability:form", value: 1 }, labels), "modifier.ability");
    assert.equal(modifierLabel({ slug: "common:comAdv", value: 2 }, labels), "Combat Advantage");
    assert.equal(modifierLabel({ slug: "effect:power", value: 1 }, labels), "modifier.effect.power");
    assert.equal(modifierLabel({ slug: "effect:power", value: 1, label: "Bless" }, labels), "Bless");
    assert.equal(modifierLabel({ slug: "var:atkMod", value: 1 }, labels), "@atkMod");
    assert.equal(modifierLabel({ slug: "halfLevel", value: 7 }, labels), "modifier.halfLevel");
    assert.equal(modifierLabel({ slug: "situational", value: 2 }, labels), "modifier.situational");
  });

  it("lists possible sources in the tooltip", () => {
    const tagged = flag({ rolls: [roll({ modifiers: [{ slug: "effect:power", value: 1, sources: ["Bless", "Inspire"] }] })] });
    assert.deepEqual(buildCardView(tagged, viewer(), labels).rolls[0]?.modifiers, [
      { text: "modifier.effect.power +1", tooltip: 'modifier.sources{"sources":"Bless, Inspire"}', ref: null },
    ]);
  });

  it("passes on the modifier's place in the formula", () => {
    const tagged = flag({ rolls: [roll({ modifiers: [{ slug: "halfLevel", value: 7, ref: { part: 1, inner: 2 } }] })] });
    assert.deepEqual(buildCardView(tagged, viewer(), labels).rolls[0]?.modifiers[0]?.ref, { part: 1, inner: 2 });
  });

  it("does not repeat a value the effect's name already ends with", () => {
    const text = (label: string, value: number): string | undefined =>
      buildCardView(flag({ rolls: [roll({ modifiers: [{ slug: "effect:untyped", value, label }] })] }), viewer(), labels).rolls[0]?.modifiers[0]?.text;
    assert.equal(text("Attack Up +2", 2), "Attack Up +2");
    assert.equal(text("Attack Down \u22123", -3), "Attack Down \u22123");
    assert.equal(text("Attack Up +2", 1), "Attack Up +2 +1");
    assert.equal(text("Bless", 1), "Bless +1");
    assert.equal(text("+2", 2), "+2 +2");
  });
});
