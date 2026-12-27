import { evaluateArithmetic, splitSum } from "./arithmetic.js";
import type { FormulaRef, ModifierTag } from "./types.js";

/** An effect change that may have fed a typed attack bonus. */
export interface EffectCandidate {
  name: string;
  /** Bonus type: "feat", "item", "power", "race" or "untyped". */
  type: string;
  value: number;
  /** Whether the bonus applies to every attack, as the actor's global attack modifiers do. */
  always?: boolean;
}

/** A common attack bonus as dnd4e passes it to its hooks (combat advantage, cover, charge, ...). */
export interface CommonBonus {
  shouldApply: boolean;
  value: number;
}

/** How the weapon's own attack formula (behind @wepAttack) breaks down. */
export interface WeaponBreakdown {
  /** The weapon's attack formula, e.g. "@profBonus + @enhance". */
  formula: string;
  /** Value of each @variable in that formula. */
  values: Record<string, string | number>;
}

export interface ModifierInput {
  /** roll.options.expressionArr: the roll's parts as written, with @variables. */
  expressionArr: readonly (string | number)[];
  /** roll.options.parts: the same parts with the power's own variables already replaced by numbers. */
  parts: readonly (string | number)[];
  /** roll.options.formulaInnerData: value of each replaced variable. */
  formulaInnerData: Record<string, string | number>;
  /** Ability the power attacks with (item.system.attack.ability), behind @powerMod. */
  abilityKey: string | null;
  weapon: WeaponBreakdown | null;
  /** Null when the system collapsed the common bonuses into one number and their names are lost. */
  commonBonuses: Record<string, CommonBonus> | null;
  ammoBonus: number;
  effectCandidates: readonly EffectCandidate[];
  /** Kept d20 result, or null when the roll has no d20. */
  natural: number | null;
  total: number;
}

export const ABILITY_VARIABLE = /^(str|con|dex|int|wis|cha)Mod$/;
export const EFFECT_VARIABLE = /^(feat|item|power|race|untyped)EffectBonus$/;
export const SINGLE_VARIABLE = /^@([\w.]+)$/;
const VARIABLE = /@([\w.]+)/g;
/** dnd4e's own variable pattern (utils.variableRegex); it decides which variables get a span in the formula. */
export const SYSTEM_VARIABLE = /@([a-z.0-9_-]+)/gi;
const DICE = /\d*d\d+/i;

const WEAPON_VARIABLE_SLUGS: Record<string, string> = {
  profBonus: "proficiency",
  profImpBonus: "proficiency",
  enhance: "enhancement",
  enhanceImp: "enhancement",
};

function variableSlug(name: string, abilityKey: string | null): string {
  if (name === "powerMod") return abilityKey ? `ability:${abilityKey}` : "ability";
  const ability = ABILITY_VARIABLE.exec(name);
  if (ability?.[1]) return `ability:${ability[1]}`;
  if (name === "lvhalf") return "halfLevel";
  if (name === "wepAttack") return "weapon";
  return `var:${name}`;
}

/** Replace every @variable of an expression with its value; null if one has no value. */
export function substitute(expression: string, values: Record<string, string | number>): string | null {
  let missing = false;
  const result = expression.replace(VARIABLE, (_match, name: string) => {
    const value = values[name];
    if (value === undefined) {
      missing = true;
      return "";
    }
    return `(${value})`;
  });
  return missing ? null : result;
}

interface SumPart {
  slug: string;
  value: number;
  /** Name of the variable the term consists of; null for a number, a product or a function call. */
  variable: string | null;
  /** Position of the term in the sum. */
  index: number;
}

/**
 * Break a sum of @variables and numbers into its terms. Terms that are not a lone variable (numbers, products,
 * function calls) get `literalSlug`. Null if any term cannot be evaluated.
 */
function decomposeSum(
  expression: string,
  values: Record<string, string | number>,
  slugOf: (name: string) => string,
  literalSlug: string
): SumPart[] | null {
  const parts: SumPart[] = [];
  for (const [index, term] of splitSum(expression).entries()) {
    const variable = SINGLE_VARIABLE.exec(term.text)?.[1] ?? null;
    const text = substitute(term.text, values);
    const value = text === null ? null : evaluateArithmetic(text);
    if (value === null) return null;
    parts.push({ slug: variable === null ? literalSlug : slugOf(variable), value: term.sign * value, variable, index });
  }
  return parts;
}

