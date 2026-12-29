import { keywordLabel } from "../attack/keywords.js";
import { computeOutcome, differsFromSystem, formatSigned, type Outcome } from "../attack/outcome.js";
import type { AttackFlag, AttackRollFlag, FormulaRef, KeywordTag, ModifierTag } from "../attack/types.js";
import { detailVisibility, modifiersVisibility, type DetailVisibility } from "../attack/visibility.js";
import { MODULE_ID } from "../constants.js";

/**
 * Turns the stored AttackFlag into what one user's card shows: resolved labels, and only the details that user
 * may see. Kept free of Foundry globals so it can be unit-tested; chat/labels.ts supplies the real tables.
 */

export interface Viewer {
  isGM: boolean;
  /** Who sees the value of the defence attacked. */
  defenceVisibility: DetailVisibility;
  /** Who sees by how much the roll hit or missed. */
  marginVisibility: DetailVisibility;
  showNpcModifiers: boolean;
  showKeywords: boolean;
  showModifiers: boolean;
}

export interface CardLabels {
  /** Damage type, effect type and power source keys → names. */
  keywords: Record<string, string | undefined>;
  /** Ability key → name ("str" → "Strength"). */
  abilities: Record<string, string | undefined>;
  /** Defence key → short name ("ac" → "AC"). */
  defences: Record<string, string | undefined>;
  /** Common attack bonus key → name ("comAdv" → "Combat Advantage"). */
  commonBonuses: Record<string, string | undefined>;
  /** What the system called each of its hit states ("critical" → "Critical Hit!"). */
  systemStates: Record<string, string | undefined>;
  localize: (key: string) => string;
  format: (key: string, data: Record<string, string | number>) => string;
}

export interface DefenceView {
  /** Short defence name, e.g. "AC". */
  label: string;
  /** The value the roll was compared with; null when the user may not see it. */
  value: number | null;
  /** The unadjusted value, shown struck through; null when it equals `value` or is hidden. */
  base: number | null;
  tooltip: string | null;
  gmOnly: boolean;
}

export interface ResultView {
  outcome: Outcome;
  /** "Hit", "Critical Hit", ... */
  label: string;
  /** "+5" / "−2"; null when hidden or when there is no margin (immunity). */
  margin: string | null;
  /** "natural 20" / "natural 1" when the die alone decided the result. */
  note: string | null;
  tooltip: string | null;
  marginGmOnly: boolean;
}

export interface ModifierView {
  text: string;
  tooltip: string | null;
  /** The number to highlight in the roll formula while the modifier is hovered. */
  ref: FormulaRef | null;
}

export interface RollView {
  defence: DefenceView | null;
  result: ResultView | null;
  modifiers: ModifierView[];
  modifiersGmOnly: boolean;
}

export interface KeywordView {
  text: string;
  /** Key of the damage type the tag stands for (it picks the tag's colour); null for any other keyword. */
  damage: string | null;
}

export interface CardView {
  keywords: KeywordView[];
  rolls: RollView[];
}

const own = (key: string): string => `${MODULE_ID}.${key}`;

const EFFECT_TYPES = new Set(["feat", "item", "power", "race", "untyped"]);
const OWN_MODIFIER_SLUGS = new Set([
  "base",
  "halfLevel",
  "proficiency",
  "enhancement",
  "weapon",
  "ammo",
  "situational",
  "other",
  "damageDice",
  "maxDice",
  "critBonus",
  "versatile",
  "highCrit",
  "damageBonus",
  "extraDamage",
  "secondaryDamage",
]);

export function modifierLabel(tag: ModifierTag, labels: CardLabels): string {
  if (tag.label) return tag.label;
  const [kind, key] = tag.slug.split(":");
  if (kind === "ability") return (key ? labels.abilities[key] : undefined) ?? labels.localize(own("modifier.ability"));
  if (kind === "common" && key) return labels.commonBonuses[key] ?? key;
  if (kind === "effect") return labels.localize(own(`modifier.effect.${key && EFFECT_TYPES.has(key) ? key : "untyped"}`));
  if (kind === "var" && key) return `@${key}`;
  if (OWN_MODIFIER_SLUGS.has(tag.slug)) return labels.localize(own(`modifier.${tag.slug}`));
  return tag.slug;
}

const TRAILING_VALUE = /\s*([+\-\u2212\u2013])\s*(\d+)$/;

/** An effect name that already ends with the modifier's value ("Attack Up +2") is shown without that ending. */
function withoutValueSuffix(label: string, value: number): string {
  const match = TRAILING_VALUE.exec(label);
  if (!match?.[1] || !match[2]) return label;
  const named = (match[1] === "+" ? 1 : -1) * Number(match[2]);
  const bare = label.slice(0, match.index);
  return named === value && bare ? bare : label;
}

