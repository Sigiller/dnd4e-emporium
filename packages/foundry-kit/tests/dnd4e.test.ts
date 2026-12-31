import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  isPlayerCharacter,
  isPlayerCharacterType,
  localizeDnd4eConfigLabel,
  readActorLevel,
  requireActorId,
} from "../src/dnd4e.js";

const globals = globalThis as { game?: unknown };

function actor(data: { id?: string | null; name?: string; type?: string; system?: unknown }): Actor.Implementation {
  return { id: null, name: "Test", type: "NPC", system: {}, ...data } as unknown as Actor.Implementation;
}

afterEach(() => {
  delete globals.game;
});

describe("isPlayerCharacter", () => {
  it("is true only for the Player Character actor type", () => {
    assert.equal(isPlayerCharacter(actor({ type: "Player Character" })), true);
    assert.equal(isPlayerCharacter(actor({ type: "NPC" })), false);
    assert.equal(isPlayerCharacterType("Player Character"), true);
    assert.equal(isPlayerCharacterType("Hazard"), false);
  });
});

describe("readActorLevel", () => {
  it("reads system.details.level", () => {
    assert.equal(readActorLevel(actor({ system: { details: { level: 7 } } })), 7);
    assert.equal(readActorLevel(actor({ system: { details: { level: "12" } } })), 12);
  });

  it("falls back to 1 when the level is missing or not a number", () => {
    assert.equal(readActorLevel(actor({ system: { details: {} } })), 1);
    assert.equal(readActorLevel(actor({ system: {} })), 1);
    assert.equal(readActorLevel(actor({ system: { details: { level: "x" } } })), 1);
  });
});

describe("localizeDnd4eConfigLabel", () => {
  const config = { soldier: { label: "DND4E.Soldier" }, blank: {} };

  it("localizes the entry label", () => {
    globals.game = { i18n: { localize: (key: string) => `t:${key}` } };
    assert.equal(localizeDnd4eConfigLabel(config, "soldier"), "t:DND4E.Soldier");
  });

  it("returns an empty string for a missing key, entry, label or config", () => {
    assert.equal(localizeDnd4eConfigLabel(config, undefined), "");
    assert.equal(localizeDnd4eConfigLabel(config, "brute"), "");
    assert.equal(localizeDnd4eConfigLabel(config, "blank"), "");
    assert.equal(localizeDnd4eConfigLabel(undefined, "soldier"), "");
  });
});

describe("requireActorId", () => {
  it("returns the id", () => {
    assert.equal(requireActorId(actor({ id: "abc" })), "abc");
  });

  it("throws when the actor has no id", () => {
    assert.throws(() => requireActorId(actor({ name: "Ghost" })), /Ghost/);
  });
});
