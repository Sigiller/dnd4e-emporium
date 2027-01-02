/**
 * One copy of an applied effect per actor.
 *
 * dnd4e applies an effect of an item to a token by creating a copy on the token's actor, and it makes one more copy
 * for every press of "apply". A bonus that a character gains for a time after an event ("until the end of your next
 * turn") does not add to itself, yet two copies of an untyped bonus do. An effect that carries the flag
 * `flags.dnd4e-item-powers.single` is kept once per actor: when a copy is created on an actor, the earlier copies with
 * the same value of the flag are deleted, so the duration of the new copy is the one that counts.
 *
 * The flag is data: whoever writes the effect sets it (dnd-4e-compendium-enricher does, on the timed bonuses of feats,
 * features and magic items). Effects without it are left alone, so effects of powers behave as the system means.
 */
import { MODULE_ID } from "./constants.js";

/** Flag on an Active Effect: a key; of the effects of one actor that share it, the newest stays. */
export const SINGLE_FLAG = "single";

export interface EffectRecord {
  id: string | null;
  flags: Record<string, Record<string, unknown> | undefined>;
}

/** The key of an effect that is kept once per actor, or null for any other effect. */
export function singleKey(effect: EffectRecord): string | null {
  const key = effect.flags[MODULE_ID]?.[SINGLE_FLAG];
  return typeof key === "string" && key !== "" ? key : null;
}

/** The effects of an actor that the newly created one replaces. */
export function earlierCopies<T extends EffectRecord>(effects: Iterable<T>, created: T): T[] {
  const key = singleKey(created);
  if (key === null) return [];
  return [...effects].filter((effect) => effect.id !== created.id && singleKey(effect) === key);
}

interface CreatedEffect extends EffectRecord {
  parent: {
    documentName?: string;
    effects: Iterable<CreatedEffect>;
    deleteEmbeddedDocuments: (type: "ActiveEffect", ids: string[]) => Promise<unknown>;
  } | null;
}

/**
 * Hook createActiveEffect: on the client that created the copy (the player, or the GM who applied it for a player),
 * delete the copies it replaces. An effect on an item is the source, not a copy, and is left alone.
 */
export function onEffectCreated(document: unknown, _options: unknown, userId: string): void {
  if (userId !== game.user?.id) return;
  const created = document as CreatedEffect;
  const actor = created.parent;
  if (actor?.documentName !== "Actor") return;
  const ids = earlierCopies(actor.effects, created).flatMap((effect) => (effect.id ? [effect.id] : []));
  if (ids.length) void actor.deleteEmbeddedDocuments("ActiveEffect", ids);
}
