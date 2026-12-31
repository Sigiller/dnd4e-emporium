/**
 * The undo of a hit point change from its chat message. The 4e Compendium module writes the message in its
 * `preUpdateActor` listener, on the client that makes the change; this module notes the change in a listener of
 * its own and puts it on that message as a flag while the message is created. A GM then sees a button on the
 * message that takes the change back.
 */
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "styled-components";
import { HP_FLAG, MODULE_ID } from "../constants.js";
import { localize } from "@sigiller/foundry-kit/i18n";
import { attackDetailsTheme } from "../styles/theme.js";
import type { HpActorLike } from "../types/dnd4e.js";
import { buildHpFlag, hpChangeOf, readHpFlag, takePending, undoneValues, type HpChangeFlag, type PendingChange } from "./hp-change.js";
import { HpUndo } from "./HpUndo.js";
import { REVERTED_CLASS } from "./HpUndo.styles.js";

const HOST_CLASS = "dad-hp-undo";
/** Option this module passes with the update that undoes a change. */
const UNDO_OPTION = "hpUndo";

/** The hit point changes this client has asked for and that no message has reported yet. */
const pending: PendingChange[] = [];

interface HpUpdate {
  system?: { attributes?: { hp?: { value?: unknown } | null; temphp?: { value?: unknown } | null } | null } | null;
}

function onPreUpdateActor(actor: HpActorLike, update: HpUpdate, options: Record<string, unknown>, userId: string): void {
  if (game.user?.id !== userId) return;
  const before = { hp: actor.system.attributes.hp.value ?? 0, temp: actor.system.attributes.temphp.value ?? 0 };
  const attributes = update.system?.attributes;
  const change = hpChangeOf(before, { hp: attributes?.hp?.value, temp: attributes?.temphp?.value });
  if (change.hp === 0 && change.temp === 0) return;
  const own = options[MODULE_ID] as Record<string, unknown> | undefined;
  pending.push({ ...change, actorUuid: actor.uuid, name: actor.name, at: Date.now(), undo: own?.[UNDO_OPTION] === true });
}

/** Returns false for the message of an undo this module made: the undone message is marked instead. */
function onPreCreateChatMessage(message: ChatMessage.Implementation, userId: string): boolean {
  if (game.user?.id !== userId) return true;
  const entry = takePending(pending, message.content, Date.now());
  if (!entry) return true;
  if (entry.undo) return false;
  message.updateSource({ flags: { [MODULE_ID]: { [HP_FLAG]: buildHpFlag(entry) } } });
  return true;
}

async function undo(message: ChatMessage.Implementation, flag: HpChangeFlag): Promise<void> {
  const actor = (await fromUuid(flag.actorUuid)) as HpActorLike | null;
  if (!actor) {
    ui.notifications?.warn(localize(`${MODULE_ID}.hp.noActor`));
    return;
  }
  const { hp, temphp } = actor.system.attributes;
  const current = hp.value ?? 0;
  const next = undoneValues({ hp: current, max: hp.max ?? current, temp: temphp.value ?? 0 }, flag);
  const data: Record<string, number> = {};
  if (flag.hp !== 0) data["system.attributes.hp.value"] = next.hp;
  if (flag.temp !== 0) data["system.attributes.temphp.value"] = next.temp;
  await actor.update(data, { [MODULE_ID]: { [UNDO_OPTION]: true } });
  await message.update({ [`flags.${MODULE_ID}.${HP_FLAG}.reverted`]: true } as never);
}

function onRenderChatMessage(message: ChatMessage.Implementation, html: HTMLElement): void {
  if (!message.isContentVisible) return;
  const flag = readHpFlag(message.flags[MODULE_ID]?.[HP_FLAG]);
  const content = html.querySelector<HTMLElement>(".message-content");
  if (!flag || !content || content.querySelector(`.${HOST_CLASS}`)) return;
  const reverted = flag.reverted === true;
  const isGM = game.user?.isGM ?? false;
  if (!reverted && !isGM) return;
  content.classList.toggle(REVERTED_CLASS, reverted);
  const host = document.createElement("span");
  host.className = HOST_CLASS;
  content.prepend(host);
  const labels = { undo: localize(`${MODULE_ID}.hp.undo`), reverted: localize(`${MODULE_ID}.hp.reverted`) };
  const onUndo = isGM
    ? (): Promise<void> =>
        undo(message, flag).catch((error: unknown) => {
          console.error(`${MODULE_ID} | could not undo the hit point change`, error);
        })
    : undefined;
  const root = createRoot(host);
  flushSync(() => {
    root.render(
      <ThemeProvider theme={attackDetailsTheme}>
        <HpUndo reverted={reverted} labels={labels} onUndo={onUndo} />
      </ThemeProvider>
    );
  });
}

/** Register the hooks that note hit point changes on their messages and draw the GM's undo button. */
export function registerHpUndo(): void {
  Hooks.on(
    "preUpdateActor" as never,
    ((actor: HpActorLike, update: HpUpdate, options: Record<string, unknown>, userId: string): void => {
      try {
        onPreUpdateActor(actor, update, options, userId);
      } catch (error) {
        // A failure here must never stop the update
        console.error(`${MODULE_ID} | preUpdateActor failed`, error);
      }
    }) as never
  );
  Hooks.on(
    "preCreateChatMessage" as never,
    ((message: ChatMessage.Implementation, _data: unknown, _options: unknown, userId: string): boolean => {
      try {
        return onPreCreateChatMessage(message, userId);
      } catch (error) {
        console.error(`${MODULE_ID} | preCreateChatMessage failed`, error);
        return true;
      }
    }) as never
  );
  Hooks.on("renderChatMessageHTML", (message, html) => {
    try {
      onRenderChatMessage(message, html);
    } catch (error) {
      console.error(`${MODULE_ID} | failed to draw the hit point undo`, error);
    }
  });
}
