import { MODULE_ID } from "./constants.js";
import { localize } from "@sigiller/foundry-kit/i18n";

export const SETTING_SHOW_ON_COMBAT_END = "showOnCombatEnd";
export const SETTING_INDIVIDUAL_XP = "individualXp";
export const SETTING_PARTY_FOLDER_NAME = "partyFolderName";

export function registerSettings(): void {
  game.settings?.register(MODULE_ID, SETTING_SHOW_ON_COMBAT_END, {
    name: localize(`${MODULE_ID}.settings.showOnCombatEnd.name`),
    hint: localize(`${MODULE_ID}.settings.showOnCombatEnd.hint`),
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
  });

  game.settings?.register(MODULE_ID, SETTING_INDIVIDUAL_XP, {
    name: localize(`${MODULE_ID}.settings.individualXp.name`),
    hint: localize(`${MODULE_ID}.settings.individualXp.hint`),
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
  });

  game.settings?.register(MODULE_ID, SETTING_PARTY_FOLDER_NAME, {
    name: localize(`${MODULE_ID}.settings.partyFolderName.name`),
    hint: localize(`${MODULE_ID}.settings.partyFolderName.hint`),
    scope: "world",
    config: true,
    type: String,
    default: "Party",
  });
}

export function showOnCombatEnd(): boolean {
  return Boolean(game.settings?.get(MODULE_ID, SETTING_SHOW_ON_COMBAT_END));
}

export function isIndividualXpEnabled(): boolean {
  return Boolean(game.settings?.get(MODULE_ID, SETTING_INDIVIDUAL_XP));
}

/** This module's party folder name; the dnd4e-party-sheet setting takes precedence (see getPartyFolder). */
export function getOwnPartyFolderName(): string {
  return String(game.settings?.get(MODULE_ID, SETTING_PARTY_FOLDER_NAME) ?? "Party");
}
