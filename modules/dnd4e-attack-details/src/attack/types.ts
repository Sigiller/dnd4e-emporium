/**
 * Shape of the data this module stores on an attack ChatMessage (flags["dnd4e-attack-details"].attack). It is
 * written once, on the rolling client, when the message is created; every client draws the card from it.
 */

/** "damage" is a damage type: it is listed last and drawn in the colour of its type. */
export type KeywordKind = "keyword" | "custom" | "damage";

export interface KeywordTag {
  kind: KeywordKind;
  /** Key of a damage type, effect type or power source in CONFIG.DND4E; the text itself for a custom keyword. */
  key: string;
  /** Text of a custom keyword, which has no table entry. */
  label?: string;
}

/**
 * Where a modifier's number sits in the roll formula dnd4e draws. The system wraps each part of the roll in
 * a span, and each variable of a part with several variables in a span of its own.
 */
export interface FormulaRef {
  /** Index of the part among the bracketed groups of the formula. */
  part: number;
  /** Index of the variable among the part's variables, when the system wraps them one by one. */
  inner?: number;
  /** Index of the term inside that variable's value, for a value that is itself a sum (the weapon's formula). */
  term?: number;
  /** How many terms that sum has; the term is only looked up when the drawn value splits the same way. */
  terms?: number;
}

export interface ModifierTag {
  /**
   * What the modifier is: "base", "ability:<key>", "halfLevel", "proficiency", "enhancement", "weapon",
   * "var:<name>", "effect:<bonus type>", "common:<key>", "ammo", "situational" or "other"; on a damage roll also
   * "damageDice", "maxDice", "critBonus", "versatile", "highCrit", "damageBonus", "extraDamage", "secondaryDamage".
   */
  slug: string;
  value: number;
  /** The amount as text, for one that is not a plain number (damage dice: "2d6"); it is shown in place of `value`. */
  text?: string;
  /** Name of the effect the bonus came from, when it could be told apart. */
  label?: string;
  /** Effects that may have given the bonus, when it could not be pinned on one. */
  sources?: string[];
  /** The number this modifier stands for in the roll formula; absent when it has no number of its own there. */
  ref?: FormulaRef;
}

export interface AttackTarget {
  tokenId: string;
  /** Whether a player owns the target's actor; players may see the defences of such targets. */
  playerOwned: boolean;
}

/** What one temporary effect on the target adds to the defence attacked. */
export interface DefenceAdjustment {
  /** Name of the effect. */
  label: string;
  value: number;
}

export interface AttackDefence {
  /** Defence key: "ac", "fort", "ref" or "wil". */
  key: string;
  /** Value the roll was compared with, after temporary effects and the adjustments made for this attack. */
  value: number;
  /** The target's defence before all of those. */
  base: number;
  /** The temporary effects that moved the defence away from `base`; what they leave unexplained is this attack's own. */
  adjustments?: DefenceAdjustment[];
}

export interface AttackRollFlag {
  target: AttackTarget | null;
  defence: AttackDefence | null;
  immune: boolean;
  /** Kept d20 result, or null when the roll has no d20. */
  natural: number | null;
  total: number;
  /** Lowest d20 result that can score a critical hit. */
  critRange: number;
  /** Highest d20 result that misses automatically. */
  fumbleRange: number;
  /** What the system called the roll ("hit", "miss", "critical", "fumble", "immune" or ""). */
  systemHitState: string;
  modifiers: ModifierTag[];
}

export interface AttackFlag {
  v: number;
  itemUuid: string | null;
  /** Whether a player owns the attacker; the modifiers of such attackers are never hidden. */
  attackerPlayerOwned: boolean;
  keywords: KeywordTag[];
  /** One entry per roll of the message, in the same order. */
  rolls: AttackRollFlag[];
}
