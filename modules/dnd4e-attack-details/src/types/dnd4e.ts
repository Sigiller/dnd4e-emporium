/**
 * Typed cast points for the dnd4e system objects this module reads (dnd4e 0.9.3).
 */
import type { CommonBonus } from "../attack/modifiers.js";
import type { AreaPower } from "../templates/area-targets.js";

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

/** What the attack roll dialog is drawn from (helpers/dice.mjs, `targDataArray`). */
export interface RollDialogTargetData {
  /** False when the attack is rolled without a target. */
  hasTarget?: boolean;
  /** One entry per target, in the order of the user's targets; a single empty one when there is no target. */
  targets?: RollDialogTarget[];
}

/**
 * The roll the dialog was opened for (helpers/dice.mjs, `rollConfig`): what `d20Roll` was called with, the
 * situational "@bonus" added to its parts.
 */
export interface RollDialogConfig {
  parts?: (string | number)[];
  actor?: unknown;
  data?: { item?: { attack?: { def?: string | null } } } | null;
  /** `attackedDef` is the defence the dialog offers for a target; the system sets it only for an attack with targets. */
  options?: { attackedDef?: string | null } | null;
  /** The same object as the dialog's `targetData`; the roll reads the targets' bonus values from it. */
  targDataArray?: RollDialogTargetData;
  [key: string]: unknown;
}

/** The part of dnd4e's RollDialog application this module reads (applications/apps/dice/roll-dialog.mjs). */
export interface RollDialogLike {
  /** The dialog's form element; null before the first render. */
  element: HTMLElement | null;
  /** Index of the target tab shown; the system shows it again on every render. */
  currentTab?: number;
  dialogData?: {
    isAttackRoll?: boolean;
    targetData?: RollDialogTargetData;
  };
  rollConfig?: RollDialogConfig;
  render?: () => Promise<unknown>;
}

/** What `d20Roll` opens the dialog with. */
export interface RollDialogArguments {
  dialogData?: { targetData?: RollDialogTargetData };
}

/** The RollDialog class: `d20Roll` opens the dialog through this static method. */
export interface RollDialogClassLike {
  asPromise?: (args: RollDialogArguments) => Promise<unknown>;
}

/** Core's hover handlers of a placeable, which mark it on the canvas as the pointer over it does. */
export interface HoverableTokenLike {
  destroyed?: boolean;
  _onHoverIn?: (event: Event, options?: { hoverOutOthers?: boolean }) => unknown;
  _onHoverOut?: (event: Event) => unknown;
}

/** The part of a TokenDocument the area templates read. */
export interface AreaTokenLike {
  id: string | null;
  disposition: number;
  hidden: boolean;
  actor: { uuid: string; statuses?: Set<string> } | null;
  /** The token on the canvas; null when the scene is not the one viewed. */
  object: { visible?: boolean } | null;
  testInsideRegion: (region: TemplateRegionLike) => boolean;
}

/** The part of a power's data the area templates read; an Item and its plain data both have it. */
export interface TemplatePowerLike {
  system?: AreaPower & { autoTarget?: { mode?: string | null; includeSelf?: boolean | null } | null };
}

/** The part of an actor the undo of a hit point change reads and writes. */
export interface HpActorLike {
  uuid: string;
  name: string;
  /** A creature that never had temporary hit points has null there. */
  system: { attributes: { hp: { value: number | null; max: number | null }; temphp: { value: number | null } } };
  update: (data: Record<string, number>, options?: Record<string, unknown>) => Promise<unknown>;
}

/** A power on an actor, as far as the module needs it to open the power's attack (documents/item.mjs). */
export interface AttackingItemLike extends TemplatePowerLike {
  hasAttack?: boolean;
  /** Opens the attack dialog, or rolls at once when the options ask for fast-forward. */
  rollAttack?: (options?: Record<string, unknown>) => Promise<unknown>;
}

/** The part of dnd4e's Actor4e the module wraps (documents/actor.mjs). */
export interface PowerUserLike {
  /**
   * Uses a power. With `fastForward` the system posts the card, places the template and rolls the attack and the
   * damage one after another, without dialogs.
   */
  usePower?: (this: unknown, item: { uuid?: string } | null | undefined, options?: { fastForward?: boolean }) => Promise<unknown>;
}

/**
 * A RegionDocument as dnd4e's `Item4e#placeTemplate` creates it for a power: the flags name the power and the
 * actor using it, and keep the power's data in case the item is gone.
 */
export interface TemplateRegionLike {
  id: string | null;
  parent: {
    tokens: Iterable<AreaTokenLike>;
    regions: Iterable<TemplateRegionLike>;
    deleteEmbeddedDocuments: (type: "Region", ids: string[]) => Promise<unknown>;
  } | null;
  /** By user id; the system makes the user who placed the template its owner. */
  ownership?: Record<string, number | undefined>;
  behaviors?: { size: number };
  flags: { dnd4e?: { origin?: unknown; actorUuid?: unknown; item?: TemplatePowerLike | null } };
}

/** The `dnd4e` global the system installs (module/dnd4e.mjs). */
export interface Dnd4eGlobal {
  helpers?: {
    dice?: {
      /** Builds the per-target data of an attack and opens the roll dialog with it (helpers/dice.mjs). */
      d20Roll?: (form: null, config: Record<string, unknown>) => Promise<unknown>;
    };
  };
  utils: {
    /** The weapon or implement a power is used with; null when it uses none. */
    getWeaponUse: (itemData: unknown, actor: unknown) => Dnd4eWeaponLike | null;
  };
}