/** The power's own attack formula: one tag per variable, with @wepAttack opened up when the weapon allows. */
function baseTags(expression: string, partText: string, part: number, input: ModifierInput): ModifierTag[] {
  const terms = decomposeSum(expression, input.formulaInnerData, (name) => variableSlug(name, input.abilityKey), "base");
  if (!terms) {
    const value = evaluateArithmetic(partText);
    return value === null ? [] : [{ slug: "base", value, ref: { part } }];
  }
  // The system wraps each variable in a span of its own, unless the part is nothing but one variable.
  const variables: string[] = expression.match(SYSTEM_VARIABLE) ?? [];
  const wrapsVariables = !(variables.length === 1 && variables[0] === expression);
  return terms.flatMap((term): ModifierTag[] => {
    const inner = term.variable !== null && wrapsVariables ? variables.indexOf(`@${term.variable}`) : -1;
    const ref: FormulaRef = inner >= 0 ? { part, inner } : { part };
    if (term.slug === "weapon") return weaponTags(term.value, ref, input.weapon);
    return [{ slug: term.slug, value: term.value, ref }];
  });
}

export function weaponTags(value: number, ref: FormulaRef, weapon: WeaponBreakdown | null): ModifierTag[] {
  const whole: ModifierTag[] = [{ slug: "weapon", value, ref }];
  if (!weapon) return whole;
  const terms = decomposeSum(weapon.formula, weapon.values, (name) => WEAPON_VARIABLE_SLUGS[name] ?? `var:${name}`, "weapon");
  if (!terms) return whole;
  const sum = terms.reduce((total, term) => total + term.value, 0);
  // The breakdown is only trusted when it adds up to what the roll actually used.
  const sign = sum === value ? 1 : -sum === value ? -1 : 0;
  if (sign === 0) return whole;
  return terms.map((term) => ({ slug: term.slug, value: sign * term.value, ref: { ...ref, term: term.index, terms: terms.length } }));
}

/**
 * Name the source of a typed effect bonus. Typed bonuses do not stack (the highest applies), so the bonus is
 * pinned on an effect only when exactly one candidate has that value. Untyped bonuses add up, so they are split
 * per effect only when all candidates together make the applied total. Otherwise the tag stays generic and
 * lists the candidates as possible sources.
 */
export function attributeEffectBonus(type: string, applied: number, candidates: readonly EffectCandidate[]): ModifierTag[] {
  const slug = `effect:${type}`;
  const ofType = candidates.filter((candidate) => candidate.type === type && candidate.value !== 0);
  const generic = (names: string[]): ModifierTag[] => {
    const sources = [...new Set(names)];
    return [sources.length ? { slug, value: applied, sources } : { slug, value: applied }];
  };

  if (type === "untyped") {
    const sum = ofType.reduce((total, candidate) => total + candidate.value, 0);
    if (ofType.length === 0 || sum !== applied) return generic(ofType.map((candidate) => candidate.name));
    const byName = new Map<string, number>();
    for (const candidate of ofType) byName.set(candidate.name, (byName.get(candidate.name) ?? 0) + candidate.value);
    return [...byName].filter(([, value]) => value !== 0).map(([label, value]) => ({ slug, value, label }));
  }

  const names = [...new Set(ofType.filter((candidate) => candidate.value === applied).map((candidate) => candidate.name))];
  const only = names[0];
  if (names.length === 1 && only !== undefined) return [{ slug, value: applied, label: only }];
  return generic(names);
}

/**
 * Candidates for the actor's global attack modifiers (actor.system.modifiers.attack), which dnd4e feeds into
 * the same typed bonuses as effects. `named` are the effects that change those modifiers directly. An untyped
 * total is split into the named effects plus whatever they leave unexplained, even when they cancel out; a
 * typed total goes to the effects that equal it, or to one generic candidate.
 */
export function globalModifierCandidates(
  totals: Record<string, number>,
  named: readonly EffectCandidate[],
  genericName: string
): EffectCandidate[] {
  const candidates: EffectCandidate[] = [];
  const add = (candidate: EffectCandidate): void => {
    candidates.push({ ...candidate, always: true });
  };
  for (const [type, total] of Object.entries(totals)) {
    const ofType = named.filter((candidate) => candidate.type === type && candidate.value !== 0);
    if (type === "untyped") {
      const rest = total - ofType.reduce((sum, candidate) => sum + candidate.value, 0);
      ofType.forEach(add);
      if (rest !== 0) add({ name: genericName, type, value: rest });
      continue;
    }
    if (total === 0) continue;
    const matching = ofType.filter((candidate) => candidate.value === total);
    if (matching.length) matching.forEach(add);
    else add({ name: genericName, type, value: total });
  }
  return candidates;
}

/**
 * Untyped modifiers that apply to every attack but cancel out (Attack Up +2 against Attack Down −2). The system
 * then adds no bonus to the roll at all; they are still listed, so the card shows why the roll has none.
 */
