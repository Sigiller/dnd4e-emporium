import type { DefenceAdjustment } from "./types.js";

/** One numeric "add" change of a temporary effect on the target. */
export interface DefenceChange {
  /** Name of the effect the change belongs to. */
  name: string;
  /** The change's key, e.g. "system.modifiers.defences.untyped". */
  key: string;
  value: number;
}

const GLOBAL_UNTYPED = "system.modifiers.defences.untyped";

/**
 * What the target's temporary effects (statuses, power effects with a duration) add to one of its defences.
 * Only untyped changes are read, to every defence at once or to this one: dnd4e adds those up as they are,
 * while typed bonuses go through its "highest wins" rules and cannot be told apart afterwards.
 */
export function defenceAdjustments(changes: readonly DefenceChange[], defenceKey: string): DefenceAdjustment[] {
  const own = `system.defences.${defenceKey}.untyped`;
  const byName = new Map<string, number>();
  for (const change of changes) {
    if (change.key !== GLOBAL_UNTYPED && change.key !== own) continue;
    byName.set(change.name, (byName.get(change.name) ?? 0) + change.value);
  }
  return [...byName].filter(([, value]) => value !== 0).map(([label, value]) => ({ label, value }));
}
