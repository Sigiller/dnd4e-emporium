import type { KeywordTag } from "./types.js";

/**
 * The keywords of an attack, as the dnd4e power sheet lists them under "Keywords": effect types, power sources,
 * custom keywords and damage types.
 */
export interface KeywordInput {
  /** Damage types the attack deals (item.getDamageType(): the power's own, or its weapon's). */
  damageTypes: readonly string[];
  /** Effect types ticked on the power (item.system.effectType). */
  effectTypes: readonly string[];
  /** The power's source and second source (item.system.powersource, secondPowersource). */
  powerSources: readonly string[];
  /** The power's custom keywords (item.system.keywordsCustom, split on ";"). */
  customKeywords: readonly string[];
}

/** Damage "types" that say nothing about the attack: plain weapon damage and the catch-all entries. */
const UNREMARKABLE_DAMAGE = new Set(["physical", "damage", "ongoing"]);

/** The keyword tags of an attack: effect types, power sources and custom keywords, then the damage types. */
export function buildKeywords(input: KeywordInput): KeywordTag[] {
  const damage = [...new Set(input.damageTypes.filter((key) => key && !UNREMARKABLE_DAMAGE.has(key)))];
  const tags: KeywordTag[] = [];
  // "poison" is both a damage type and an effect type in dnd4e; it is listed once, as the damage type.
  const seen = new Set<string>(damage);
  const add = (key: string): void => {
    if (!key || seen.has(key)) return;
    seen.add(key);
    tags.push({ kind: "keyword", key });
  };
  for (const key of input.effectTypes) add(key);
  for (const key of input.powerSources) add(key);
  for (const label of input.customKeywords) {
    const text = label.trim();
    if (text) tags.push({ kind: "custom", key: text, label: text });
  }
  for (const key of damage) tags.push({ kind: "damage", key });
  return tags;
}

/**
 * Text of a keyword tag. `labels` holds dnd4e's damage types, effect types and power sources together (already
 * localized by the system); a missing entry falls back to the raw key so the tag still shows something.
 */
export function keywordLabel(tag: KeywordTag, labels: Record<string, string | undefined>): string {
  return tag.kind === "custom" ? (tag.label ?? tag.key) : (labels[tag.key] ?? tag.key);
}
