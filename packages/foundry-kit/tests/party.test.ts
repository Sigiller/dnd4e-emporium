import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import {
  findPartyFolder,
  getActorFolderId,
  getPartyMembers,
  hasPlayerOrTrustedOwner,
  isPartyMember,
  partyFolderName,
} from "../src/dnd4e/party.js";

const OWNER = 3;
const NONE = 0;
const PC = "Player Character";
const ROLES = { NONE: 0, PLAYER: 1, TRUSTED: 2, ASSISTANT: 3, GAMEMASTER: 4 };

interface TestUser {
  id: string;
  isGM: boolean;
  active: boolean;
  role: number;
  character?: { id: string } | null;
}

interface TestActorData {
  id: string | null;
  name?: string;
  type?: string;
  folder?: string | { id: string } | null;
  ownership?: Record<string, number>;
}

const globals = globalThis as { game?: unknown; CONST?: unknown };

function actor(data: TestActorData): Actor.Implementation {
  const ownership = data.ownership ?? { default: NONE };
  return {
    name: "PC",
    type: PC,
    folder: null,
    ...data,
    ownership,
    testUserPermission: (user: TestUser, level: number) => (ownership[user.id] ?? ownership.default ?? NONE) >= level,
  } as unknown as Actor.Implementation;
}

function user(data: Partial<TestUser> & { id: string }): TestUser {
  return { isGM: false, active: true, role: ROLES.PLAYER, character: null, ...data };
}

function setGame(world: {
  users?: TestUser[];
  actors?: Actor.Implementation[];
  folders?: { id: string; type: string; name: string }[];
  partySheet?: { active: boolean; folderName?: unknown };
}): void {
  const users = world.users ?? [];
  const folders = world.folders ?? [];
  globals.game = {
    users: { contents: users, some: (fn: (u: TestUser) => boolean) => users.some(fn) },
    actors: { contents: world.actors ?? [] },
    folders: { find: (fn: (f: (typeof folders)[number]) => boolean) => folders.find(fn) },
    modules: { get: (id: string) => (id === "dnd4e-party-sheet" && world.partySheet ? world.partySheet : undefined) },
    settings: {
      get: (namespace: string, key: string) =>
        namespace === "dnd4e-party-sheet" && key === "partyFolderName" ? world.partySheet?.folderName : undefined,
    },
  };
}

beforeEach(() => {
  globals.CONST = { USER_ROLES: ROLES, DOCUMENT_OWNERSHIP_LEVELS: { NONE: 0, LIMITED: 1, OBSERVER: 2, OWNER } };
});

afterEach(() => {
  delete globals.game;
  delete globals.CONST;
});

describe("partyFolderName", () => {
  it("uses the party-sheet setting while party-sheet is active", () => {
    setGame({ partySheet: { active: true, folderName: " Heroes " } });
    assert.equal(partyFolderName("Party"), "Heroes");
  });

  it("uses the fallback when party-sheet is inactive, missing or has no name", () => {
    setGame({ partySheet: { active: false, folderName: "Heroes" } });
    assert.equal(partyFolderName("Party"), "Party");
    setGame({});
    assert.equal(partyFolderName(" Crew "), "Crew");
    setGame({ partySheet: { active: true, folderName: "  " } });
    assert.equal(partyFolderName("Party"), "Party");
  });
});

describe("findPartyFolder", () => {
  it("finds the Actor folder by name, ignoring case and outer spaces", () => {
    const folders = [
      { id: "items", type: "Item", name: "Party" },
      { id: "party", type: "Actor", name: " party " },
    ];
    setGame({ folders });
    assert.equal(findPartyFolder("PARTY")?.id, "party");
  });

  it("finds nothing for an empty name", () => {
    setGame({ folders: [{ id: "blank", type: "Actor", name: "" }] });
    assert.equal(findPartyFolder(""), undefined);
  });
});

describe("getActorFolderId", () => {
  it("reads a string id or a Folder document", () => {
    assert.equal(getActorFolderId(actor({ id: "a", folder: "f1" })), "f1");
    assert.equal(getActorFolderId(actor({ id: "a", folder: { id: "f2" } })), "f2");
    assert.equal(getActorFolderId(actor({ id: "a", folder: null })), null);
  });
});

describe("isPartyMember with a party folder", () => {
  it("includes player characters directly in the folder, owned or not", () => {
    setGame({});
    assert.equal(isPartyMember(actor({ id: "a", folder: "party" }), { folderId: "party" }), true);
    assert.equal(isPartyMember(actor({ id: "a", folder: { id: "party" } }), { folderId: "party" }), true);
  });

  it("leaves out subfolders, other actor types and excluded actors", () => {
    setGame({ users: [user({ id: "u1" })] });
    const owned = { u1: OWNER, default: NONE };
    assert.equal(isPartyMember(actor({ id: "a", folder: "sub", ownership: owned }), { folderId: "party" }), false);
    assert.equal(isPartyMember(actor({ id: "a", type: "NPC", folder: "party" }), { folderId: "party" }), false);
    const stash = actor({ id: "stash", folder: "party" });
    assert.equal(isPartyMember(stash, { folderId: "party", exclude: (a) => a.id === "stash" }), false);
  });
});

describe("isPartyMember without a party folder", () => {
  it("includes characters owned by Player or Trusted users, offline ones too", () => {
    setGame({ users: [user({ id: "u1", active: false }), user({ id: "u2", role: ROLES.TRUSTED })] });
    assert.equal(isPartyMember(actor({ id: "a", ownership: { u1: OWNER, default: NONE } })), true);
    assert.equal(isPartyMember(actor({ id: "b", ownership: { u2: OWNER, default: NONE } })), true);
  });

  it("includes a user's assigned character", () => {
    setGame({ users: [user({ id: "u1", character: { id: "hero" } })] });
    assert.equal(isPartyMember(actor({ id: "hero" })), true);
  });

  it("leaves out characters owned only by GMs or Assistants", () => {
    setGame({
      users: [user({ id: "gm", isGM: true, role: ROLES.GAMEMASTER }), user({ id: "as", role: ROLES.ASSISTANT })],
    });
    assert.equal(isPartyMember(actor({ id: "a", ownership: { gm: OWNER, as: OWNER, default: NONE } })), false);
  });

  it("counts default OWNER ownership only when a Player or Trusted user exists", () => {
    const shared = { default: OWNER };
    setGame({ users: [user({ id: "u1", active: false })] });
    assert.equal(hasPlayerOrTrustedOwner(actor({ id: "a", ownership: shared })), true);
    setGame({ users: [user({ id: "gm", isGM: true, role: ROLES.GAMEMASTER })] });
    assert.equal(hasPlayerOrTrustedOwner(actor({ id: "a", ownership: shared })), false);
  });
});

describe("getPartyMembers", () => {
  it("returns each member once, sorted by name, skipping actors without an id", () => {
    const zed = actor({ id: "z", name: "Zed", folder: "party" });
    const ann = actor({ id: "a", name: "Ann", folder: "party" });
    const ghost = actor({ id: null, name: "Ghost", folder: "party" });
    const npc = actor({ id: "n", name: "Npc", type: "NPC", folder: "party" });
    setGame({ actors: [zed, ann, ghost, npc, ann] });
    assert.deepEqual(
      getPartyMembers({ folderId: "party" }).map((a) => a.name),
      ["Ann", "Zed"]
    );
  });
});
