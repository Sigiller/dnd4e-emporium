import { registerAttackCapture } from "./attack/capture.js";
import { registerDamageCapture } from "./damage/capture.js";
import { mountSessionStyles } from "./chat/mount.js";
import { registerAttackCardRendering } from "./chat/render.js";
import { MODULE_ID } from "./constants.js";
import { registerTargetTabs } from "./dialog/mount.js";
import { registerHpUndo } from "./hp/register.js";
import { registerSettings } from "./settings.js";
import { registerAreaTemplates } from "./templates/register.js";

// Runs after the dnd4e system's init hook, which sets CONFIG.DND4E.
Hooks.once("init", () => {
  if (game.system?.id !== "dnd4e") {
    console.warn(`${MODULE_ID} | Requires the dnd4e system, module disabled`);
    return;
  }
  registerSettings();
  mountSessionStyles();
  registerAttackCapture();
  registerDamageCapture();
  registerAttackCardRendering();
  registerTargetTabs();
  registerAreaTemplates();
  registerHpUndo();
});
