import { modifiersVisibility } from "../attack/visibility.js";
import { MODULE_ID } from "../constants.js";
import { effectiveTypes } from "../damage/formula.js";
import type { DamageFlag } from "../damage/types.js";
import { modifierViews, type CardLabels, type ModifierView, type Viewer } from "./view.js";

/**
 * Turns the stored DamageFlag into what one user's damage card shows. Kept free of Foundry globals so it can be
 * unit-tested; chat/labels.ts supplies the real tables.
 */

export interface DamageHitView {
  /** The roll used the power's critical or miss formula; a normal hit has no line of its own. */
  outcome: "critical" | "miss";
  label: string;
}

/** The damage types of one block of the roll: their keys pick its colour and icons. */
export interface DamageTypesView {
  /** Damage type keys; never empty. */
  keys: string[];
  /** "Fire", "Cold, Lightning". */
  label: string;
}

export interface DamageTotalView extends DamageTypesView {
  total: number;
}

export interface DamageCardView {
  hit: DamageHitView | null;
  modifiers: ModifierView[];
  modifiersGmOnly: boolean;
  /**
   * The damage types each top-level term of the roll formula is drawn with, in order; empty when they are not
   * known, and the formula then stays one plain line.
   */
  terms: DamageTypesView[];
  /** The total by damage type, when the roll dealt damage of more than one kind. */
  totals: DamageTotalView[];
}

const own = (key: string): string => `${MODULE_ID}.${key}`;

function typesView(keys: readonly string[], labels: CardLabels): DamageTypesView {
  return { keys: [...keys], label: keys.map((key) => labels.keywords[key] ?? key).join(", ") };
}

export function buildDamageView(flag: DamageFlag, viewer: Viewer, labels: CardLabels): DamageCardView {
  const visibility = modifiersVisibility({
    isGM: viewer.isGM,
    showNpcModifiers: viewer.showNpcModifiers,
    attackerPlayerOwned: flag.attackerPlayerOwned,
  });
  const showModifiers = viewer.showModifiers && visibility.visible;
  // A divided total (half damage) no longer matches the sum of its parts, so they are left out.
  const showTotals = flag.groups.length > 1 && flag.divisor === 1;
  return {
    hit:
      flag.hitType === "normal"
        ? null
        : { outcome: flag.hitType === "crit" ? "critical" : "miss", label: labels.localize(own(`outcome.${flag.hitType === "crit" ? "critical" : "miss"}`)) },
    modifiers: showModifiers ? modifierViews(flag.modifiers, labels) : [],
    modifiersGmOnly: showModifiers && visibility.gmOnly,
    terms: effectiveTypes(flag.termTypes ?? []).map((keys) => typesView(keys, labels)),
    totals: showTotals
      ? flag.groups.map((group) => ({ ...typesView(group.types.length > 0 ? group.types : ["physical"], labels), total: group.total }))
      : [],
  };
}
