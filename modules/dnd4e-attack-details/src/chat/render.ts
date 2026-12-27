import { readAttackFlag } from "../attack/flag.js";
import { ATTACK_FLAG, DAMAGE_FLAG, MODULE_ID } from "../constants.js";
import { readDamageFlag } from "../damage/flag.js";
import { buildDamageView } from "./damage-view.js";
import { cardLabels, currentViewer } from "./labels.js";
import { mountAttackCard, mountDamageCard } from "./mount.js";
import { buildCardView, isEmptyView } from "./view.js";

/** Draw this module's details into every attack and damage message as it renders (chat log, popout, notifications). */
export function registerAttackCardRendering(): void {
  Hooks.on("renderChatMessageHTML", (message, html) => {
    try {
      // A roll the user may not see (blind, whispered to others) keeps its details hidden too.
      if (!message.isContentVisible) return;
      const flags = message.flags[MODULE_ID];
      const attack = readAttackFlag(flags?.[ATTACK_FLAG]);
      if (attack) {
        const view = buildCardView(attack, currentViewer(), cardLabels());
        if (!isEmptyView(view)) mountAttackCard(html, view);
        return;
      }
      const damage = readDamageFlag(flags?.[DAMAGE_FLAG]);
      if (damage) {
        mountDamageCard(html, buildDamageView(damage, currentViewer(), cardLabels()));
      }
    } catch (error) {
      console.error(`${MODULE_ID} | failed to draw roll details`, error);
    }
  });
}
