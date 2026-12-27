import { closingBracket } from "../attack/arithmetic.js";

/** A damage type tag dnd4e writes after a term: "[psychic]", "[fire,cold]". */
const FLAVOUR_TAG = /\[[^\]]*\]/;

/** Brackets around a lone number or dice term: "(3)", "(2d6)". */
const LONE_VALUE = /\(\s*(?:\d+(?:\.\d+)?|\d*d\d+[a-z0-9<=>]*)\s*\)/i;

/**
 * A zero that is added or subtracted. dnd4e leaves one in a roll made through its roll dialog when the bonus field
 * was empty (attack rolls, critical and miss damage rolls): "(8 + 7) + (0)".
 */
const ZERO_TERM = /\s*[+-]\s*0(?=\s*(?:[+)-]|$))/;

/** Remove the characters [start, end) of the joined text from the pieces that hold them. */
function cut(pieces: string[], start: number, end: number): void {
  let offset = 0;
  pieces.forEach((piece, index) => {
    const from = Math.max(start - offset, 0);
    const to = Math.min(end - offset, piece.length);
    if (from < to) pieces[index] = piece.slice(0, from) + piece.slice(to);
    offset += piece.length;
  });
}

/**
 * The first pair of top-level brackets that changes nothing: the group is only added to what stands around it,
 * as in "(1d8 + 7) + 2". Brackets after a minus, or next to a multiplication or division, stay.
 */
function redundantBrackets(text: string): [open: number, close: number] | null {
  for (let open = text.indexOf("("); open >= 0; open = text.indexOf("(", open + 1)) {
    const close = closingBracket(text, open);
    if (close < 0) return null;
    const before = text.slice(0, open).trimEnd().at(-1);
    const after = text.slice(close + 1).trimStart().charAt(0);
    const additive = (before === undefined || before === "+") && (after === "" || after === "+" || after === "-");
    // "+ (-2)" reads better than "+ -2".
    const negative = before === "+" && text.slice(open + 1).trimStart().startsWith("-");
    if (additive && !negative) return [open, close];
    // Only top-level groups are looked at; the search goes on behind this one.
    open = close;
  }
  return null;
}

/**
 * Tidy a roll formula that is spread over several pieces of text (the text nodes of the system's formula line),
 * keeping every piece in its place. Removed are dnd4e's damage type tags, the brackets its substitution of
 * variables leaves around single values, zero terms, and brackets around groups that are only added:
 * "(1d8 + 7 + ((3)))[psychic] + (0) + (2[psychic])[psychic]" becomes "1d8 + 7 + 3 + 2".
 */
export function tidyPieces(source: readonly string[]): string[] {
  const pieces = [...source];
  const joined = (): string => pieces.join("");
  for (let match = FLAVOUR_TAG.exec(joined()); match; match = FLAVOUR_TAG.exec(joined())) cut(pieces, match.index, match.index + match[0].length);
  for (;;) {
    const text = joined();
    const lone = LONE_VALUE.exec(text);
    if (lone) {
      // The closing bracket goes first, so the index of the opening one still holds.
      cut(pieces, lone.index + lone[0].length - 1, lone.index + lone[0].length);
      cut(pieces, lone.index, lone.index + 1);
      continue;
    }
    const zero = ZERO_TERM.exec(text);
    if (zero) {
      cut(pieces, zero.index, zero.index + zero[0].length);
      continue;
    }
    const brackets = redundantBrackets(text);
    if (!brackets) return pieces;
    cut(pieces, brackets[1], brackets[1] + 1);
    cut(pieces, brackets[0], brackets[0] + 1);
  }
}

/** A damage formula as the card shows it: "(1d8 + 7 + ((3)))[psychic]" becomes "1d8 + 7 + 3". */
export function tidyFormula(text: string): string {
  return tidyPieces([text]).join("").replace(/\s+/g, " ").trim();
}

/** Where an operator sits in a formula that is spread over pieces of text. */
export interface OperatorPlace {
  piece: number;
  /** Index of the "+" or "-" inside its piece. */
  offset: number;
}

/**
 * The plus and minus signs that join the top-level terms of a formula, outside every bracket and damage type tag.
 * Null when the formula is not a plain sum of terms: it multiplies or divides at the top level.
 */
export function topLevelOperators(pieces: readonly string[]): OperatorPlace[] | null {
  const places: OperatorPlace[] = [];
  let depth = 0;
  let previous = "";
  for (const [piece, text] of pieces.entries()) {
    for (let offset = 0; offset < text.length; offset++) {
      const char = text.charAt(offset);
      if (char === "(" || char === "[") depth++;
      else if (char === ")" || char === "]") depth--;
      else if (depth === 0 && (char === "*" || char === "/")) return null;
      // A sign at the start, or right after another operator, belongs to its number.
      else if (depth === 0 && (char === "+" || char === "-") && previous !== "" && !"+-".includes(previous)) places.push({ piece, offset });
      if (char.trim() !== "") previous = char;
    }
  }
  return places;
}

/**
 * The damage types each top-level term is drawn with. dnd4e spreads damage without a type over the typed terms,
 * so such a term goes with the typed term before it (or, at the start, after it); a roll without any type is
 * physical damage.
 */
export function effectiveTypes(termTypes: readonly (readonly string[])[]): string[][] {
  const firstTyped = termTypes.find((types) => types.length > 0) ?? ["physical"];
  let current = firstTyped;
  return termTypes.map((types) => {
    if (types.length > 0) current = types;
    return [...current];
  });
}
