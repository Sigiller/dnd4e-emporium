import { ReactApplicationV2, singletonOpener } from "@sigiller/foundry-kit/react/app";
import type { ReactNode } from "react";
import { MODULE_ID } from "../constants.js";
import { localize } from "@sigiller/foundry-kit/i18n";
import { openLootbox, currentOdds } from "../open/open-box.js";
import { getPartyMembers } from "../party/party-members.js";
import { getChatVisibility, getLootboxConfig, onLootboxConfigChange } from "../settings.js";
import { purseGoldValue } from "../purse.js";
import { buildLootboxTables } from "../tables/build-tables.js";
import { findLootboxTables } from "../tables/registry.js";
import { readActorLevel } from "@sigiller/foundry-kit/dnd4e";
import { readActorPurse } from "../types/dnd4e.js";
import type { BuyerOption, LootboxController } from "./controller.js";
import { lootboxNode } from "./mount.js";

const { DialogV2 } = foundry.applications.api;

function buyers(): BuyerOption[] {
  return getPartyMembers().flatMap((actor) =>
    actor.id
      ? [{ id: actor.id, name: actor.name, level: readActorLevel(actor), gold: purseGoldValue(readActorPurse(actor)) }]
      : []
  );
}

function partyLevel(): number {
  const levels = getPartyMembers().map(readActorLevel);
  if (levels.length === 0) return 1;
  return Math.round(levels.reduce((sum, l) => sum + l, 0) / levels.length);
}

const controller: LootboxController = {
  buyers,
  tablesReady: () => findLootboxTables() !== null,
  odds: currentOdds,
  defaultVisibility: getChatVisibility,
  open: async (level, buyerId, chargeAndGrant, visibility) =>
    openLootbox({ level, buyer: buyerId ? game.actors?.get(buyerId) ?? null : null, chargeAndGrant, visibility }),
  buildTables: buildLootboxTables,
  confirmRebuild: async () =>
    Boolean(
      await DialogV2.confirm({
        window: { title: localize(`${MODULE_ID}.dialog.rebuildTitle`) },
        content: `<p>${localize(`${MODULE_ID}.dialog.rebuildConfirm`)}</p>`,
      })
    ),
};

export class LootboxApp extends ReactApplicationV2 {
  protected readonly rootClass = "lootbox-react-root";
  #initialLevel: number;
  #stopListening: (() => void) | null = null;

  constructor(initialLevel: number) {
    super();
    this.#initialLevel = initialLevel;
  }

  static override DEFAULT_OPTIONS = {
    id: "dnd4e-lootbox-app",
    classes: ["dnd4e-lootbox", "sheet", "fox4e", "dnd4e"],
    tag: "div",
    window: {
      title: `${MODULE_ID}.dialog.title`,
      icon: "fa-solid fa-box-open",
      resizable: true,
    },
    position: {
      width: 460,
    },
  };

  protected override async _prepareContext(): Promise<object> {
    return {};
  }

  protected renderReact(): ReactNode {
    return lootboxNode({
      controller,
      config: getLootboxConfig(),
      initialLevel: this.#initialLevel,
      onLayoutChange: this.#fit,
    });
  }

  protected override async _onRender(context: object, options: unknown): Promise<void> {
    this.#stopListening ??= onLootboxConfigChange(() => {
      this.rerender();
    });
    await super._onRender(context, options);
    requestAnimationFrame(this.#fit);
  }

  /** Stable callback so the React effect that fits the window does not rerun on every render. */
  #fit = (): void => {
    this.fitToContent(".lootbox-inner", 420);
  };

  protected override onCloseReact(): void {
    this.#stopListening?.();
    this.#stopListening = null;
  }
}

const openLootboxApp = singletonOpener((level: number) => new LootboxApp(level));

export async function openLootboxDialog(options?: { level?: number }): Promise<void> {
  if (game.system?.id !== "dnd4e" || !game.user?.isGM) return;
  await openLootboxApp(options?.level ?? partyLevel());
}
