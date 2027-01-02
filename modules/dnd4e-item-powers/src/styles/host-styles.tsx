import { mountGlobalStyles } from "@sigiller/foundry-kit/react/core-ui";
import { createGlobalStyle } from "styled-components";
import { CHAT_HOST_CLASS } from "../chat/mount.js";
import { IMAGE_HOST_CLASS } from "../inventory/mount.js";
import { SPENT_ENTRY_CLASS } from "../inventory/power-menu.js";
import { PANEL_HOST_CLASS } from "../item-sheet/mount.js";

/** Chat card of an item that is not a power or a consumable (dnd4e: "<type>-card" on every item card). */
const PASSIVE_ITEM_CARD = ".dnd4e.chat-card.item-card:not(.power-card):not(.consumable-card)";

/** Tray entry of an effect the item transfers to its owner (dnd4e: data-transferred = the effect's "transfer"). */
const TRANSFERRED_EFFECT = 'li.effect[data-transferred="true"]';

/**
 * Layout of the hosts this module places in system markup (their content is styled by the components), and one
 * correction of the system's item card.
 */
const GlobalHostStyles = createGlobalStyle`
  .item-image:has(> .${IMAGE_HOST_CLASS}) {
    position: relative;
    overflow: visible;
  }

  /* Every power of the item is spent: the image (badge included) goes black and white. */
  .item-image:has(> .${IMAGE_HOST_CLASS} [data-spent="true"]) {
    filter: grayscale(1);
  }

  /* A spent power in the power menu of an item image. */
  #context-menu .context-item.${SPENT_ENTRY_CLASS} {
    opacity: 0.5;
  }

  .${PANEL_HOST_CLASS} {
    flex: 0 0 auto;
  }

  .${CHAT_HOST_CLASS} {
    margin: 4px 0;
  }

  /*
   * dnd4e 0.9.3 lists every effect of an item in the card's Effects tray with an "apply" button. A transferred
   * effect already acts on the owner of the item; the button would put a second, permanent copy on the targeted
   * token (an untyped bonus then counts twice). Cards of powers and consumables keep every entry.
   */
  ${PASSIVE_ITEM_CARD} .effects-tray ${TRANSFERRED_EFFECT} {
    display: none;
  }

  /* Nothing left to apply: no empty tray. */
  ${PASSIVE_ITEM_CARD} .effects-tray:not(:has(li.effect:not([data-transferred="true"]))) {
    display: none;
  }
`;

export const HostStyles = {
  /** Mount the global rules once for the session. */
  mount(): void {
    mountGlobalStyles(<GlobalHostStyles />, "dip-global-styles");
  },
};
