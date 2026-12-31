import { localize } from "@sigiller/foundry-kit/i18n";
import { ReactApplicationV2 } from "@sigiller/foundry-kit/react/app";
import type { ReactNode } from "react";
import { getStatusOptions, onStatusOptionsChange, setStatusOptions } from "../status-options.js";
import { statusEffects } from "../types/dnd4e.js";
import { statusSettingsNode } from "./mount.js";
import { NONE, buildStatusRows, rowsToStatusOptions } from "./status-rows.js";
import type { DurationOption } from "./StatusSettingsRoot.js";

function durationOptions(): DurationOption[] {
  const options: DurationOption[] = [{ value: NONE, label: localize("DSEA.DurationNone") }];
  for (const [id, config] of Object.entries(CONFIG.DND4E.durationType)) {
    if (id !== "custom") options.push({ value: id, label: localize(config.label) });
  }
  return options;
}

/** GM settings window: per status, whether it shows in the Token HUD palette and its default duration. */
export class StatusSettingsApp extends ReactApplicationV2 {
  protected readonly rootClass = "dsea-status-settings-root";

  static override DEFAULT_OPTIONS = {
    id: "dsea-status-settings",
    classes: ["dsea-status-settings"],
    tag: "div",
    window: {
      title: "DSEA.Settings.StatusOptions.Name",
      icon: "fa-solid fa-list-check",
      contentClasses: ["standard-form"],
      resizable: true,
    },
    position: { width: 700, height: 680 },
  };

  /** Removes the listener re-rendering the form when the setting changes elsewhere. */
  #stopListening: (() => void) | null = null;

  protected override async _onRender(context: object, options: unknown): Promise<void> {
    this.#stopListening ??= onStatusOptionsChange(() => {
      this.rerender();
    });
    await super._onRender(context, options);
  }

  protected renderReact(): ReactNode {
    return statusSettingsNode({
      initialRows: buildStatusRows(statusEffects(), getStatusOptions(), localize, (a, b) =>
        a.localeCompare(b, game.i18n?.lang)
      ),
      durationOptions: durationOptions(),
      onSave: async (rows) => {
        await setStatusOptions(rowsToStatusOptions(rows));
        await this.close();
      },
    });
  }

  protected override onCloseReact(): void {
    this.#stopListening?.();
    this.#stopListening = null;
  }
}
