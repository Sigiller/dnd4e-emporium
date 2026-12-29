import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { defenceAdjustments } from "../src/attack/defence.js";

describe("defenceAdjustments", () => {
  it("reads untyped changes to every defence and to the attacked one", () => {
    assert.deepEqual(
      defenceAdjustments(
        [
          { name: "Defense Up +2", key: "system.modifiers.defences.untyped", value: 2 },
          { name: "Defense Down −5", key: "system.modifiers.defences.untyped", value: -5 },
          { name: "Stoneskin", key: "system.defences.ac.untyped", value: 1 },
          { name: "Iron Will", key: "system.defences.wil.untyped", value: 3 },
        ],
        "ac"
      ),
      [
        { label: "Defense Up +2", value: 2 },
        { label: "Defense Down −5", value: -5 },
        { label: "Stoneskin", value: 1 },
      ]
    );
  });

  it("leaves typed bonuses alone, whose stacking it cannot follow", () => {
    assert.deepEqual(
      defenceAdjustments(
        [
          { name: "Shield of Faith", key: "system.defences.ac.power", value: 2 },
          { name: "Aura", key: "system.modifiers.defences.power", value: 1 },
        ],
        "ac"
      ),
      []
    );
  });

  it("adds up the changes of one effect and drops those that cancel out", () => {
    assert.deepEqual(
      defenceAdjustments(
        [
          { name: "Ward", key: "system.modifiers.defences.untyped", value: 1 },
          { name: "Ward", key: "system.defences.ac.untyped", value: 1 },
          { name: "Odd", key: "system.defences.ac.untyped", value: 2 },
          { name: "Odd", key: "system.modifiers.defences.untyped", value: -2 },
        ],
        "ac"
      ),
      [{ label: "Ward", value: 2 }]
    );
  });
});
