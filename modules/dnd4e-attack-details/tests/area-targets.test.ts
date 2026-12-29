import assert from "node:assert/strict";
import { test } from "node:test";
import { afterTemplate, areaTargetRule, isAreaTargeting, isOwnTargetMode, ownModeRule, pickAreaTargets, readTargetLine, templateLasts, type AreaCandidate } from "../src/templates/area-targets.js";

test("reads the side a Target line names", () => {
  assert.equal(readTargetLine("Each enemy in burst").group, "enemies");
  assert.equal(readTargetLine("Each enemy in the burst you can see").group, "enemies");
  assert.equal(readTargetLine("One or two enemies in blast").group, "enemies");
  assert.equal(readTargetLine("Each ally in burst").group, "allies");
  assert.equal(readTargetLine("You and each ally in burst").group, "allies");
  assert.equal(readTargetLine("Each creature in burst").group, "all");
  assert.equal(readTargetLine("").group, "all");
  assert.equal(readTargetLine("Each ally and each enemy in burst").group, "all");
  assert.equal(readTargetLine("Каждый враг во вспышке").group, "enemies");
  assert.equal(readTargetLine("Вы и каждый союзник во вспышке").group, "allies");
});

test("does not take other words for a side", () => {
  // "rally", "really", "enemyless" hold the letters but are not the words
  assert.equal(readTargetLine("Each creature that can rally").group, "all");
  assert.equal(readTargetLine("Each creature really close").group, "all");
});

test("notices a Target line that names the user", () => {
  assert.equal(readTargetLine("You and each ally in burst").namesSelf, true);
  assert.equal(readTargetLine("You or one ally in burst").namesSelf, true);
  assert.equal(readTargetLine("One ally or you").namesSelf, true);
  assert.equal(readTargetLine("You").namesSelf, true);
  assert.equal(readTargetLine("Each ally in burst").namesSelf, false);
  assert.equal(readTargetLine("Вы и каждый союзник во вспышке").namesSelf, true);
  assert.equal(readTargetLine("Каждый союзник во вспышке или вы").namesSelf, true);
  assert.equal(readTargetLine("Каждый союзник во вспышке").namesSelf, false);
});

test("a mention of the user that does not make it a target is passed over", () => {
  assert.equal(readTargetLine("Each enemy you can see in the burst").namesSelf, false);
  assert.equal(readTargetLine("One enemy you can see in the burst").namesSelf, false);
  assert.equal(readTargetLine("Each creature in burst other than yourself").namesSelf, false);
  assert.equal(readTargetLine("Each creature adjacent to you").namesSelf, false);
  // "вы" inside a word is not the pronoun
  assert.equal(readTargetLine("Каждый враг во вспышке").namesSelf, false);
  assert.equal(readTargetLine("Каждый враг, которого вы видите").namesSelf, false);
});

test("takes the targets from the Target line by default", () => {
  assert.deepEqual(areaTargetRule("text", { target: "Each enemy in burst", rangeType: "closeBurst" }), { group: "enemies", includeSelf: false });
  assert.deepEqual(areaTargetRule("text", { target: "Each ally in burst", rangeType: "closeBurst" }), { group: "allies", includeSelf: false });
  assert.deepEqual(areaTargetRule("text", { target: "You and each ally in burst", rangeType: "closeBurst" }), { group: "allies", includeSelf: true });
});

test("a close power spares its user, an area power does not", () => {
  assert.deepEqual(areaTargetRule("text", { target: "Each creature in burst", rangeType: "closeBurst" }), { group: "all", includeSelf: false });
  assert.deepEqual(areaTargetRule("text", { target: "Each creature in blast", rangeType: "closeBlast" }), { group: "all", includeSelf: false });
  assert.deepEqual(areaTargetRule("text", { target: "Each creature in burst", rangeType: "rangeBurst" }), { group: "all", includeSelf: true });
  assert.deepEqual(areaTargetRule("text", { target: null, rangeType: "rangeBlast" }), { group: "all", includeSelf: true });
});

test("a fixed setting overrides the Target line, and off targets nobody", () => {
  assert.deepEqual(areaTargetRule("all", { target: "Each enemy in burst", rangeType: "closeBurst" }), { group: "all", includeSelf: false });
  assert.deepEqual(areaTargetRule("enemies", { target: "Each creature in burst", rangeType: "rangeBurst" }), { group: "enemies", includeSelf: false });
  assert.equal(areaTargetRule("off", { target: "Each enemy in burst", rangeType: "closeBurst" }), null);
});

test("knows the values of the setting", () => {
  assert.equal(isAreaTargeting("text"), true);
  assert.equal(isAreaTargeting("off"), true);
  assert.equal(isAreaTargeting("allies"), false);
  assert.equal(isAreaTargeting(undefined), false);
});

