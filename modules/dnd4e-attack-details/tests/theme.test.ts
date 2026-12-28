import assert from "node:assert/strict";
import { test } from "node:test";
import { attackDetailsTheme, dialogVariables, inkVariable, schemeVariables, tintVariable } from "../src/styles/theme.js";

type Rgb = [number, number, number];

function rgb(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** `top` drawn over `bottom` at the given opacity. */
function over(top: Rgb, bottom: Rgb, opacity: number): Rgb {
  return [0, 1, 2].map((i) => (top[i] ?? 0) * opacity + (bottom[i] ?? 0) * (1 - opacity)) as Rgb;
}

function luminance(colour: Rgb): number {
  const [r, g, b] = colour.map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio of two colours. */
function contrast(a: Rgb, b: Rgb): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** The formula block of a roll on a dark chat card with Fox's 4e Styling: its band over the card's body. */
const DARK_BLOCK = over([105, 99, 60], [34, 29, 33], 0.24);
const DARK_CARD: Rgb = [34, 29, 33];
const TINT = 0.16;

test("every damage type has variables in both schemes", () => {
  const types = Object.keys(attackDetailsTheme.damage);
  for (const scheme of ["light", "dark"] as const) {
    const names = new Set(schemeVariables(scheme).map(([name]) => name));
    for (const type of types) {
      assert.ok(names.has(`--dad-ink-${type}`), `${scheme}: ink of ${type}`);
      assert.ok(names.has(`--dad-tint-${type}`), `${scheme}: tint of ${type}`);
    }
    assert.ok(names.has("--dad-good") && names.has("--dad-bad") && names.has("--dad-chip-edge"));
  }
});

test("both schemes define the same variables", () => {
  const names = (scheme: "light" | "dark") => schemeVariables(scheme).map(([name]) => name);
  assert.deepEqual(names("dark"), names("light"));
});

test("a damage type reads on its tinted block of a dark card", () => {
  const dark = new Map(schemeVariables("dark"));
  for (const type of Object.keys(attackDetailsTheme.damage)) {
    const ink = rgb(dark.get(`--dad-ink-${type}`) ?? "");
    const tint = rgb(dark.get(`--dad-tint-${type}`) ?? "");
    const ratio = contrast(ink, over(tint, DARK_BLOCK, TINT));
    assert.ok(ratio >= 4.5, `${type}: ${ratio.toFixed(2)}`);
  }
});

test("hit and miss read on a dark card", () => {
  const dark = new Map(schemeVariables("dark"));
  for (const name of ["--dad-good", "--dad-bad"]) {
    const ratio = contrast(rgb(dark.get(name) ?? ""), DARK_CARD);
    assert.ok(ratio >= 4.5, `${name}: ${ratio.toFixed(2)}`);
  }
});

test("the light scheme keeps the colours of the light card", () => {
  const light = new Map(schemeVariables("light"));
  assert.equal(light.get("--dad-ink-fire"), attackDetailsTheme.damage.fire?.ink);
  assert.equal(light.get("--dad-tint-fire"), attackDetailsTheme.damage.fire?.background);
  assert.equal(light.get("--dad-chip-edge"), "0%");
});

test("a type without colours of its own uses the physical variables", () => {
  assert.equal(inkVariable("fire"), "var(--dad-ink-fire)");
  assert.equal(tintVariable("fire"), "var(--dad-tint-fire)");
  assert.equal(inkVariable("homebrew"), "var(--dad-ink-physical)");
  assert.equal(tintVariable("toString"), "var(--dad-tint-physical)");
});

test("the totals of the attack dialog's tabs stay readable in both themes", () => {
  // Core's parchment (ui/parchment.jpg, average colour) under the dialog's fieldset, and a dark dialog's body
  const backgrounds: Record<"light" | "dark", { body: Rgb; text: Rgb }> = {
    light: { body: over([0, 0, 0], [219, 217, 205], 0.05), text: [34, 34, 34] },
    dark: { body: [34, 29, 33], text: [239, 230, 216] },
  };
  for (const scheme of ["light", "dark"] as const) {
    const { body, text } = backgrounds[scheme];
    // The active tab is filled with a tenth of the text colour
    const activeTab = over(text, body, 0.1);
    const variables = dialogVariables(scheme);
    assert.deepEqual(
      variables.map(([name]) => name),
      ["--dad-good", "--dad-bad"]
    );
    for (const [name, value] of variables) {
      assert.ok(contrast(rgb(value), body) >= 4.5, `${scheme}: ${name} on the dialog`);
      assert.ok(contrast(rgb(value), activeTab) >= 4.5, `${scheme}: ${name} on the active tab`);
    }
  }
});
