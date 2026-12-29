/**
 * Hit point changes as the 4e Compendium module reports them in chat (its "HP Messages" setting): one plain
 * message per change, written as `<strong>Name</strong><br>-5 Temp HP<br>-20 HP`, with no flags and nothing that
 * names the creature. This module notes the creature and the change on the message as it is created, so the GM
 * can undo the change from the message later.
 */
import { FLAG_VERSION } from "../constants.js";

/** How much a creature's hit points and temporary hit points changed; a loss is negative. */
export interface HpChange {
  hp: number;
  temp: number;
}

/** The flag this module puts on a hit point message. */
export interface HpChangeFlag extends HpChange {
  v: number;
  /** The creature whose hit points changed; a token's own actor for an unlinked token. */
  actorUuid: string;
  /** Set when the GM has undone the change. */
  reverted?: boolean;
}

/** A change this client has asked for, waiting for the message that reports it. */
export interface PendingChange extends HpChange {
  actorUuid: string;
  name: string;
  /** When it was noted, in milliseconds. */
  at: number;
  /** The change is itself an undo made by this module; it gets no message of its own. */
  undo: boolean;
}

/** A message that follows its change later than this was not made for it. */
export const PENDING_TTL_MS = 5000;

const TEMP_LINE = /<br>([+-]\d+) Temp HP/;
const HP_LINE = /<br>([+-]\d+) HP/;

/** The change a hit point message reports; null for any other message. */
export function parseHpMessage(content: string): HpChange | null {
  if (!content.startsWith("<strong>")) return null;
  const temp = Number(TEMP_LINE.exec(content)?.[1] ?? 0);
  const hp = Number(HP_LINE.exec(content)?.[1] ?? 0);
  return hp !== 0 || temp !== 0 ? { hp, temp } : null;
}

const numberOr = (value: unknown, fallback: number): number => (typeof value === "number" && Number.isFinite(value) ? value : fallback);

/** The change an update makes, from the values before it and the values it sets (absent when it leaves one alone). */
export function hpChangeOf(before: HpChange, update: { hp?: unknown; temp?: unknown }): HpChange {
  return { hp: numberOr(update.hp, before.hp) - before.hp, temp: numberOr(update.temp, before.temp) - before.temp };
}

/**
 * Take the noted change a new message reports: the oldest one of that creature's name with the same numbers.
 * Changes noted too long ago are dropped on the way. The list is changed in place.
 */
export function takePending(pending: PendingChange[], content: string, now: number): PendingChange | null {
  const fresh = pending.filter((entry) => now - entry.at <= PENDING_TTL_MS);
  pending.splice(0, pending.length, ...fresh);
  const change = parseHpMessage(content);
  if (!change) return null;
  const index = pending.findIndex((entry) => entry.hp === change.hp && entry.temp === change.temp && content.startsWith(`<strong>${entry.name}</strong>`));
  if (index < 0) return null;
  return pending.splice(index, 1)[0] ?? null;
}

/**
 * The values that undo a change on a creature as it is now: the change is taken back from the current values, so
 * what happened to the creature since then stays. Undoing damage does not lift hit points over the maximum, and
 * temporary hit points do not go below zero.
 */
export function undoneValues(current: { hp: number; max: number; temp: number }, change: HpChange): HpChange {
  const hp = current.hp - change.hp;
  return {
    hp: change.hp < 0 ? Math.max(current.hp, Math.min(hp, current.max)) : hp,
    temp: Math.max(0, current.temp - change.temp),
  };
}

export function buildHpFlag(entry: PendingChange): HpChangeFlag {
  return { v: FLAG_VERSION, actorUuid: entry.actorUuid, hp: entry.hp, temp: entry.temp };
}

/** The flag as stored on a message; null when it is absent or not of the known shape. */
export function readHpFlag(raw: unknown): HpChangeFlag | null {
  if (typeof raw !== "object" || raw === null) return null;
  const flag = raw as Partial<HpChangeFlag>;
  if (flag.v !== FLAG_VERSION || typeof flag.actorUuid !== "string") return null;
  if (typeof flag.hp !== "number" || typeof flag.temp !== "number") return null;
  return { v: flag.v, actorUuid: flag.actorUuid, hp: flag.hp, temp: flag.temp, reverted: flag.reverted === true };
}
