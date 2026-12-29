import assert from "node:assert/strict";
import { test } from "node:test";
import { buildHpFlag, hpChangeOf, parseHpMessage, PENDING_TTL_MS, readHpFlag, takePending, undoneValues, type PendingChange } from "../src/hp/hp-change.js";

const entry = (name: string, hp: number, temp = 0, extra: Partial<PendingChange> = {}): PendingChange => ({ actorUuid: `Actor.${name}`, name, hp, temp, at: 1000, undo: false, ...extra });

test("reads the change a hit point message reports", () => {
  assert.deepEqual(parseHpMessage("<strong>Orana</strong><br>-20 HP"), { hp: -20, temp: 0 });
  assert.deepEqual(parseHpMessage("<strong>Orana</strong><br>+7 HP"), { hp: 7, temp: 0 });
  assert.deepEqual(parseHpMessage("<strong>Orana</strong><br>-5 Temp HP<br>-15 HP"), { hp: -15, temp: -5 });
  assert.deepEqual(parseHpMessage("<strong>Orana</strong><br>+10 Temp HP"), { hp: 0, temp: 10 });
});

test("other messages are not hit point messages", () => {
  assert.equal(parseHpMessage("<strong>Orana</strong><br>-1 healing surge(s)"), null);
  assert.equal(parseHpMessage("Orana takes -20 HP"), null);
  assert.equal(parseHpMessage("<strong>Orana</strong>"), null);
  assert.equal(parseHpMessage(""), null);
});

test("the change of an update is counted from the values before it", () => {
  assert.deepEqual(hpChangeOf({ hp: 50, temp: 5 }, { hp: 35, temp: 0 }), { hp: -15, temp: -5 });
  assert.deepEqual(hpChangeOf({ hp: 50, temp: 5 }, { hp: 60 }), { hp: 10, temp: 0 });
  assert.deepEqual(hpChangeOf({ hp: 50, temp: 5 }, {}), { hp: 0, temp: 0 });
  assert.deepEqual(hpChangeOf({ hp: 50, temp: 5 }, { hp: "60", temp: null }), { hp: 0, temp: 0 });
});

test("a message takes the noted change of its creature and numbers", () => {
  const pending = [entry("Orc", -20), entry("Orana", -20), entry("Orana", 7)];
  assert.equal(takePending(pending, "<strong>Orana</strong><br>-20 HP", 1100)?.actorUuid, "Actor.Orana");
  assert.equal(pending.length, 2);
  assert.equal(takePending(pending, "<strong>Orana</strong><br>-20 HP", 1100), null);
  assert.equal(takePending(pending, "<strong>Nia</strong><br>+7 HP", 1100), null);
  assert.equal(pending.length, 2);
});

test("two creatures of one name with one change are taken in the order they were noted", () => {
  const pending = [entry("Orc", -20, 0, { actorUuid: "first" }), entry("Orc", -20, 0, { actorUuid: "second" })];
  assert.equal(takePending(pending, "<strong>Orc</strong><br>-20 HP", 1100)?.actorUuid, "first");
  assert.equal(takePending(pending, "<strong>Orc</strong><br>-20 HP", 1100)?.actorUuid, "second");
});

test("a change noted long ago is dropped", () => {
  const pending = [entry("Orana", -20)];
  assert.equal(takePending(pending, "<strong>Orana</strong><br>-20 HP", 1000 + PENDING_TTL_MS + 1), null);
  assert.equal(pending.length, 0);
});

test("undoing takes the change back from the current values", () => {
  assert.deepEqual(undoneValues({ hp: 30, max: 100, temp: 0 }, { hp: -20, temp: 0 }), { hp: 50, temp: 0 });
  assert.deepEqual(undoneValues({ hp: 30, max: 100, temp: 0 }, { hp: -15, temp: -5 }), { hp: 45, temp: 5 });
  assert.deepEqual(undoneValues({ hp: 60, max: 100, temp: 10 }, { hp: 20, temp: 10 }), { hp: 40, temp: 0 });
  // Healed from below zero: the heal counted from zero, the undo goes back below it
  assert.deepEqual(undoneValues({ hp: 10, max: 100, temp: 0 }, { hp: 15, temp: 0 }), { hp: -5, temp: 0 });
});

test("undoing damage stops at the maximum, and temporary hit points at zero", () => {
  assert.deepEqual(undoneValues({ hp: 95, max: 100, temp: 0 }, { hp: -20, temp: 0 }), { hp: 100, temp: 0 });
  assert.deepEqual(undoneValues({ hp: 104, max: 100, temp: 0 }, { hp: -20, temp: 0 }), { hp: 104, temp: 0 });
  assert.deepEqual(undoneValues({ hp: 50, max: 100, temp: 3 }, { hp: 0, temp: 10 }), { hp: 50, temp: 0 });
});

test("the flag is read back as it was built", () => {
  const flag = buildHpFlag(entry("Orana", -15, -5));
  assert.deepEqual(readHpFlag(flag), { ...flag, reverted: false });
  assert.equal(readHpFlag({ ...flag, reverted: true })?.reverted, true);
  assert.equal(readHpFlag({ ...flag, v: 99 }), null);
  assert.equal(readHpFlag({ ...flag, actorUuid: 5 }), null);
  assert.equal(readHpFlag(undefined), null);
});
