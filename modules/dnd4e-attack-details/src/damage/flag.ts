import { substitute, type EffectCandidate, type WeaponBreakdown } from "../attack/modifiers.js";
import type { KeywordTag } from "../attack/types.js";
import { FLAG_VERSION } from "../constants.js";
import { tidyFormula } from "./formula.js";
import { buildDamageModifiers } from "./modifiers.js";
import type { DamageFlag, DamageGroup, DamageHitType } from "./types.js";

/** What the `dnd4e.rollDamage` hook tells about the power before its damage roll is made. */
export interface DamageSnapshot {
  itemUuid: string | null;
  attackerPlayerOwned: boolean;
  keywords: KeywordTag[];
  abilityKey: string | null;
  /** The power's damage formula on a hit (item.system.hit.formula), as written. */
  hitFormula: string | null;
  weapon: WeaponBreakdown | null;
  implement: WeaponBreakdown | null;
  /** The attacker's effects and global modifiers that may add to damage rolls. */
  effectCandidates: EffectCandidate[];
}

/** One top-level term of an evaluated damage roll. */
export interface DamageTerm {
  /** "+" or "-" for an operator term; any other operator means the roll is not a plain sum. */
  operator?: string;
  /** The term's damage type tag as dnd4e wrote it ("psychic", "fire,cold"); absent for untyped damage. */
  flavor?: string;
  total?: number;
  /** The term as written in the roll, e.g. "(2)" or "(1d6[fire])". */
  formula?: string;
  /** The terms inside a bracketed term. */
  inner?: readonly DamageTerm[];
}

/** What is read off the Roll of the damage message being created. */
export interface DamageRollSnapshot {
  expressionArr: readonly (string | number)[];
  parts: readonly (string | number)[];
  formulaInnerData: Record<string, string | number>;
  hitType: string;
  divisor: number;
  terms: readonly DamageTerm[];
}

const HIT_TYPES: readonly string[] = ["normal", "crit", "miss"];

function typesOf(flavor: string | undefined): string[] {
  return (flavor ?? "")
    .split(",")
    .map((type) => type.trim())
    .filter(Boolean);
}

interface Amount {
  types: string[];
  total: number;
}

/**
 * The amounts a sum of terms is made of, each with its damage types. A bracketed term without a type of its own
 * is opened up: dnd4e wraps the whole critical formula in such brackets, and the types sit inside. Null when the
 * terms are anything but a sum.
 */
function amounts(terms: readonly DamageTerm[], outerSign = 1): Amount[] | null {
  const result: Amount[] = [];
  let sign = outerSign;
  for (const term of terms) {
    if (term.operator !== undefined) {
      if (term.operator !== "+" && term.operator !== "-") return null;
      sign = term.operator === "-" ? -outerSign : outerSign;
      continue;
    }
    const types = typesOf(term.flavor);
    const inner = types.length === 0 && term.inner?.length ? amounts(term.inner, sign) : null;
    if (inner) result.push(...inner);
    else if (typeof term.total === "number") result.push({ types, total: sign * term.total });
    else return null;
    sign = outerSign;
  }
  return result;
}

/**
 * The roll's damage by type, the way dnd4e applies it (helpers/chat.mjs, applyChatCardDamageInner): every typed
 * term counts for its types, damage without a type is spread evenly over the typed terms, and a roll with no
 * typed term at all is physical damage. Terms with the same types are added up. Empty when the roll is anything
 * but a sum.
 */
export function damageGroups(terms: readonly DamageTerm[]): DamageGroup[] {
  const all = amounts(terms);
  if (!all) return [];
  const typed = all.filter((amount) => amount.types.length > 0).map((amount) => ({ ...amount }));
  const untyped = all.filter((amount) => amount.types.length === 0).reduce((sum, amount) => sum + amount.total, 0);
  if (typed.length === 0) return all.length > 0 ? [{ types: ["physical"], total: untyped }] : [];
  typed.forEach((amount, index) => {
    amount.total += Math.trunc(untyped / typed.length + (index < untyped % typed.length ? 1 : 0));
  });
  const groups: DamageGroup[] = [];
  for (const amount of typed) {
    const existing = groups.find((group) => group.types.join() === amount.types.join());
    if (existing) existing.total += amount.total;
    else groups.push(amount);
  }
  return groups;
}

