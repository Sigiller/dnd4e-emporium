import { DETAIL_VISIBILITY_VALUES, isDetailVisibility, type DetailVisibility } from "./attack/visibility.js";
import { AREA_TARGETING_VALUES, isAreaTargeting, type AreaTargeting } from "./templates/area-targets.js";
import {
  AREA_TARGETING_SETTING,
  ATTACK_AFTER_TEMPLATE_SETTING,
  ATTACK_FLAG,
  DAMAGE_FLAG,
  DEFENCE_VISIBILITY_SETTING,
  MARGIN_VISIBILITY_SETTING,
  MODULE_ID,
  NPC_MODIFIERS_SETTING,
  REMOVE_TEMPLATES_SETTING,
  SHOW_KEYWORDS_SETTING,
  SHOW_MODIFIERS_SETTING,
  TARGET_TABS_SETTING,
} from "./constants.js";

/** Redraw the attack and damage cards already in the chat log so a changed setting shows at once. */
function refreshAttackCards(): void {
  for (const message of game.messages ?? []) {
    const flags = message.flags[MODULE_ID];
    if (flags?.[ATTACK_FLAG] || flags?.[DAMAGE_FLAG]) void ui.chat?.updateMessage(message);
  }
}

type VisibilitySetting = typeof DEFENCE_VISIBILITY_SETTING | typeof MARGIN_VISIBILITY_SETTING;

/**
 * A target's defence is the GM's to know; the margin of the roll is shown to the table, as "Hit by +5" is the point
 * of the card (with the roll total in view it also gives the defence away, which the setting's hint says).
 */
const VISIBILITY_DEFAULTS: Record<VisibilitySetting, DetailVisibility> = {
  [DEFENCE_VISIBILITY_SETTING]: "gm",
  [MARGIN_VISIBILITY_SETTING]: "all",
};

export function registerSettings(): void {
  const settings = game.settings;
  if (!settings) return;
  const key = (name: string, part: "name" | "hint"): string => `${MODULE_ID}.settings.${name}.${part}`;

  const visibilityChoices = Object.fromEntries(DETAIL_VISIBILITY_VALUES.map((value) => [value, `${MODULE_ID}.settings.visibility.${value}`]));
  for (const [name, fallback] of Object.entries(VISIBILITY_DEFAULTS) as [VisibilitySetting, DetailVisibility][]) {
    settings.register(MODULE_ID, name, {
      name: key(name, "name"),
      hint: key(name, "hint"),
      scope: "world",
      config: true,
      type: String,
      choices: visibilityChoices,
      default: fallback,
      onChange: refreshAttackCards,
    });
  }

  settings.register(MODULE_ID, NPC_MODIFIERS_SETTING, {
    name: key(NPC_MODIFIERS_SETTING, "name"),
    hint: key(NPC_MODIFIERS_SETTING, "hint"),
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    onChange: refreshAttackCards,
  });

  settings.register(MODULE_ID, SHOW_KEYWORDS_SETTING, {
    name: key(SHOW_KEYWORDS_SETTING, "name"),
    hint: key(SHOW_KEYWORDS_SETTING, "hint"),
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: refreshAttackCards,
  });

  settings.register(MODULE_ID, SHOW_MODIFIERS_SETTING, {
    name: key(SHOW_MODIFIERS_SETTING, "name"),
    hint: key(SHOW_MODIFIERS_SETTING, "hint"),
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: refreshAttackCards,
  });

  // Read each time the attack dialog opens, so a change needs no redraw
  settings.register(MODULE_ID, TARGET_TABS_SETTING, {
    name: key(TARGET_TABS_SETTING, "name"),
    hint: key(TARGET_TABS_SETTING, "hint"),
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
  });

  // Both are read when a template is placed or a roll is made
  settings.register(MODULE_ID, AREA_TARGETING_SETTING, {
    name: key(AREA_TARGETING_SETTING, "name"),
    hint: key(AREA_TARGETING_SETTING, "hint"),
    scope: "world",
    config: true,
    type: String,
    choices: Object.fromEntries(AREA_TARGETING_VALUES.map((value) => [value, `${MODULE_ID}.settings.${AREA_TARGETING_SETTING}.${value}`])),
    default: "text",
  });

  settings.register(MODULE_ID, REMOVE_TEMPLATES_SETTING, {
    name: key(REMOVE_TEMPLATES_SETTING, "name"),
    hint: key(REMOVE_TEMPLATES_SETTING, "hint"),
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
  });

  // Each user's own choice, as the dialog opens on the client of the user who placed the template
  settings.register(MODULE_ID, ATTACK_AFTER_TEMPLATE_SETTING, {
    name: key(ATTACK_AFTER_TEMPLATE_SETTING, "name"),
    hint: key(ATTACK_AFTER_TEMPLATE_SETTING, "hint"),
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
  });
}

function visibilitySetting(name: VisibilitySetting): DetailVisibility {
  const value = game.settings?.get(MODULE_ID, name);
  return isDetailVisibility(value) ? value : VISIBILITY_DEFAULTS[name];
}

export function getDefenceVisibility(): DetailVisibility {
  return visibilitySetting(DEFENCE_VISIBILITY_SETTING);
}

export function getMarginVisibility(): DetailVisibility {
  return visibilitySetting(MARGIN_VISIBILITY_SETTING);
}

export function showNpcModifiers(): boolean {
  return game.settings?.get(MODULE_ID, NPC_MODIFIERS_SETTING) ?? true;
}

export function showKeywords(): boolean {
  return game.settings?.get(MODULE_ID, SHOW_KEYWORDS_SETTING) ?? true;
}

export function showModifiers(): boolean {
  return game.settings?.get(MODULE_ID, SHOW_MODIFIERS_SETTING) ?? true;
}

export function showTargetTabs(): boolean {
  return game.settings?.get(MODULE_ID, TARGET_TABS_SETTING) ?? true;
}

export function getAreaTargeting(): AreaTargeting {
  const value = game.settings?.get(MODULE_ID, AREA_TARGETING_SETTING);
  return isAreaTargeting(value) ? value : "text";
}

export function removeAreaTemplates(): boolean {
  return game.settings?.get(MODULE_ID, REMOVE_TEMPLATES_SETTING) ?? true;
}

export function attackAfterTemplate(): boolean {
  return game.settings?.get(MODULE_ID, ATTACK_AFTER_TEMPLATE_SETTING) ?? true;
}
