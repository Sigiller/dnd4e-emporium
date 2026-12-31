import { formatMessage, localize } from "@sigiller/foundry-kit/i18n";
import { getDefenceVisibility, getMarginVisibility, showKeywords, showModifiers, showNpcModifiers } from "../settings.js";
import type { CardLabels, Viewer } from "./view.js";

function pick<T>(table: Record<string, T | undefined> | undefined, read: (entry: T) => string | undefined): Record<string, string | undefined> {
  return Object.fromEntries(Object.entries(table ?? {}).map(([key, entry]) => [key, entry === undefined ? undefined : read(entry)]));
}

/** The label tables of the running game: dnd4e's CONFIG tables plus this module's own strings. */
export function cardLabels(): CardLabels {
  const config = CONFIG.DND4E;
  return {
    keywords: { ...config.damageTypes, ...config.effectTypes, ...config.powerSource },
    abilities: pick(config.abilityScores, (entry) => entry.label),
    defences: pick(config.defensives, (entry) => entry.abbreviation),
    commonBonuses: pick(config.commonAttackBonuses, (entry) => entry.label),
    systemStates: {
      hit: localize("DND4E.AttackRollHit"),
      miss: localize("DND4E.AttackRollMiss"),
      critical: localize("DND4E.AttackRollHitCrit"),
      fumble: localize("DND4E.AttackRollMissCrit"),
      immune: localize("DND4E.Immune"),
    },
    localize,
    format: formatMessage,
  };
}

/** The current user and the settings that decide what their card shows. */
export function currentViewer(): Viewer {
  return {
    isGM: game.user?.isGM ?? false,
    defenceVisibility: getDefenceVisibility(),
    marginVisibility: getMarginVisibility(),
    showNpcModifiers: showNpcModifiers(),
    showKeywords: showKeywords(),
    showModifiers: showModifiers(),
  };
}
