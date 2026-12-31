/**
 * The templates dnd4e places for area powers (`Item4e#placeTemplate`, a Region since Foundry v14): a new template
 * targets the creatures standing in it and opens the power's attack dialog, and a template that marks no lasting
 * effect is deleted after the power's roll. All of it happens on the client of the user who placed the template.
 */
import { ATTACK_FLAG, DAMAGE_FLAG, MODULE_ID } from "../constants.js";
import { attackDialogOpen } from "../dialog/sync.js";
import { localize } from "@sigiller/foundry-kit/i18n";
import { attackAfterTemplate, getAreaTargeting, removeAreaTemplates } from "../settings.js";
import type { AttackingItemLike, PowerUserLike, TemplatePowerLike, TemplateRegionLike } from "../types/dnd4e.js";
import { afterTemplate, areaTargetRule, isOwnTargetMode, ownModeRule, pickAreaTargets, templateLasts, type AreaCandidate, type AreaPower } from "./area-targets.js";

/**
 * dnd4e 0.9.3 has a `createRegion` hook of its own (module/dnd4e.mjs) for powers with an Auto Target mode. It
 * runs on every client that owns the template, so a player's template replaces the GM's targets too; it targets
 * tokens the user cannot see; it fails on a token without an actor; and it keeps the old targets when nobody
 * stands in the area. This module does that targeting itself and takes the system's listener off. When the
 * listener is not found (another version of the system), such powers are left to the system.
 */
let replacesSystemTargeting = false;

interface HookEntry {
  id: number;
  fn: (...args: never[]) => unknown;
}

function takeOffSystemTargeting(): boolean {
  const events = (Hooks as unknown as { events?: Record<string, HookEntry[] | undefined> }).events;
  const entries = (events?.createRegion ?? []).filter((entry) => {
    const source = Function.prototype.toString.call(entry.fn);
    return source.includes("autoTarget") && source.includes("setTargets");
  });
  for (const entry of entries) Hooks.off("createRegion" as never, entry.id as never);
  return entries.length > 0;
}

/**
 * The powers the system is using with fast-forward right now, by uuid. For such a power the system rolls the
 * attack itself as soon as the template is placed (`Actor4e#usePower`), so the module must not open the dialog too.
 */
const fastForwarded = new Set<string>();
/** Whether `usePower` was found and wrapped; without that the module cannot tell and opens no dialog. */
let knowsFastForward = false;

function watchFastForward(): boolean {
  const prototype = (CONFIG.Actor.documentClass as unknown as { prototype?: PowerUserLike }).prototype;
  const usePower = prototype?.usePower;
  if (!prototype || typeof usePower !== "function") return false;
  prototype.usePower = async function (item, options) {
    const uuid = options?.fastForward === true ? item?.uuid : undefined;
    if (uuid === undefined) return usePower.call(this, item, options);
    fastForwarded.add(uuid);
    try {
      return await usePower.call(this, item, options);
    } finally {
      fastForwarded.delete(uuid);
    }
  };
  return true;
}

/** The item a template was placed for, when it still exists. */
function liveItem(region: TemplateRegionLike): AttackingItemLike | null {
  const origin = region.flags.dnd4e?.origin;
  if (typeof origin !== "string") return null;
  try {
    return fromUuidSync(origin) as AttackingItemLike | null;
  } catch {
    // An item in a compendium that is not loaded
    return null;
  }
}

/** The power a template was placed for: the item when it still exists, otherwise the data kept on the template. */
function powerOf(region: TemplateRegionLike): TemplatePowerLike | null {
  const { origin, item } = region.flags.dnd4e ?? {};
  if (typeof origin !== "string") return null;
  return liveItem(region) ?? item ?? null;
}

/**
 * The item whose attack a template opens. A consumable with its last charge is deleted by the system before its
 * template is placed (`Item4e#_rollConsumable`); the attack is then made from the data kept on the template, on
 * the same actor, as the attack button of the system's chat card does from the data kept on its message.
 */
function attackItem(region: TemplateRegionLike): AttackingItemLike | null {
  const live = liveItem(region);
  if (live) return live;
  const { item: data, actorUuid } = region.flags.dnd4e ?? {};
  if (!data || typeof actorUuid !== "string") return null;
  try {
    const actor: unknown = fromUuidSync(actorUuid);
    if (!actor) return null;
    const ItemClass = CONFIG.Item.documentClass as unknown as new (data: unknown, context: { parent: unknown }) => AttackingItemLike;
    return new ItemClass(data, { parent: actor });
  } catch {
    return null;
  }
}

