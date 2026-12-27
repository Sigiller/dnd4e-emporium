import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeOutcome, differsFromSystem, formatSigned } from "../src/attack/outcome.js";

function roll(overrides: Partial<Parameters<typeof computeOutcome>[0]> = {}): Parameters<typeof computeOutcome>[0] {
  return {
    defence: { key: "ac", value: 22, base: 22 },
    immune: false,
    natural: 10,
    total: 22,
    critRange: 20,
    fumbleRange: 1,
    ...overrides,
  };
}

describe("computeOutcome", () => {
  it("hits when the total meets the defence", () => {
    assert.deepEqual(computeOutcome(roll()), { outcome: "hit", margin: 0, auto: null });
    assert.deepEqual(computeOutcome(roll({ total: 27 })), { outcome: "hit", margin: 5, auto: null });
  });

  it("misses below the defence", () => {
    assert.deepEqual(computeOutcome(roll({ total: 20 })), { outcome: "miss", margin: -2, auto: null });
  });

  it("makes a natural 20 a critical hit when the total reaches the defence", () => {
    assert.deepEqual(computeOutcome(roll({ natural: 20, total: 32 })), { outcome: "critical", margin: 10, auto: null });
  });

  it("makes a natural 20 below the defence an automatic hit, not a critical", () => {
    assert.deepEqual(computeOutcome(roll({ natural: 20, total: 21 })), { outcome: "hit", margin: -1, auto: "natural20" });
  });

  it("treats an expanded critical range as a critical only on a hit, never as an automatic hit", () => {
    assert.deepEqual(computeOutcome(roll({ natural: 19, total: 25, critRange: 19 })), { outcome: "critical", margin: 3, auto: null });
    assert.deepEqual(computeOutcome(roll({ natural: 19, total: 21, critRange: 19 })), { outcome: "miss", margin: -1, auto: null });
  });

  it("makes a natural 1 an automatic miss even when the total would hit", () => {
    assert.deepEqual(computeOutcome(roll({ natural: 1, total: 30 })), { outcome: "miss", margin: 8, auto: "natural1" });
    assert.deepEqual(computeOutcome(roll({ natural: 1, total: 10 })), { outcome: "miss", margin: -12, auto: null });
  });

  it("reports immunity without a margin", () => {
    assert.deepEqual(computeOutcome(roll({ immune: true })), { outcome: "immune", margin: null, auto: null });
  });

  it("has no outcome without a defence", () => {
    assert.equal(computeOutcome(roll({ defence: null })), null);
  });

  it("compares by total alone when the roll has no d20", () => {
    assert.deepEqual(computeOutcome(roll({ natural: null, total: 25 })), { outcome: "hit", margin: 3, auto: null });
  });
});

describe("differsFromSystem", () => {
  it("accepts the system's matching states", () => {
    assert.equal(differsFromSystem("hit", "hit"), false);
    assert.equal(differsFromSystem("miss", "fumble"), false);
    assert.equal(differsFromSystem("critical", "critical"), false);
  });

  it("flags a system critical that the rules call a hit or a miss", () => {
    assert.equal(differsFromSystem("hit", "critical"), true);
    assert.equal(differsFromSystem("miss", "critical"), true);
  });

  it("ignores an empty state (system automation off)", () => {
    assert.equal(differsFromSystem("hit", ""), false);
  });
});

describe("formatSigned", () => {
  it("always shows a sign", () => {
    assert.equal(formatSigned(5), "+5");
    assert.equal(formatSigned(0), "+0");
    assert.equal(formatSigned(-2), "−2");
  });
});
