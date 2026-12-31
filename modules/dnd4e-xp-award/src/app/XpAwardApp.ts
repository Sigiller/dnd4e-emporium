import { ReactApplicationV2, singletonOpener } from "@sigiller/foundry-kit/react/app";
import type { ReactNode } from "react";
import { MODULE_ID } from "../constants.js";
import { isIndividualXpEnabled } from "../settings.js";
import { buildXpAwardState, getCombatTokenImages, type XpAwardMode } from "../xp/combat-context.js";
import { xpAwardNode } from "./mount.js";

export class XpAwardApp extends ReactApplicationV2 {
  protected readonly rootClass = "xp-award-react-root";
  #combat?: Combat.Implementation;
  #mode: XpAwardMode;

  constructor(options: { combat?: Combat.Implementation; mode: XpAwardMode }) {
    super();
    this.#combat = options.combat;
    this.#mode = options.mode;
  }

  static override DEFAULT_OPTIONS = {
    id: "dnd4e-xp-award-app",
    classes: ["dnd4e-xp-award", "sheet", "fox4e", "dnd4e"],
    tag: "div",
    window: {
      title: `${MODULE_ID}.dialog.title`,
      icon: "fas fa-star",
      resizable: true,
    },
    position: {
      width: 520,
    },
  };

  protected override async _prepareContext(): Promise<object> {
    return {};
  }

  protected renderReact(): ReactNode {
    return xpAwardNode({
      initialState: buildXpAwardState({ combat: this.#combat, mode: this.#mode }),
      individualXp: isIndividualXpEnabled(),
      mode: this.#mode,
      tokenImages: this.#combat ? getCombatTokenImages(this.#combat) : undefined,
      onClose: () => {
        void this.close();
      },
      onLayoutChange: this.#fit,
    });
  }

  protected override async _onRender(context: object, options: unknown): Promise<void> {
    await super._onRender(context, options);
    requestAnimationFrame(this.#fit);
  }

  #fit = (): void => {
    this.fitToContent(".xp-award-inner", 400);
  };
}

const openXpAwardApp = singletonOpener((combat: Combat.Implementation | undefined, mode: XpAwardMode) => new XpAwardApp({ combat, mode }));

export async function openXpAwardDialog(options?: { combat?: Combat.Implementation; mode?: XpAwardMode }): Promise<void> {
  if (game.system?.id !== "dnd4e") return;
  if (!game.user?.isGM) return;
  const mode = options?.mode ?? (options?.combat ? "auto" : "manual");
  await openXpAwardApp(options?.combat, mode);
}