/**
 * The damage types of each top-level term of the roll, in order: its own, or those found inside its brackets when
 * they all agree. A term without a type has none.
 */
export function termTypes(terms: readonly DamageTerm[]): string[][] {
  return terms
    .filter((term) => term.operator === undefined)
    .map((term) => {
      const own = typesOf(term.flavor);
      if (own.length > 0 || !term.inner) return own;
      const inside = (amounts(term.inner) ?? []).map((amount) => amount.types.join()).filter(Boolean);
      return new Set(inside).size === 1 ? typesOf(inside[0]) : [];
    });
}

/**
 * The damage type tag each top-level term of the roll lacks, by index among all its terms (operators included);
 * null where nothing is to be added. A term lacks its tag when it has none, but everything inside its brackets is
 * of the same types: dnd4e puts such brackets around a formula that holds a tag of its own inside (the weapon's
 * critical dice), and then applies the roll as physical damage.
 */
export function missingTermTypes(terms: readonly DamageTerm[]): (string | null)[] {
  return terms.map((term) => {
    if (term.operator !== undefined || typesOf(term.flavor).length > 0) return null;
    const [types = []] = termTypes([term]);
    return types.length > 0 ? types.join(",") : null;
  });
}

/**
 * What was typed into the roll dialog. A critical or miss roll keeps it behind @bonus, and the message's rolls do
 * not carry their data; the roll's terms do, one per part of the roll.
 */
function dialogBonus(roll: DamageRollSnapshot): string | number | null {
  let part = -1;
  let bonusPart = -1;
  roll.expressionArr.forEach((expression, index) => {
    if (roll.parts[index] ?? expression) part++;
    if (String(expression).trim() === "@bonus") bonusPart = part;
  });
  const values = roll.terms.filter((term) => term.operator === undefined);
  if (bonusPart < 0 || values.length !== part + 1) return null;
  const term = values[bonusPart];
  return term?.formula ?? term?.total ?? null;
}

/**
 * The roll's expressions, with the first one restored where the system left it out. Half damage on a miss rolls
 * the hit formula without naming it, so the part stands in for its own expression; when the power's hit formula
 * gives exactly that part, it is the expression.
 */
function expressions(snapshot: DamageSnapshot, roll: DamageRollSnapshot): readonly (string | number)[] {
  const [first, ...rest] = roll.expressionArr;
  const part = roll.parts[0];
  if (!snapshot.hitFormula || typeof first !== "string" || first !== part || first.includes("@")) return roll.expressionArr;
  const written = substitute(snapshot.hitFormula, roll.formulaInnerData);
  return written !== null && tidyFormula(written) === tidyFormula(first) ? [snapshot.hitFormula, ...rest] : roll.expressionArr;
}

export function buildDamageFlag(snapshot: DamageSnapshot, roll: DamageRollSnapshot): DamageFlag {
  return {
    v: FLAG_VERSION,
    itemUuid: snapshot.itemUuid,
    attackerPlayerOwned: snapshot.attackerPlayerOwned,
    keywords: snapshot.keywords,
    hitType: (HIT_TYPES.includes(roll.hitType) ? roll.hitType : "normal") as DamageHitType,
    divisor: roll.divisor,
    modifiers: buildDamageModifiers({
      expressionArr: expressions(snapshot, roll),
      parts: roll.parts,
      formulaInnerData: roll.formulaInnerData,
      abilityKey: snapshot.abilityKey,
      weapon: snapshot.weapon,
      implement: snapshot.implement,
      effectCandidates: snapshot.effectCandidates,
      dialogBonus: dialogBonus(roll),
    }),
    groups: damageGroups(roll.terms),
    termTypes: termTypes(roll.terms),
  };
}

/** The flag as stored on a message, or null if it is missing or written by another version of the shape. */
export function readDamageFlag(value: unknown): DamageFlag | null {
  if (typeof value !== "object" || value === null) return null;
  const flag = value as Partial<DamageFlag>;
  if (flag.v !== FLAG_VERSION || !Array.isArray(flag.modifiers) || !Array.isArray(flag.keywords) || !Array.isArray(flag.groups)) return null;
  return flag as DamageFlag;
}
