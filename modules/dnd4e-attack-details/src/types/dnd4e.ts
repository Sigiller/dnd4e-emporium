/**
 * Typed cast points for the dnd4e system objects this module reads (dnd4e 0.9.3).
 */
import type { CommonBonus } from "../attack/modifiers.js";

/** One change of a dnd4e ActiveEffect (effect.system.changes). */
export interface Dnd4eEffectChange {
  key: string;
  /** How the value is applied: "add", "override", "upgrade", ... */
  type?: string;
  value: string | number;
}

export interface Dnd4eEffectLike {
  name: string;
  /** Whether the effect has a duration (dnd4e counts its own duration types too). */
  isTemporary: boolean;
  /** Ids of the status conditions the effect stands for. */
  statuses: Set<string>;
  system: { changes?: Dnd4eEffectChange[] };
}

/** The part of dnd4e's Actor4e this module reads. */
export interface Dnd4eActorLike {
  hasPlayerOwner: boolean;
  appliedEffects: Dnd4eEffectLike[];
  getRollData: () => Record<string, unknown>;
  system: {
    defences?: Record<string, { value?: number } | undefined>;
    /** Global modifiers; `attack` and `damage` hold one number per bonus type next to bookkeeping fields. */
    modifiers?: { attack?: Record<string, unknown>; damage?: Record<string, unknown> };
  };
}

/** Ammunition dnd4e's rollAttack leaves on the power or weapon that spent it (item._ammo). */
export interface Dnd4eAmmoLike {
  system: { attackBonus?: number | string | null };
}

/** The part of a dnd4e weapon Item this module reads. */
export interface Dnd4eWeaponLike {
  _ammo?: Dnd4eAmmoLike;
  system: {
    /** "simpleM", "militaryR", "implement", ... */
    weaponType?: string;
    attackForm?: string;
    attackFormImp?: string;
    /** The weapon's damage bonus formula behind @wepDamage, e.g. "@enhance". */
    damageForm?: string;
    damageFormImp?: string;
  };
}

/** The part of a dnd4e power (or other attacking Item) this module reads. */
export interface Dnd4eItemLike {
  uuid: string;
  type: string;
  actor: Dnd4eActorLike | null;
  _ammo?: Dnd4eAmmoLike;
  system: {
    /** Damage types ticked on the power itself. */
    damageType?: Record<string, unknown>;
    effectType?: Record<string, unknown>;
    powersource?: string | null;
    secondPowersource?: string | null;
    /** Custom keywords, separated by ";". */
    keywordsCustom?: string | null;
    attack?: { ability?: string | null; isBasic?: boolean };
    /** The power's damage on a hit, e.g. "@powBase + @powerMod + @wepDamage". */
    hit?: { formula?: string | null };
  };
  /** Damage types the item deals: its own, or those of the weapon it is used with. */
  getDamageType?: () => Record<string, unknown> | null | undefined;
  getRollData: (options?: { variance?: unknown }) => Record<string, unknown> | null;
}

/** The part of dnd4e's Token4e placeable this module reads. */
export interface Dnd4eTokenLike {
  id: string;
  actor: Dnd4eActorLike | null;
}

/** The `config` argument of the `dnd4e.preAttackRoll` hook (helpers/dice.mjs). */
export interface PreAttackRollConfig {
  /** The parts of the roll about to be made for this target. */
  rollExpression?: (string | number)[];
  /** Null when the system collapsed the common bonuses into one number (fast-forward with that setting on). */
  commonAttackBonuses?: Record<string, CommonBonus> | null;
  targetOptions?: { variance?: unknown };
}

/** The `targetData` argument of the `dnd4e.rollAttack` hook: parallel arrays, one entry per target. */
export interface RollAttackTargetData {
  targets?: Dnd4eTokenLike[];
  /** Defence key attacked, e.g. "ac". */
  targDefArray?: string[];
  /** The defence value each roll was compared with, after effect bonuses. */
  targDefValArray?: number[];
  targImmArray?: (boolean | null | undefined)[];
}

/** What dnd4e stores about the target on each roll of an attack message (roll.options.multirollData). */
export interface MultirollData {
  targetID?: string;
  hitstate?: string;
}

/** The options of a dnd4e RollWithOriginalExpression this module reads. */
export interface Roll4eOptions {
  expressionArr?: (string | number)[];
  parts?: (string | number)[];
  formulaInnerData?: Record<string, string | number>;
  multirollData?: MultirollData;
  /** Set on a damage roll made for a hit, a critical hit or a miss. */
  hitTypeDamage?: boolean;
  hitTypeHealing?: boolean;
  /** "normal", "crit" or "miss" on a damage roll. */
  hitType?: string;
  /** What the damage total is divided by, per hit type (half damage on a miss, a weakened attacker). */
  divisors?: Record<string, { value?: number; reason?: string[] } | undefined>;
}

/** The speaker dnd4e passes to its `dnd4e.rollDamage` hook (ChatMessage.getSpeaker). */
export interface SpeakerLike {
  actor?: string | null;
  token?: string | null;
}

/** What dnd4e's attack roll dialog holds for one target (helpers/dice.mjs, `targDataArray.targets`). */
export interface RollDialogTarget {
  name?: string;
  /** By common attack bonus key: what the bonus is worth for this attacker, and whether the system ticked it. */
  targetBonuses?: Record<string, { value?: unknown; shouldApply?: boolean } | undefined>;
}

/** The part of dnd4e's RollDialog application this module reads (applications/apps/dice/roll-dialog.mjs). */
export interface RollDialogLike {
  /** The dialog's form element; null before the first render. */
  element: HTMLElement | null;
  /** Index of the target tab shown; the system shows it again on every render. */
  currentTab?: number;
  dialogData?: {
    isAttackRoll?: boolean;
    targetData?: {
      /** False when the attack is rolled without a target. */
      hasTarget?: boolean;
      /** One entry per target, in the order of the user's targets. */
      targets?: RollDialogTarget[];
    };
  };
}

/** Core's hover handlers of a placeable, which mark it on the canvas as the pointer over it does. */
export interface HoverableTokenLike {
  destroyed?: boolean;
  _onHoverIn?: (event: Event, options?: { hoverOutOthers?: boolean }) => unknown;
  _onHoverOut?: (event: Event) => unknown;
}

/** The `dnd4e` global the system installs (module/dnd4e.mjs). */
export interface Dnd4eGlobal {
  utils: {
    /** The weapon or implement a power is used with; null when it uses none. */
    getWeaponUse: (itemData: unknown, actor: unknown) => Dnd4eWeaponLike | null;
  };
}