function cancelledModifiers(candidates: readonly EffectCandidate[]): ModifierTag[] {
  const always = candidates.filter((candidate) => candidate.always && candidate.type === "untyped" && candidate.value !== 0);
  if (always.length === 0 || always.reduce((sum, candidate) => sum + candidate.value, 0) !== 0) return [];
  const byName = new Map<string, number>();
  for (const candidate of always) byName.set(candidate.name, (byName.get(candidate.name) ?? 0) + candidate.value);
  return [...byName].filter(([, value]) => value !== 0).map(([label, value]) => ({ slug: "effect:untyped", value, label }));
}

function mergeSameSlug(tags: ModifierTag[]): ModifierTag[] {
  const merged: ModifierTag[] = [];
  for (const tag of tags) {
    const existing = tag.label === undefined ? merged.find((other) => other.slug === tag.slug && other.label === undefined) : undefined;
    if (existing && (tag.slug === "base" || tag.slug === "weapon" || tag.slug === "situational")) existing.value += tag.value;
    else merged.push({ ...tag });
  }
  return merged;
}

/**
 * The modifiers that made up an attack roll, in the order the card shows them: the power's own formula, effect
 * bonuses, common attack bonuses, ammunition, then whatever is left of the total (the bonus typed into the roll
 * dialog, or parts this module could not read).
 */
export function buildModifiers(input: ModifierInput): ModifierTag[] {
  const tags: ModifierTag[] = [];
  const effectTags: ModifierTag[] = [];
  /** Formula part of each variable that is handled after the loop: common bonuses, @ammo and @bonus. */
  const variableParts = new Map<string, number>();
  let baseSeen = false;
  let untypedSeen = false;
  // The system leaves empty parts out of the formula, so a part's group is counted over the parts before it.
  let part = -1;

  input.expressionArr.forEach((rawExpression, index) => {
    const rawPart = input.parts[index] ?? rawExpression;
    if (rawPart) part++;
    const expression = String(rawExpression).trim();
    if (!expression) return;
    const partText = String(rawPart);
    const name = SINGLE_VARIABLE.exec(expression)?.[1];

    if (name === undefined && DICE.test(partText)) {
      // The d20 itself comes first. Dice anywhere else are left to the remainder.
      if (index > 0) baseSeen = true;
      return;
    }
    if (name === "bonus" || name === "ammo" || (name !== undefined && input.commonBonuses && name in input.commonBonuses)) {
      variableParts.set(name, part);
      return;
    }

    const effect = name === undefined ? null : EFFECT_VARIABLE.exec(name);
    if (effect?.[1]) {
      if (effect[1] === "untyped") untypedSeen = true;
      const value = evaluateArithmetic(String(input.formulaInnerData[name ?? ""] ?? partText));
      if (value !== null) {
        effectTags.push(...attributeEffectBonus(effect[1], value, input.effectCandidates).map((tag) => ({ ...tag, ref: { part } })));
      }
      return;
    }

    if (!baseSeen) {
      baseSeen = true;
      tags.push(...baseTags(expression, partText, part, input));
      return;
    }
    // A later plain number is the system's collapsed total of common bonuses; a later variable is unknown.
    const value = evaluateArithmetic(partText);
    if (value === null) return;
    tags.push({ slug: name === undefined ? "situational" : `var:${name}`, value, ref: { part } });
  });

  tags.push(...effectTags);
  if (!untypedSeen) tags.push(...cancelledModifiers(input.effectCandidates));

  const withRef = (tag: ModifierTag, variable: string): ModifierTag => {
    const variablePart = variableParts.get(variable);
    return variablePart === undefined ? tag : { ...tag, ref: { part: variablePart } };
  };
  for (const [key, bonus] of Object.entries(input.commonBonuses ?? {})) {
    if (bonus.shouldApply && bonus.value) tags.push(withRef({ slug: `common:${key}`, value: bonus.value }, key));
  }
  if (input.ammoBonus) tags.push(withRef({ slug: "ammo", value: input.ammoBonus }, "ammo"));

  const known = mergeSameSlug(tags).filter((tag) => tag.value !== 0);
  if (input.natural === null) return known;

  const remainder = input.total - input.natural - known.reduce((total, tag) => total + tag.value, 0);
  if (remainder === 0) return known;
  // What is left is the bonus typed into the roll dialog, when the roll had one.
  const rest = variableParts.has("bonus") ? withRef({ slug: "situational", value: remainder }, "bonus") : { slug: "other", value: remainder };
  return mergeSameSlug([...known, rest]);
}
