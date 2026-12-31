import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { formatMessage, localize } from "../src/i18n.js";

const globals = globalThis as { game?: unknown };

function setI18n(i18n: unknown): void {
  globals.game = { i18n };
}

afterEach(() => {
  delete globals.game;
});

describe("localize", () => {
  it("returns the translation from game.i18n", () => {
    setI18n({ localize: (key: string) => `t:${key}` });
    assert.equal(localize("MOD.Title"), "t:MOD.Title");
  });

  it("returns the key while game.i18n is not ready", () => {
    setI18n(undefined);
    assert.equal(localize("MOD.Title"), "MOD.Title");
  });
});

describe("formatMessage", () => {
  it("passes every value to game.i18n.format as a string", () => {
    let received: Record<string, string> | undefined;
    setI18n({
      format: (key: string, data: Record<string, string>) => {
        received = data;
        return `f:${key}`;
      },
    });
    assert.equal(formatMessage("MOD.Award", { xp: 250, name: "Nia", split: true }), "f:MOD.Award");
    assert.deepEqual(received, { xp: "250", name: "Nia", split: "true" });
  });

  it("returns the key while game.i18n is not ready", () => {
    setI18n(undefined);
    assert.equal(formatMessage("MOD.Award", { xp: 1 }), "MOD.Award");
  });
});
