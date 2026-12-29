import { evaluateArithmetic, splitSum } from "../attack/arithmetic.js";
import {
  ABILITY_VARIABLE,
  attributeEffectBonus,
  EFFECT_VARIABLE,
  SINGLE_VARIABLE,
  substitute,
  SYSTEM_VARIABLE,
  weaponTags,
  type EffectCandidate,
  type WeaponBreakdown,
} from "../attack/modifiers.js";
import type { FormulaRef, ModifierTag } from "../attack/types.js";
import { tidyFormula } from "./formula.js";

export interface DamageModifierInput {
  /** roll.options.expressionArr: the roll's parts as written, with @variables. */
  expressionArr: readonly (string | number)[];
  /** roll.options.parts: the same parts with the power's own variables replaced by their values. */
  parts: readonly (string | number)[];
  /** roll.options.formulaInnerData: value of each replaced variable. */
  formulaInnerData: Record<string, string | number>;
  /** Ability the power uses (item.system.attack.ability), behind @powerMod. */
  abilityKey: string | null;
  /** The weapon's damage formula behind @wepDamage. */
  weapon: WeaponBreakdown | null;
  /** The implement's damage formula behind @impDamage. */
  implement: WeaponBreakdown | null;
  effectCandidates: readonly EffectCandidate[];
  /** The bonus typed into the roll dialog (roll.data.bonus); a critical or miss roll keeps it behind @bonus. */
  dialogBonus: string | number | null;
}

/** Variables of the power's damage formula that this module has a name for. */
const VARIABLE_SLUGS: Record<string, string> = {
  lvhalf: "halfLevel",
  powBase: "damageDice",
  wepDice: "damageDice",
  powMax: "maxDice",
  wepMax: "maxDice",
  wepDamage: "weapon",
  impDamage: "weapon",
  wepCritBonus: "critBonus",
  impCritBonus: "critBonus",
  versatile: "versatile",
  highCrit: "highCrit",
  actorBonusDamage: "damageBonus",
};

/** Parts dnd4e adds to the roll as a whole, by the variable it writes for them in the expression. */
const PART_SLUGS: Record<string, string> = {
  bonus: "situational",
  extraDamage: "extraDamage",
  pow2ndryDamage: "secondaryDamage",
  pow2ndryCritDamage: "secondaryDamage",
  wep2ndryDamage: "secondaryDamage",
  powAmmo: "ammo",
  powAmmoC: "ammo",
  powAmmoM: "ammo",
  ammo: "ammo",
  ammoC: "ammo",
  ammoM: "ammo",
};

function variableSlug(name: string, abilityKey: string | null): string {
  if (name === "powerMod") return abilityKey ? `ability:${abilityKey}` : "ability";
  const ability = ABILITY_VARIABLE.exec(name);
  if (ability?.[1]) return `ability:${ability[1]}`;
  return VARIABLE_SLUGS[name] ?? `var:${name}`;
}

/** A tag for an amount given as text: a number becomes the tag's value, anything else (dice) its text. */
function amountTag(slug: string, text: string, sign: 1 | -1, ref: FormulaRef): ModifierTag | null {
  // Tidied first: a damage type tag on a plain number ("(2)[cold]") must not turn it into text.
  const tidy = tidyFormula(text);
  const number = evaluateArithmetic(text) ?? evaluateArithmetic(tidy);
  if (number !== null) return number === 0 ? null : { slug, value: sign * number, ref };
  return { slug, value: 0, text: sign < 0 ? `\u2212${tidy}` : tidy, ref };
}

/** The power's own damage formula: one tag per term, with the weapon's damage bonus opened up where it is a number. */
function formulaTags(expression: string, part: number, input: DamageModifierInput): ModifierTag[] {
  // The system wraps each variable in a span of its own, unless the part is nothing but one variable.
  const variables: string[] = expression.match(SYSTEM_VARIABLE) ?? [];
  const wrapsVariables = !(variables.length === 1 && variables[0] === expression);
  return splitSum(expression).flatMap((term): ModifierTag[] => {
    const variable = SINGLE_VARIABLE.exec(term.text)?.[1] ?? null;
    const inner = variable !== null && wrapsVariables ? variables.indexOf(`@${variable}`) : -1;
    const ref: FormulaRef = inner >= 0 ? { part, inner } : { part };
    const text = substitute(term.text, input.formulaInnerData);
    if (variable === null) {
      // A written-out term: a flat bonus, or dice of its own.
      const literal = text ?? term.text;
      const tag = amountTag(evaluateArithmetic(literal) === null ? "damageDice" : "damageBonus", literal, term.sign, ref);
      return tag ? [tag] : [];
    }
    const slug = variableSlug(variable, input.abilityKey);
    // A variable the system gave no value for adds nothing that could be shown.
    if (text === null) return [];
    const tag = amountTag(slug, text, term.sign, ref);
    if (!tag) return [];
    if (slug === "weapon" && tag.text === undefined) return weaponTags(tag.value, ref, variable === "impDamage" ? input.implement : input.weapon);
    return [tag];
  });
}

/**
 * The modifiers that made up a damage roll, in formula order: the power's own formula term by term (dice, ability,
 * the weapon's bonus), then the parts the system adds around it (secondary and extra damage, effect bonuses,
 * ammunition, the bonus typed into the roll dialog).
 */
export function buildDamageModifiers(input: DamageModifierInput): ModifierTag[] {
  const tags: ModifierTag[] = [];
  // The system leaves empty parts out of the formula, so a part's group is counted over the parts before it.
  let part = -1;
  input.expressionArr.forEach((rawExpression, index) => {
    const rawPart = input.parts[index] ?? rawExpression;
    if (rawPart) part++;
    const expression = String(rawExpression).trim();
    if (!expression) return;
    const partText = String(rawPart);
    const name = SINGLE_VARIABLE.exec(expression)?.[1];
    const ref: FormulaRef = { part };

    const effect = name === undefined ? null : EFFECT_VARIABLE.exec(name);
    if (name !== undefined && effect?.[1]) {
      const value = evaluateArithmetic(String(input.formulaInnerData[name] ?? partText));
      if (value !== null) tags.push(...attributeEffectBonus(effect[1], value, input.effectCandidates).map((tag) => ({ ...tag, ref })));
      return;
    }
    const partSlug = name === undefined ? undefined : PART_SLUGS[name];
    if (name !== undefined && partSlug !== undefined) {
      // The part itself holds the amount, unless it is still the variable; then the system kept the value apart.
      const kept = name === "bonus" ? (input.dialogBonus ?? 0) : input.formulaInnerData[name];
      const amount = partText.includes("@") ? kept : partText;
      const tag = amount === undefined ? null : amountTag(partSlug, String(amount), 1, ref);
      if (tag) tags.push(tag);
      return;
    }
    tags.push(...formulaTags(expression, part, input));
  });
  return tags;
}
