import { isPlayerCharacter } from "../dnd4e.js";

export const PARTY_SHEET_MODULE_ID = "dnd4e-party-sheet";
export const PARTY_SHEET_FOLDER_SETTING = "partyFolderName";

/** Settings of another module are not in this package's SettingConfig: the one cast point for reading them. */
interface ForeignSettings {
  get: (namespace: string, key: string) => unknown;
}

/**
 * Name of the party folder: the dnd4e-party-sheet setting while that module is active and the
 * setting holds a name, otherwise `fallback` (the calling module's own setting or default).
 */
export function partyFolderName(fallback: string): string {
  if (game.modules?.get(PARTY_SHEET_MODULE_ID)?.active) {
    const settings = game.settings as unknown as ForeignSettings | undefined;
    const name = settings?.get(PARTY_SHEET_MODULE_ID, PARTY_SHEET_FOLDER_SETTING);
    if (typeof name === "string" && name.trim()) return name.trim();
  }
  return fallback.trim();
}

/** The Actor folder named by `partyFolderName(fallback)`, matched case-insensitively. */
export function findPartyFolder(fallback: string): Folder.Implementation | undefined {
  const name = partyFolderName(fallback).toLowerCase();
  if (!name) return undefined;
  return game.folders?.find((folder) => folder.type === "Actor" && folder.name.trim().toLowerCase() === name);
}

/** Folder may be exposed as an id string or a Folder document. */
export function getActorFolderId(actor: Actor.Implementation): string | null {
  const folder = actor.folder as Folder.Implementation | string | null | undefined;
  if (!folder) return null;
  if (typeof folder === "string") return folder;
  return folder.id ?? null;
}

/** Player and Trusted users, offline ones included: the party is the same whether or not they are connected. */
function isPlayerOrTrustedUser(user: User.Implementation): boolean {
  if (user.isGM) return false;
  return user.role === CONST.USER_ROLES.PLAYER || user.role === CONST.USER_ROLES.TRUSTED;
}

function permissionForUser(actor: Actor.Implementation, user: User.Implementation): number {
  const ownership = actor.ownership;
  const userId = user.id ?? "";
  if (userId && userId in ownership) {
    return ownership[userId] ?? CONST.DOCUMENT_OWNERSHIP_LEVELS.NONE;
  }
  return ownership.default ?? CONST.DOCUMENT_OWNERSHIP_LEVELS.NONE;
}

/** A Player or Trusted user (online or not) owns the actor or has it as their character. */
export function hasPlayerOrTrustedOwner(actor: Actor.Implementation): boolean {
  const users = game.users?.contents ?? [];
  for (const user of users) {
    if (!isPlayerOrTrustedUser(user)) continue;
    if (user.character?.id === actor.id) return true;
    if (permissionForUser(actor, user) >= CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER) return true;
    if (actor.testUserPermission(user, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER)) return true;
  }

  const fallback = actor.ownership.default ?? CONST.DOCUMENT_OWNERSHIP_LEVELS.NONE;
  return fallback >= CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER && users.some(isPlayerOrTrustedUser);
}

export interface PartyQuery {
  /** The party folder; without one, every player character a Player or Trusted user owns. */
  folderId?: string | null;
  /** Actors to leave out even when they match, such as the party-sheet stash actor. */
  exclude?: (actor: Actor.Implementation) => boolean;
}

/** Player characters directly in the party folder (no subfolders); without a folder, player-owned ones. */
export function isPartyMember(actor: Actor.Implementation, { folderId, exclude }: PartyQuery = {}): boolean {
  if (!isPlayerCharacter(actor)) return false;
  if (exclude?.(actor)) return false;
  return folderId ? getActorFolderId(actor) === folderId : hasPlayerOrTrustedOwner(actor);
}

/** The party members, each once, sorted by name. */
export function getPartyMembers(query: PartyQuery = {}): Actor.Implementation[] {
  const members = new Map<string, Actor.Implementation>();
  // Cast point: in some modules' type context fvtt-types narrows game.actors to never.
  const actors = (game.actors as { contents?: Actor.Implementation[] } | undefined)?.contents ?? [];
  for (const actor of actors) {
    if (!actor.id || !isPartyMember(actor, query)) continue;
    members.set(actor.id, actor);
  }
  return [...members.values()].sort((a, b) => a.name.localeCompare(b.name));
}
