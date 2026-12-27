import assert from "node:assert/strict";
import { test } from "node:test";
import { parseColour, schemeForTextColour } from "../src/styles/scheme.js";

test("reads the notations a computed colour comes in", () => {
  assert.deepEqual(parseColour("rgb(239, 230, 216)"), [239, 230, 216]);
  assert.deepEqual(parseColour("rgba(25, 24, 19, 0.8)"), [25, 24, 19]);
  assert.deepEqual(parseColour("rgb(25 24 19 / 80%)"), [25, 24, 19]);
  assert.deepEqual(parseColour("color(srgb 1 0.5 0)"), [255, 127.5, 0]);
  assert.deepEqual(parseColour("color(srgb 0.2 0.2 0.2 / 0.16)"), [51, 51, 51]);
});

test("does not read other notations", () => {
  assert.equal(parseColour(""), null);
  assert.equal(parseColour("red"), null);
  assert.equal(parseColour("oklch(0.7 0.1 30)"), null);
  assert.equal(parseColour("color(display-p3 1 0 0)"), null);
  assert.equal(parseColour("rgb(1, 2)"), null);
});

test("light text means a dark card", () => {
  // Fox's 4e Styling on the dark chat theme
  assert.equal(schemeForTextColour("rgb(239, 230, 216)"), "dark");
  assert.equal(schemeForTextColour("rgb(255, 255, 255)"), "dark");
});

test("dark text means a light card", () => {
  assert.equal(schemeForTextColour("rgb(72, 74, 61)"), "light");
  assert.equal(schemeForTextColour("rgb(25, 24, 19)"), "light");
  assert.equal(schemeForTextColour("rgb(0, 0, 0)"), "light");
});

test("an unreadable colour gives no scheme", () => {
  assert.equal(schemeForTextColour("transparent"), null);
});
