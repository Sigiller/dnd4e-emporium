import type { KeywordTag, ModifierTag } from "../attack/types.js";

/**
 * Shape of the data this module stores on a damage ChatMessage (flags["dnd4e-attack-details"].damage). It is
 * written once, on the rolling client, when the message is created; every client draws the card from it.
 */

/** Which of the power's damage formulas was rolled. */
export type DamageHitType = "normal" | "crit" | "miss";

/** The damage one group of the roll dealt, by the damage types dnd4e tagged it with. */
export interface DamageGroup {
  /** Damage type keys; empty for damage without a type. */
  types: string[];
  total: number;
}

export interface DamageFlag {
  v: number;
  itemUuid: string | null;
  /** Whether a player owns the attacker; the modifiers of such attackers are never hidden. */
  attackerPlayerOwned: boolean;
  keywords: KeywordTag[];
  hitType: DamageHitType;
  /** What the total was divided by (half damage on a miss, a weakened attacker); 1 when it was not. */
  divisor: number;
  modifiers: ModifierTag[];
  /** The roll's damage by type as dnd4e applies it, in formula order; empty when the roll could not be split. */
  groups: DamageGroup[];
  /** The damage types of each top-level term of the roll, in order; absent on cards of an earlier version. */
  termTypes?: string[][];
}
