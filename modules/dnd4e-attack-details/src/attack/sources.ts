import { MODULE_ID } from "../constants.js";
import { localize } from "@sigiller/foundry-kit/i18n";
import type { Dnd4eActorLike, Dnd4eItemLike } from "../types/dnd4e.js";
import { evaluateArithmetic } from "./arithmetic.js";
import type { DefenceChange } from "./defence.js";
import { buildKeywords } from "./keywords.js";
import { globalModifierCandidates, type EffectCandidate, type WeaponBreakdown } from "./modifiers.js";
import type { KeywordTag } from "./types.js";

/**
 * Readers of the dnd4e actor and item data that both the attack and the damage capture need: effect bonuses,
 * global modifiers, the weapon's formulas and the power's keywords.
 */

/** Which of an actor's rolls a bonus applies to; dnd4e uses the word in effect keys and in system.modifiers. */
export type RollKind = "attack" | "damage";

/** Bookkeeping fields next to the per-type numbers in actor.system.modifiers.attack. */
const GLOBAL_MODIFIER_SKIP = new Set(["value", "bonus", "warn", "bonusValue", "label"]);

export function numberOf(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  return typeof value === "string" ? evaluateArithmetic(value) : null;
}

/** The keys ticked in one of dnd4e's `{ key: boolean }` maps (damage types, effect types). */
export function activeKeys(map: Record<string, unknown> | null | undefined): string[] {
  return Object.entries(map ?? {})
    .filter(([, active]) => Boolean(active))
    .map(([key]) => key);
}

/** Effect changes on an actor that add to its attack or damage rolls: `<scope>.<kind>.<keywords>.<bonus type>`. */
export function effectCandidates(actor: Dnd4eActorLike | null, scopes: readonly string[], kind: RollKind): EffectCandidate[] {
  if (!actor) return [];
  const candidates: EffectCandidate[] = [];
  let rollData: Record<string, unknown> | null = null;
  for (const effect of actor.appliedEffects) {
    for (const change of effect.system.changes ?? []) {
      if (!scopes.some((scope) => change.key.startsWith(`${scope}.${kind}.`))) continue;
      const keyParts = change.key.split(".");
      const type = keyParts.at(-1);
      if (keyParts.length < 4 || !type) continue;
      rollData ??= actor.getRollData();
      const value = numberOf(Roll.replaceFormulaData(String(change.value), rollData));
      if (value !== null) candidates.push({ name: effect.name, type, value });
    }
  }
  return candidates;
}

/** The actor's global attack or damage modifiers, named after the effects that set them where possible. */
export function globalCandidates(actor: Dnd4eActorLike | null, kind: RollKind): EffectCandidate[] {
  const attack = actor?.system.modifiers?.[kind];
  if (!actor || !attack) return [];
  const globalKey = new RegExp(`^system\\.modifiers\\.${kind}\\.(\\w+)$`);
  const totals: Record<string, number> = {};
  for (const [type, raw] of Object.entries(attack)) {
    if (GLOBAL_MODIFIER_SKIP.has(type)) continue;
    totals[type] = (numberOf(raw) ?? 0) + (type === "untyped" ? (numberOf(attack.bonusValue) ?? 0) : 0);
  }
  const named: EffectCandidate[] = [];
  for (const effect of actor.appliedEffects) {
    for (const change of effect.system.changes ?? []) {
      const type = globalKey.exec(change.key)?.[1];
      if (!type || GLOBAL_MODIFIER_SKIP.has(type)) continue;
      const value = numberOf(Roll.replaceFormulaData(String(change.value), actor.getRollData()));
      if (value !== null) named.push({ name: effect.name, type, value });
    }
  }
  return globalModifierCandidates(totals, named, localize(`${MODULE_ID}.modifier.${kind === "attack" ? "global" : "globalDamage"}`));
}

/** The numeric "add" changes of the temporary effects on an actor: statuses and effects with a duration. */
export function temporaryChanges(actor: Dnd4eActorLike | null): DefenceChange[] {
  if (!actor) return [];
  const changes: DefenceChange[] = [];
  let rollData: Record<string, unknown> | null = null;
  for (const effect of actor.appliedEffects) {
    if (!effect.isTemporary && effect.statuses.size === 0) continue;
    for (const change of effect.system.changes ?? []) {
      if ((change.type ?? "add") !== "add") continue;
      rollData ??= actor.getRollData();
      const value = numberOf(Roll.replaceFormulaData(String(change.value), rollData));
      if (value !== null) changes.push({ name: effect.name, key: change.key, value });
    }
  }
  return changes;
}

/** How one of a weapon's formulas (attack, damage) breaks down: the formula and the value of each of its variables. */
export function weaponBreakdown(formula: string | null | undefined, rollData: Record<string, unknown> | null): WeaponBreakdown | null {
  if (!formula || !rollData) return null;
  const values: Record<string, string | number> = {};
  for (const [, name] of formula.matchAll(/@([\w.]+)/g)) {
    if (name === undefined) continue;
    const value: unknown = foundry.utils.getProperty(rollData, name);
    if (typeof value === "string" || typeof value === "number") values[name] = value;
  }
  return { formula, values };
}

/** The keywords of a power, as its sheet lists them. */
export function itemKeywords(item: Dnd4eItemLike): KeywordTag[] {
  return buildKeywords({
    damageTypes: activeKeys(item.getDamageType?.() ?? item.system.damageType),
    effectTypes: activeKeys(item.system.effectType),
    powerSources: [item.system.powersource ?? "", item.system.secondPowersource ?? ""],
    customKeywords: (item.system.keywordsCustom ?? "").split(";"),
  });
}