/** With the targets set, open the power's attack dialog, so the template is the only click before the modifiers. */
function offerAttack(region: TemplateRegionLike, targets: number): void {
  const item = attackItem(region);
  const origin = region.flags.dnd4e?.origin;
  const next = afterTemplate({
    enabled: knowsFastForward && attackAfterTemplate(),
    hasAttack: item?.hasAttack === true && typeof item.rollAttack === "function",
    targets,
    systemRolls: typeof origin === "string" && fastForwarded.has(origin),
    dialogOpen: attackDialogOpen(),
  });
  if (next === "noTargets") ui.notifications?.info(localize(`${MODULE_ID}.templates.noTargets`));
  if (next !== "attack") return;
  // After the system's placement has finished with the template
  setTimeout(() => {
    item?.rollAttack?.().catch((error: unknown) => {
      console.error(`${MODULE_ID} | could not open the attack after the template`, error);
    });
  }, 0);
}

function onCreateRegion(region: TemplateRegionLike, userId: string): void {
  const user = game.user;
  if (user?.id !== userId) return;
  const system = powerOf(region)?.system;
  const actorUuid = region.flags.dnd4e?.actorUuid;
  const scene = region.parent;
  if (!system || typeof actorUuid !== "string" || !scene) return;
  // A mode set on the power itself goes before the module's setting
  const ownMode = system.autoTarget?.mode;
  let rule;
  if (isOwnTargetMode(ownMode)) {
    if (!replacesSystemTargeting) return;
    rule = ownModeRule(ownMode, system.autoTarget?.includeSelf !== false);
  } else {
    // An aura is not an attack; placing it leaves the user's targets alone
    if (system.effectType?.aura === true) return;
    rule = areaTargetRule(getAreaTargeting(), system);
  }
  if (!rule) return;

  const tokens = [...scene.tokens];
  const source = tokens.find((token) => token.actor?.uuid === actorUuid);
  if (!source) return;
  const candidates: AreaCandidate[] = [];
  for (const token of tokens) {
    // A token without an actor is scenery, and the system's attack roll fails on such a target
    if (token.id === null || !token.actor || !token.testInsideRegion(region)) continue;
    candidates.push({
      id: token.id,
      disposition: token.disposition,
      self: token.actor.uuid === actorUuid,
      dead: token.actor.statuses?.has("dead") ?? false,
      unseen: !user.isGM && (token.hidden || token.object?.visible === false),
    });
  }
  // With nobody in the area the targets are cleared, so the roll is not made against the targets of an earlier attack
  const targets = pickAreaTargets(candidates, rule, source.disposition);
  canvas?.tokens?.setTargets(targets);
  offerAttack(region, targets.length);
}

const OWNER = 3;

/** The templates this user placed for the power, on the viewed scene, that mark nothing lasting. */
function spentTemplates(itemUuid: string, userId: string): TemplateRegionLike[] {
  const scene = canvas?.scene as unknown as TemplateRegionLike["parent"] | undefined;
  if (!scene) return [];
  return [...scene.regions].filter((region) => {
    if (region.flags.dnd4e?.origin !== itemUuid || region.ownership?.[userId] !== OWNER) return false;
    const system: AreaPower = powerOf(region)?.system ?? {};
    return !templateLasts(system, region.behaviors?.size ?? 0);
  });
}

function onCreateChatMessage(message: ChatMessage.Implementation, userId: string): void {
  const user = game.user;
  if (user?.id !== userId || !removeAreaTemplates()) return;
  // Set by this module's capture on the attack and damage rolls of a power
  const flags = message.flags[MODULE_ID];
  const itemUuid = flags?.[ATTACK_FLAG]?.itemUuid ?? flags?.[DAMAGE_FLAG]?.itemUuid;
  if (!itemUuid) return;
  const ids = spentTemplates(itemUuid, user.id).flatMap((region) => (region.id === null ? [] : [region.id]));
  if (!ids.length) return;
  canvas?.scene?.deleteEmbeddedDocuments("Region", ids).catch((error: unknown) => {
    console.warn(`${MODULE_ID} | could not remove the power's template`, error);
  });
}

/** Register the hooks that make area templates target creatures and go away after the roll. */
export function registerAreaTemplates(): void {
  const guarded =
    <Args extends unknown[]>(name: string, handler: (...args: Args) => void) =>
    (...args: Args): void => {
      try {
        handler(...args);
      } catch (error) {
        // A failure here must never stop the template or the roll
        console.error(`${MODULE_ID} | ${name} failed`, error);
      }
    };

  // The system registered its listener when its module was loaded, before any init hook
  replacesSystemTargeting = takeOffSystemTargeting();
  if (!replacesSystemTargeting) console.warn(`${MODULE_ID} | dnd4e's own template targeting was not found; powers with an Auto Target mode are left to the system`);
  knowsFastForward = watchFastForward();
  if (!knowsFastForward) console.warn(`${MODULE_ID} | dnd4e's usePower was not found; the attack dialog is not opened after a template`);
  Hooks.on(
    "createRegion" as never,
    guarded("createRegion", (region: TemplateRegionLike, _options: unknown, userId: string) => {
      onCreateRegion(region, userId);
    }) as never
  );
  Hooks.on(
    "createChatMessage",
    guarded("createChatMessage", (message: ChatMessage.Implementation, _options: unknown, userId: string) => {
      onCreateChatMessage(message, userId);
    })
  );
}
