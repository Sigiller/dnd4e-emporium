import { ReactApplicationV2 } from "@sigiller/foundry-kit/react/app";
import type { ReactNode } from "react";
import { MODULE_ID } from "../constants.js";
import { DEFAULT_CONFIG, typesToRestore } from "../model/config.js";
import { getLootboxConfig, setLootboxConfig } from "../settings.js";
import { syncPoolWeights, syncStructuralTables } from "../tables/build-tables.js";
import { findLootboxTables, poolCellsFromTables, poolPricesFromTables } from "../tables/registry.js";
import type { SettingsController } from "./controller.js";
import { lootboxSettingsNode } from "./mount.js";

/** GM settings window: every weight, ratio, target and box price the module uses. */
export class LootboxSettingsApp extends ReactApplicationV2 {
  protected readonly rootClass = "lootbox-settings-root";

  static override DEFAULT_OPTIONS = {
    id: "dnd4e-lootbox-settings",
    classes: ["dnd4e-lootbox", "dnd4e-lootbox-settings", "sheet", "fox4e", "dnd4e"],
    tag: "div",
    window: {
      title: `${MODULE_ID}.config.title`,
      icon: "fa-solid fa-sliders",
      resizable: true,
    },
    position: { width: 760, height: 760 },
  };

  /** One controller per window, so a later render passes the form the same props. */
  readonly #controller: SettingsController = {
    current: getLootboxConfig,
    defaults: DEFAULT_CONFIG,
    pool: () => {
      const tables = findLootboxTables();
      return tables ? { cells: poolCellsFromTables(tables), actual: poolPricesFromTables(tables) } : null;
    },
    save: async (config) => {
      const before = getLootboxConfig();
      await setLootboxConfig(config);
      const saved = getLootboxConfig();
      const tablesSynced = await syncStructuralTables(saved.model);
      const pools = await syncPoolWeights(saved.typeWeights);
      return { tablesSynced, pools, restore: typesToRestore(before.typeWeights, saved.typeWeights) };
    },
    close: () => void this.close(),
  };

  protected renderReact(): ReactNode {
    return lootboxSettingsNode({ controller: this.#controller });
  }
}
