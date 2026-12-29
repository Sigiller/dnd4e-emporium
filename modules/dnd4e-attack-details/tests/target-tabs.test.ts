import assert from "node:assert/strict";
import { test } from "node:test";
import { applyToAll, carryOver, clampTab, formatTotal, parseFieldName, sameTargets, tabAfterChange, targetTotal, type TargetChoices } from "../src/dialog/target-tabs.js";

const VALUES = { comAdv: 2, cover: -2, concealTotal: -5, bloodied: 0, charge: 1 };

function choices(checked: string[], options: { locked?: string[]; defence?: string | null } = {}): TargetChoices {
  const modifiers: TargetChoices["modifiers"] = {};
  for (const key of Object.keys(VALUES)) {
    modifiers[key] = { checked: checked.includes(key), locked: options.locked?.includes(key) ?? false };
  }
  return { modifiers, defence: options.defence === undefined ? "ac" : options.defence };
}

const ticked = (target: TargetChoices | undefined): string[] =>
  Object.entries(target?.modifiers ?? {})
    .filter(([, check]) => check.checked)
    .map(([key]) => key);

test("reads the tab and bonus key from a field name", () => {
  assert.deepEqual(parseFieldName("0.comAdv"), { tab: 0, key: "comAdv" });
  assert.deepEqual(parseFieldName("12.attackDef"), { tab: 12, key: "attackDef" });
  assert.equal(parseFieldName("bonus"), null);
  assert.equal(parseFieldName("x.comAdv"), null);
  assert.equal(parseFieldName("3."), null);
});

test("adds up the ticked modifiers of a target", () => {
  assert.equal(targetTotal(choices([]), VALUES), 0);
  assert.equal(targetTotal(choices(["comAdv"]), VALUES), 2);
  assert.equal(targetTotal(choices(["comAdv", "cover"]), VALUES), 0);
  assert.equal(targetTotal(choices(["comAdv", "concealTotal", "charge"]), VALUES), -2);
});

test("counts a modifier without a number as 0", () => {
  const values = { comAdv: "1d4", cover: undefined, concealTotal: "-5", charge: Number.NaN };
  assert.equal(targetTotal(choices(["comAdv", "cover", "concealTotal", "charge", "bloodied"]), values), -5);
});

test("shows a total with its sign, zero without one", () => {
  assert.equal(formatTotal(2), "+2");
  assert.equal(formatTotal(-5), "\u22125");
  assert.equal(formatTotal(0), "0");
});

test("copies one target's choices to the others", () => {
  const targets = [choices(["comAdv"], { defence: "ref" }), choices(["cover"]), choices(["concealTotal", "charge"])];
  const result = applyToAll(targets, 0);
  assert.deepEqual(result.map(ticked), [["comAdv"], ["comAdv"], ["comAdv"]]);
  assert.deepEqual(
    result.map((target) => target.defence),
    ["ref", "ref", "ref"]
  );
  // The input is left as it was
  assert.deepEqual(ticked(targets[1]), ["cover"]);
  assert.equal(targets[1]?.defence, "ac");
});

test("leaves a locked checkbox as the system set it", () => {
  const targets = [choices(["comAdv"]), choices(["charge"], { locked: ["charge"] }), choices([], { locked: ["comAdv"] })];
  const result = applyToAll(targets, 0);
  assert.deepEqual(ticked(result[1]), ["comAdv", "charge"]);
  assert.deepEqual(ticked(result[2]), []);
});

test("copies only the modifiers the other target has", () => {
  const source = choices(["comAdv", "cover"]);
  const other: TargetChoices = { modifiers: { cover: { checked: false, locked: false } }, defence: null };
  const result = applyToAll([source, other], 0);
  assert.deepEqual(result[1], { modifiers: { cover: { checked: true, locked: false } }, defence: null });
});

test("changes nothing for a source that does not exist", () => {
  const targets = [choices(["comAdv"]), choices(["cover"])];
  assert.deepEqual(applyToAll(targets, 5), targets);
});

test("keeps the shown tab inside the range", () => {
  assert.equal(clampTab(2, 5), 2);
  assert.equal(clampTab(7, 5), 4);
  assert.equal(clampTab(-1, 5), 0);
  assert.equal(clampTab(Number.NaN, 5), 0);
  assert.equal(clampTab(1.5, 5), 0);
  assert.equal(clampTab(0, 0), 0);
});

test("carries a target's choices over by token, not by position", () => {
  assert.deepEqual(carryOver(["a", "b", "c"], ["a", "c"]), [0, 2]);
  assert.deepEqual(carryOver(["a", "b"], ["b", "x", "a"]), [1, null, 0]);
  assert.deepEqual(carryOver([], ["a"]), [null]);
  assert.deepEqual(carryOver(["a"], []), []);
});

test("keeps the shown target shown when the targets change", () => {
  assert.equal(tabAfterChange(["a", "b", "c"], 2, ["c", "a"]), 0);
  assert.equal(tabAfterChange(["a", "b", "c"], 1, ["a", "b", "c", "d"]), 1);
});

test("shows the neighbour of a removed target", () => {
  assert.equal(tabAfterChange(["a", "b", "c"], 1, ["a", "c"]), 1);
  assert.equal(tabAfterChange(["a", "b", "c"], 2, ["a", "b"]), 1);
  assert.equal(tabAfterChange(["a"], 0, []), 0);
});

test("tells whether the targets changed", () => {
  assert.equal(sameTargets(["a", "b"], ["a", "b"]), true);
  assert.equal(sameTargets(["a", "b"], ["b", "a"]), false);
  assert.equal(sameTargets(["a"], ["a", "b"]), false);
  assert.equal(sameTargets([], []), true);
});
