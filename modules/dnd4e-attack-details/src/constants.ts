export const MODULE_ID = "dnd4e-attack-details";

/** Flag on an attack ChatMessage holding the data this module draws from (AttackFlag). */
export const ATTACK_FLAG = "attack";

/** Flag on a damage ChatMessage holding the data this module draws from (DamageFlag). */
export const DAMAGE_FLAG = "damage";

/** Flag on a hit point message of the 4e Compendium module: the creature and the change (HpChangeFlag). */
export const HP_FLAG = "hpChange";

/** Version of the AttackFlag shape; bump when the stored shape changes. */
export const FLAG_VERSION = 1;

export const DEFENCE_VISIBILITY_SETTING = "defenceVisibility";
export const MARGIN_VISIBILITY_SETTING = "marginVisibility";
export const NPC_MODIFIERS_SETTING = "showNpcModifiers";
export const SHOW_KEYWORDS_SETTING = "showKeywords";
export const SHOW_MODIFIERS_SETTING = "showModifiers";
export const TARGET_TABS_SETTING = "showTargetTabs";
export const AREA_TARGETING_SETTING = "areaTargeting";
export const REMOVE_TEMPLATES_SETTING = "removeAreaTemplates";
export const ATTACK_AFTER_TEMPLATE_SETTING = "attackAfterTemplate";
