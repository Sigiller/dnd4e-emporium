import { createRoot, type Root } from "react-dom/client";
import { ThemeProvider } from "styled-components";
import { MODULE_ID } from "../constants.js";
import { localize } from "../i18n.js";
import { showTargetTabs } from "../settings.js";
import { schemeForTextColour } from "../styles/scheme.js";
import { attackDetailsTheme, dialogVariables } from "../styles/theme.js";
import type { HoverableTokenLike, RollDialogLike } from "../types/dnd4e.js";
import { dialogParts, readChoices, showPanel, targetTitle, writeChoices } from "./dialog-dom.js";
import { forgetDialog, registerTargetSync, releaseTarget, trackDialog } from "./sync.js";
import { applyToAll, clampTab, formatTotal, targetTotal } from "./target-tabs.js";
import { TargetTabs, type TargetTabView } from "./TargetTabs.js";

const HOST_CLASS = "dad-target-tabs";

/** What this module added to one open dialog, and how to take it away. */
const mounted = new WeakMap<object, () => void>();

function unmount(app: object): void {
  mounted.get(app)?.();
  mounted.delete(app);
}

/** Show a token as hovered on the canvas, as the pointer over it would; the method is core's own. */
function hoverToken(token: HoverableTokenLike | undefined, hovered: boolean, event: Event): void {
  if (!token || token.destroyed) return;
  try {
    if (hovered) token._onHoverIn?.(event, { hoverOutOthers: true });
    else token._onHoverOut?.(event);
  } catch (error) {
    console.warn(`${MODULE_ID} | could not mark the target on the canvas`, error);
  }
}

/**
 * Replace the system's "← Target: name →" row with a tab per target and the shown target's name under them. The
 * fields stay the system's own, one hidden panel per target, so the roll reads them as before; the tabs only
 * choose which panel is shown.
 */
function mountTargetTabs(app: RollDialogLike): void {
  unmount(app);
  if (!showTargetTabs()) return;
  const data = app.dialogData;
  const form = app.element;
  if (!form || !data?.isAttackRoll || !data.targetData?.hasTarget) return;
  const parts = dialogParts(form);
  if (!parts) return;
  const tokens = Array.from(game.user?.targets ?? []);
  // The panels follow the user's targets one to one; anything else is a dialog this module does not know
  if (tokens.length !== parts.panels.length) return;
  const { header, panels, toggle } = parts;

  header.style.display = "none";
  // The roll reads the toggle: "true" is per-target bonuses, which is what the tabs edit
  if (toggle) toggle.value = "true";

  const host = document.createElement("div");
  host.className = HOST_CLASS;
  const scheme = schemeForTextColour(getComputedStyle(form).color) ?? "light";
  for (const [name, value] of dialogVariables(scheme)) host.style.setProperty(name, value);
  header.before(host);
  const root: Root = createRoot(host);

  const hoverable = tokens as unknown as HoverableTokenLike[];
  let hovered: number | null = null;
  const hover = (index: number | null, event: Event): void => {
    if (hovered !== null && hovered !== index) hoverToken(hoverable[hovered], false, event);
    if (index !== null && hovered !== index) hoverToken(hoverable[index], true, event);
    hovered = index;
  };

  const labels = {
    targets: localize(`${MODULE_ID}.dialog.targets`),
    applyToAll: localize(`${MODULE_ID}.dialog.applyToAll`),
    removeTarget: localize(`${MODULE_ID}.dialog.removeTarget`),
  };
  const activeTab = (): number => clampTab(app.currentTab ?? 0, panels.length);

  const draw = (): void => {
    const views: TargetTabView[] = panels.map((panel, index) => {
      const bonuses = data.targetData?.targets?.[index]?.targetBonuses ?? {};
      const values = Object.fromEntries(Object.entries(bonuses).map(([key, bonus]) => [key, bonus?.value]));
      const total = targetTotal(readChoices(panel), values);
      const token = tokens[index];
      return {
        name: data.targetData?.targets?.[index]?.name ?? token?.name ?? "",
        image: token?.document.texture.src ?? null,
        total: formatTotal(total),
        sign: total > 0 ? "good" : total < 0 ? "bad" : "none",
      };
    });
    const active = activeTab();
    const panel = panels[active];
    root.render(
      <ThemeProvider theme={attackDetailsTheme}>
        <TargetTabs
          targets={views}
          active={active}
          title={(panel ? targetTitle(panel) : null) ?? views[active]?.name ?? ""}
          labels={labels}
          onSelect={(index) => {
            // The system shows this tab again when it redraws the dialog
            app.currentTab = index;
            showPanel(panels, index);
            draw();
          }}
          onApplyToAll={() => {
            applyToAll(panels.map(readChoices), activeTab()).forEach((choices, index) => {
              const panel = panels[index];
              if (panel) writeChoices(panel, choices);
            });
            draw();
          }}
          onRemove={() => {
            // The dialog is redrawn for the targets that are left
            const token = tokens[activeTab()];
            if (token?.id) releaseTarget(token.id);
          }}
          onHover={hover}
        />
      </ThemeProvider>
    );
  };

  form.addEventListener("change", draw);
  showPanel(panels, activeTab());
  draw();

  mounted.set(app, () => {
    form.removeEventListener("change", draw);
    hover(null, new Event("pointerleave"));
    root.unmount();
    host.remove();
  });
}

/**
 * Keep dnd4e's attack roll dialog in step with the user's targets, and draw the target tabs into it whenever it
 * renders; both are undone when it closes.
 */
export function registerTargetTabs(): void {
  registerTargetSync();
  Hooks.on(
    "renderRollDialog" as never,
    ((app: RollDialogLike) => {
      try {
        // First, so that the tabs read the fields as the user left them
        trackDialog(app);
        mountTargetTabs(app);
      } catch (error) {
        // A failure here must leave the system's own dialog usable
        console.error(`${MODULE_ID} | failed to draw the target tabs`, error);
      }
    }) as never
  );
  Hooks.on(
    "closeRollDialog" as never,
    ((app: RollDialogLike) => {
      forgetDialog(app);
      unmount(app);
    }) as never
  );
}
