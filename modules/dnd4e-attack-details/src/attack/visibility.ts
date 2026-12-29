/**
 * Who sees a detail of the attack against a target (its defence value, the margin of the roll):
 * nobody, the GM alone, the GM plus players when a player owns the target, or everyone.
 */
export type DetailVisibility = "off" | "gm" | "owned" | "all";

export const DETAIL_VISIBILITY_VALUES: readonly DetailVisibility[] = ["off", "gm", "owned", "all"];

export function isDetailVisibility(value: unknown): value is DetailVisibility {
  return typeof value === "string" && (DETAIL_VISIBILITY_VALUES as readonly string[]).includes(value);
}

export interface Visibility {
  /** Whether the current user sees the detail at all. */
  visible: boolean;
  /** True when the user sees it only because they are the GM; the card marks such details. */
  gmOnly: boolean;
}

function forViewer(isGM: boolean, playersSee: boolean): Visibility {
  return { visible: isGM || playersSee, gmOnly: isGM && !playersSee };
}

/** Whether the current user sees a detail of the attack against one target, under that detail's setting. */
export function detailVisibility(options: { isGM: boolean; setting: DetailVisibility; targetPlayerOwned: boolean }): Visibility {
  if (options.setting === "off") return { visible: false, gmOnly: false };
  const playersSee = options.setting === "all" || (options.setting === "owned" && options.targetPlayerOwned);
  return forViewer(options.isGM, playersSee);
}

/** The modifiers of a player-owned attacker are always public; those of other attackers follow the setting. */
export function modifiersVisibility(options: {
  isGM: boolean;
  showNpcModifiers: boolean;
  attackerPlayerOwned: boolean;
}): Visibility {
  return forViewer(options.isGM, options.attackerPlayerOwned || options.showNpcModifiers);
}
