import type { AttackFlag } from "./attack/types.js";
import type { DamageFlag } from "./damage/types.js";
import type { DetailVisibility } from "./attack/visibility.js";
import type { HpChangeFlag } from "./hp/hp-change.js";
import type { AreaTargeting } from "./templates/area-targets.js";
import type { Dnd4eGlobal } from "./types/dnd4e.js";

declare global {
  interface CONFIG {
    /** dnd4e tables this module reads; the system localizes their labels during i18nInit. */
    DND4E: {
      abilityScores: Record<string, { label?: string; labelShort?: string } | undefined>;
      defensives: Record<string, { label?: string; abbreviation?: string } | undefined>;
      commonAttackBonuses: Record<string, { label?: string; value?: number } | undefined>;
      damageTypes: Record<string, string | undefined>;
      effectTypes: Record<string, string | undefined>;
      powerSource: Record<string, string | undefined>;
      powerUseType: Record<string, string | undefined>;
      rangeType: Record<string, { label?: string } | undefined>;
      weaponProperties: Record<string, string | undefined>;
    };
  }

  const dnd4e: Dnd4eGlobal;
}

declare module "fvtt-types/configuration" {
  export interface SettingConfig {
    "dnd4e-attack-details.defenceVisibility": DetailVisibility;
    "dnd4e-attack-details.marginVisibility": DetailVisibility;
    "dnd4e-attack-details.showNpcModifiers": boolean;
    "dnd4e-attack-details.showKeywords": boolean;
    "dnd4e-attack-details.showModifiers": boolean;
    "dnd4e-attack-details.showTargetTabs": boolean;
    "dnd4e-attack-details.areaTargeting": AreaTargeting;
    "dnd4e-attack-details.removeAreaTemplates": boolean;
    "dnd4e-attack-details.attackAfterTemplate": boolean;
  }

  export interface FlagConfig {
    ChatMessage: {
      "dnd4e-attack-details": {
        attack?: AttackFlag;
        damage?: DamageFlag;
        hpChange?: HpChangeFlag;
      };
    };
  }
}

export {};
