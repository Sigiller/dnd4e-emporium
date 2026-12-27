import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { evaluateArithmetic, splitSum, sumSegments } from "../src/attack/arithmetic.js";

describe("evaluateArithmetic", () => {
  it("evaluates sums with nested brackets", () => {
    assert.equal(evaluateArithmetic("(3 + (3)) + 7 + 7"), 20);
    assert.equal(evaluateArithmetic("12"), 12);
    assert.equal(evaluateArithmetic(" -2 "), -2);
  });

  it("respects precedence and unary minus", () => {
    assert.equal(evaluateArithmetic("2 + 3 * 4"), 14);
    assert.equal(evaluateArithmetic("-(2 + 3) * 2"), -10);
    assert.equal(evaluateArithmetic("10 / 4"), 2.5);
  });

  it("supports the math functions formulas use", () => {
    assert.equal(evaluateArithmetic("floor(15 / 2)"), 7);
    assert.equal(evaluateArithmetic("max(2, 5) + min(1, 3)"), 6);
    assert.equal(evaluateArithmetic("Math.ceil(2.1)"), 3);
  });

  it("passes numbers through", () => {
    assert.equal(evaluateArithmetic(7), 7);
    assert.equal(evaluateArithmetic(Number.NaN), null);
  });

  it("returns null for dice, variables and broken input", () => {
    assert.equal(evaluateArithmetic("1d20"), null);
    assert.equal(evaluateArithmetic("2 + 1d6"), null);
    assert.equal(evaluateArithmetic("@bonus"), null);
    assert.equal(evaluateArithmetic("(2 + 3"), null);
    assert.equal(evaluateArithmetic("2 +"), null);
    assert.equal(evaluateArithmetic("sqrt(4)"), null);
    assert.equal(evaluateArithmetic(""), null);
    assert.equal(evaluateArithmetic(null), null);
    assert.equal(evaluateArithmetic("1 / 0"), null);
  });
});

describe("splitSum", () => {
  it("splits on top-level plus and minus only", () => {
    assert.deepEqual(splitSum("@wepAttack + @powerMod - 2"), [
      { text: "@wepAttack", sign: 1 },
      { text: "@powerMod", sign: 1 },
      { text: "2", sign: -1 },
    ]);
    assert.deepEqual(splitSum("(3 + (3)) + floor(@lv / 2)"), [
      { text: "(3 + (3))", sign: 1 },
      { text: "floor(@lv / 2)", sign: 1 },
    ]);
  });

  it("keeps a signed factor with its product and handles a leading sign", () => {
    assert.deepEqual(splitSum("2 * -3 + 1"), [
      { text: "2 * -3", sign: 1 },
      { text: "1", sign: 1 },
    ]);
    assert.deepEqual(splitSum("-@penalty"), [{ text: "@penalty", sign: -1 }]);
  });
});

describe("sumSegments", () => {
  const terms = (text: string): string[] =>
    sumSegments(text)
      .filter((segment) => segment.term)
      .map((segment) => segment.text);
  const joined = (text: string): string =>
    sumSegments(text)
      .map((segment) => segment.text)
      .join("");

  it("cuts a bracketed sum into its terms and keeps the text intact", () => {
    assert.deepEqual(sumSegments("(3 + (3))"), [
      { text: "(", term: false },
      { text: "3", term: true },
      { text: " + ", term: false },
      { text: "(3)", term: true },
      { text: ")", term: false },
    ]);
    for (const text of ["(3 + (3))", " 2+1 - 4 ", "((1 + 2))", "3", "(3) + (2)", "2 * -1 + 4"]) assert.equal(joined(text), text);
  });

  it("keeps brackets that do not enclose the whole sum", () => {
    assert.deepEqual(terms("(3) + (2)"), ["(3)", "(2)"]);
    assert.deepEqual(terms("((1 + 2))"), ["1", "2"]);
  });

  it("leaves signs with their term", () => {
    assert.deepEqual(terms("-2 + 5"), ["-2", "5"]);
    assert.deepEqual(terms("2 * -1 + 4"), ["2 * -1", "4"]);
    assert.deepEqual(terms("6"), ["6"]);
  });
});