/** Whether a modifier amounts to anything: a bonus of zero, or one without an amount, is not drawn. */
function hasAmount(tag: ModifierTag): boolean {
  return tag.text === undefined ? tag.value !== 0 : tag.text.trim() !== "";
}

/** The modifiers of a roll as the card lists them. */
export function modifierViews(tags: readonly ModifierTag[], labels: CardLabels): ModifierView[] {
  return tags.filter(hasAmount).map((tag) => modifierView(tag, labels));
}

function modifierView(tag: ModifierTag, labels: CardLabels): ModifierView {
  const sources = tag.sources?.length ? labels.format(own("modifier.sources"), { sources: tag.sources.join(", ") }) : null;
  const ref = tag.ref ?? null;
  // An amount that is not a plain number (damage dice) is shown as written.
  if (tag.text !== undefined) return { text: `${modifierLabel(tag, labels)} ${tag.text}`, tooltip: sources, ref };
  const label = withoutValueSuffix(modifierLabel(tag, labels), tag.value);
  return { text: `${label} ${formatSigned(tag.value)}`, tooltip: sources, ref };
}

export function keywordViews(tags: readonly KeywordTag[], labels: CardLabels): KeywordView[] {
  return tags.map((tag) => ({ text: keywordLabel(tag, labels.keywords), damage: tag.kind === "damage" ? tag.key : null }));
}

function defenceView(roll: AttackRollFlag, viewer: Viewer, labels: CardLabels): DefenceView | null {
  if (!roll.defence || !roll.target) return null;
  const label = labels.defences[roll.defence.key] ?? roll.defence.key.toUpperCase();
  const visibility = detailVisibility({ isGM: viewer.isGM, setting: viewer.defenceVisibility, targetPlayerOwned: roll.target.playerOwned });
  if (!visibility.visible || roll.immune) return { label, value: null, base: null, tooltip: null, gmOnly: false };
  const { base, value, adjustments = [] } = roll.defence;
  // Nothing is struck through when the adjustments cancel out, but the tooltip still names them.
  const thisAttack = value - base - adjustments.reduce((total, adjustment) => total + adjustment.value, 0);
  const steps = [
    ...adjustments.map((adjustment) => `${withoutValueSuffix(adjustment.label, adjustment.value)} ${formatSigned(adjustment.value)}`),
    ...(thisAttack === 0 ? [] : [labels.format(own("defence.thisAttack"), { value: formatSigned(thisAttack) })]),
  ];
  return {
    label,
    value,
    base: base === value ? null : base,
    tooltip: steps.length > 0 ? [labels.format(own("defence.base"), { base }), ...steps].join(", ") : null,
    gmOnly: visibility.gmOnly,
  };
}

function resultView(roll: AttackRollFlag, viewer: Viewer, labels: CardLabels): ResultView | null {
  const result = computeOutcome(roll);
  if (!result) return null;
  const visibility = roll.target
    ? detailVisibility({ isGM: viewer.isGM, setting: viewer.marginVisibility, targetPlayerOwned: roll.target.playerOwned })
    : { visible: false, gmOnly: false };
  const showMargin = visibility.visible && result.margin !== null;
  const systemText = labels.systemStates[roll.systemHitState];
  return {
    outcome: result.outcome,
    label: labels.localize(own(`outcome.${result.outcome}`)),
    margin: showMargin && result.margin !== null ? formatSigned(result.margin) : null,
    note: result.auto ? labels.localize(own(`outcome.${result.auto}`)) : null,
    tooltip:
      differsFromSystem(result.outcome, roll.systemHitState) && systemText
        ? labels.format(own("outcome.systemDiffers"), { text: systemText })
        : null,
    marginGmOnly: showMargin && visibility.gmOnly,
  };
}

export function buildCardView(flag: AttackFlag, viewer: Viewer, labels: CardLabels): CardView {
  const modifiers = modifiersVisibility({
    isGM: viewer.isGM,
    showNpcModifiers: viewer.showNpcModifiers,
    attackerPlayerOwned: flag.attackerPlayerOwned,
  });
  const showModifiers = viewer.showModifiers && modifiers.visible;
  return {
    keywords: viewer.showKeywords ? keywordViews(flag.keywords, labels) : [],
    rolls: flag.rolls.map((roll) => ({
      defence: defenceView(roll, viewer, labels),
      result: resultView(roll, viewer, labels),
      modifiers: showModifiers ? modifierViews(roll.modifiers, labels) : [],
      modifiersGmOnly: showModifiers && modifiers.gmOnly,
    })),
  };
}

/** Whether a card view has anything to draw. */
export function isEmptyView(view: CardView): boolean {
  return view.keywords.length === 0 && view.rolls.every((roll) => !roll.defence && !roll.result && roll.modifiers.length === 0);
}