test("a power's own Auto Target mode decides with its Include Self box", () => {
  assert.deepEqual(ownModeRule("all", true), { group: "all", includeSelf: true });
  assert.deepEqual(ownModeRule("all", false), { group: "all", includeSelf: false });
  assert.deepEqual(ownModeRule("allies", true), { group: "allies", includeSelf: true });
  assert.deepEqual(ownModeRule("allies", false), { group: "allies", includeSelf: false });
  assert.deepEqual(ownModeRule("enemies", true), { group: "enemies", includeSelf: false });
});

test("knows the system's modes that target somebody", () => {
  assert.equal(isOwnTargetMode("all"), true);
  assert.equal(isOwnTargetMode("allies"), true);
  assert.equal(isOwnTargetMode("enemies"), true);
  assert.equal(isOwnTargetMode("none"), false);
  assert.equal(isOwnTargetMode(undefined), false);
});

function token(id: string, disposition: number, options: Partial<AreaCandidate> = {}): AreaCandidate {
  return { id, disposition, self: false, dead: false, unseen: false, ...options };
}

const IN_AREA = [token("pc", 1), token("self", 1, { self: true }), token("orc", -1), token("goblin", -1), token("merchant", 0)];

test("targets the side the rule names", () => {
  assert.deepEqual(pickAreaTargets(IN_AREA, { group: "enemies", includeSelf: false }, 1), ["orc", "goblin"]);
  assert.deepEqual(pickAreaTargets(IN_AREA, { group: "allies", includeSelf: false }, 1), ["pc"]);
  assert.deepEqual(pickAreaTargets(IN_AREA, { group: "allies", includeSelf: true }, 1), ["pc", "self"]);
  assert.deepEqual(pickAreaTargets(IN_AREA, { group: "all", includeSelf: false }, 1), ["pc", "orc", "goblin", "merchant"]);
  assert.deepEqual(pickAreaTargets(IN_AREA, { group: "all", includeSelf: true }, 1), ["pc", "self", "orc", "goblin", "merchant"]);
});

test("a monster's enemies are the player characters", () => {
  const area = [token("pc", 1), token("orc", -1), token("self", -1, { self: true }), token("merchant", 0)];
  assert.deepEqual(pickAreaTargets(area, { group: "enemies", includeSelf: false }, -1), ["pc"]);
  assert.deepEqual(pickAreaTargets(area, { group: "allies", includeSelf: false }, -1), ["orc"]);
});

test("a neutral creature's enemies are all who are not neutral", () => {
  assert.deepEqual(pickAreaTargets(IN_AREA, { group: "enemies", includeSelf: false }, 0), ["pc", "orc", "goblin"]);
});

test("leaves out the dead and the tokens the user cannot see", () => {
  const area = [token("orc", -1), token("corpse", -1, { dead: true }), token("lurker", -1, { unseen: true })];
  assert.deepEqual(pickAreaTargets(area, { group: "all", includeSelf: true }, 1), ["orc"]);
  assert.deepEqual(pickAreaTargets([], { group: "all", includeSelf: true }, 1), []);
});

test("a plain burst or blast goes away after the roll", () => {
  assert.equal(templateLasts({ rangeType: "closeBurst", effectType: { zone: false, fear: true } }, 0), false);
  assert.equal(templateLasts({ rangeType: "rangeBurst" }, 0), false);
  assert.equal(templateLasts({ rangeType: "closeBlast", sustain: { actionType: "" } }, 0), false);
});

test("a zone, a conjuration, an aura, a wall and a sustained power keep their template", () => {
  assert.equal(templateLasts({ rangeType: "rangeBurst", effectType: { zone: true } }, 0), true);
  assert.equal(templateLasts({ rangeType: "rangeBurst", effectType: { conjuration: true } }, 0), true);
  assert.equal(templateLasts({ rangeType: "closeBurst", effectType: { aura: true } }, 0), true);
  assert.equal(templateLasts({ rangeType: "wall" }, 0), true);
  assert.equal(templateLasts({ rangeType: "rangeBurst", sustain: { actionType: "minor" } }, 0), true);
});

test("a template with a region behaviour stays", () => {
  assert.equal(templateLasts({ rangeType: "closeBurst" }, 1), true);
});

test("a template that targeted somebody opens the attack of a power that has one", () => {
  const state = { enabled: true, hasAttack: true, targets: 2, systemRolls: false, dialogOpen: false };
  assert.equal(afterTemplate(state), "attack");
  assert.equal(afterTemplate({ ...state, targets: 0 }), "noTargets");
});

test("no attack dialog when it is switched off, the power has no attack, the system rolls or a dialog is open", () => {
  const state = { enabled: true, hasAttack: true, targets: 2, systemRolls: false, dialogOpen: false };
  assert.equal(afterTemplate({ ...state, enabled: false }), "nothing");
  assert.equal(afterTemplate({ ...state, hasAttack: false }), "nothing");
  assert.equal(afterTemplate({ ...state, hasAttack: false, targets: 0 }), "nothing");
  assert.equal(afterTemplate({ ...state, systemRolls: true }), "nothing");
  assert.equal(afterTemplate({ ...state, dialogOpen: true }), "nothing");
  assert.equal(afterTemplate({ ...state, dialogOpen: true, targets: 0 }), "nothing");
});
