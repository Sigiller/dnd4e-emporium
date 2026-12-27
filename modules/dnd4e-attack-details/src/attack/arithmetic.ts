/**
 * Evaluate a plain arithmetic expression such as "(3 + (3)) + 7 + 7" or "floor(15 / 2)". Returns null for
 * anything else (dice, unresolved @variables, unknown functions), so a caller can fall back instead of guessing.
 */

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
  abs: Math.abs,
  min: Math.min,
  max: Math.max,
};

type Token =
  | { type: "number"; value: number }
  | { type: "name"; value: string }
  | { type: "symbol"; value: string };

const TOKEN_PATTERN = /\s*(?:(\d+(?:\.\d+)?|\.\d+)|([A-Za-z_][A-Za-z_.]*)|([-+*/(),]))/y;

function tokenize(expression: string): Token[] | null {
  const tokens: Token[] = [];
  TOKEN_PATTERN.lastIndex = 0;
  let position = 0;
  while (position < expression.length) {
    if (expression.slice(position).trim() === "") break;
    TOKEN_PATTERN.lastIndex = position;
    const match = TOKEN_PATTERN.exec(expression);
    if (!match) return null;
    const [, number, name, symbol] = match;
    if (number !== undefined) tokens.push({ type: "number", value: Number(number) });
    else if (name !== undefined) tokens.push({ type: "name", value: name.replace(/^Math\./, "") });
    else if (symbol !== undefined) tokens.push({ type: "symbol", value: symbol });
    position = TOKEN_PATTERN.lastIndex;
  }
  return tokens;
}

class Parser {
  private index = 0;

  constructor(private readonly tokens: Token[]) {}

  parse(): number | null {
    const value = this.sum();
    return this.index === this.tokens.length ? value : null;
  }

  private peekSymbol(): string | null {
    const token = this.tokens[this.index];
    return token?.type === "symbol" ? token.value : null;
  }

  private sum(): number | null {
    let left = this.product();
    for (let symbol = this.peekSymbol(); symbol === "+" || symbol === "-"; symbol = this.peekSymbol()) {
      this.index++;
      const right = this.product();
      if (left === null || right === null) return null;
      left = symbol === "+" ? left + right : left - right;
    }
    return left;
  }

  private product(): number | null {
    let left = this.unary();
    for (let symbol = this.peekSymbol(); symbol === "*" || symbol === "/"; symbol = this.peekSymbol()) {
      this.index++;
      const right = this.unary();
      if (left === null || right === null) return null;
      left = symbol === "*" ? left * right : left / right;
    }
    return left;
  }

  private unary(): number | null {
    const symbol = this.peekSymbol();
    if (symbol === "-" || symbol === "+") {
      this.index++;
      const value = this.unary();
      if (value === null) return null;
      return symbol === "-" ? -value : value;
    }
    return this.atom();
  }

  private atom(): number | null {
    const token = this.tokens[this.index];
    if (!token) return null;
    if (token.type === "number") {
      this.index++;
      return token.value;
    }
    if (token.type === "name") {
      const fn = FUNCTIONS[token.value];
      this.index++;
      if (!fn || this.peekSymbol() !== "(") return null;
      this.index++;
      const args: number[] = [];
      if (this.peekSymbol() !== ")") {
        for (;;) {
          const arg = this.sum();
          if (arg === null) return null;
          args.push(arg);
          if (this.peekSymbol() !== ",") break;
          this.index++;
        }
      }
      if (this.peekSymbol() !== ")") return null;
      this.index++;
      return fn(...args);
    }
    if (token.value === "(") {
      this.index++;
      const value = this.sum();
      if (value === null || this.peekSymbol() !== ")") return null;
      this.index++;
      return value;
    }
    return null;
  }
}

export function evaluateArithmetic(expression: string | number | null | undefined): number | null {
  if (typeof expression === "number") return Number.isFinite(expression) ? expression : null;
  if (typeof expression !== "string" || expression.trim() === "") return null;
  const tokens = tokenize(expression);
  if (!tokens || tokens.length === 0) return null;
  const value = new Parser(tokens).parse();
  return value !== null && Number.isFinite(value) ? value : null;
}

export interface SumTerm {
  /** The term's text without its sign, trimmed. */
  text: string;
  /** -1 for a subtracted term, 1 otherwise. */
  sign: 1 | -1;
}

/** Split an expression into the terms of its top-level sum; brackets are kept inside a term. */
export function splitSum(expression: string): SumTerm[] {
  const terms: SumTerm[] = [];
  let depth = 0;
  let current = "";
  let sign: 1 | -1 = 1;
  const push = (): void => {
    const text = current.trim();
    if (text) terms.push({ text, sign });
    current = "";
  };
  for (const char of expression) {
    if (char === "(" || char === "[") depth++;
    else if (char === ")" || char === "]") depth--;
    if (depth === 0 && (char === "+" || char === "-")) {
      // A sign right after "*" or "/" belongs to the factor that follows, not to the sum.
      if (/[*/]\s*$/.test(current)) {
        current += char;
        continue;
      }
      push();
      sign = char === "-" ? -1 : 1;
      continue;
    }
    current += char;
  }
  push();
  return terms;
}

export interface SumSegment {
  text: string;
  /** Whether the segment is a term of the sum; otherwise it is what lies between terms. */
  term: boolean;
}

/**
 * Cut the text of a sum into its top-level terms and what separates them (operators, spaces and the brackets
 * around the whole sum), so each term can be marked up in place. Joined, the segments give the text back.
 */
export function sumSegments(text: string): SumSegment[] {
  let start = 0;
  let end = text.length;
  const trim = (): void => {
    while (start < end && /\s/.test(text.charAt(start))) start++;
    while (end > start && /\s/.test(text.charAt(end - 1))) end--;
  };
  // Peel brackets that enclose the whole sum: "(3 + (3))" is the sum "3 + (3)".
  for (trim(); text.charAt(start) === "(" && closingBracket(text, start) === end - 1; trim()) {
    start++;
    end--;
  }

  const segments: SumSegment[] = [];
  const push = (from: number, to: number, term: boolean): void => {
    if (to > from) segments.push({ text: text.slice(from, to), term });
  };
  push(0, start, false);
  let depth = 0;
  let termStart = start;
  for (let index = start; index < end; index++) {
    const char = text.charAt(index);
    if (char === "(" || char === "[") depth++;
    else if (char === ")" || char === "]") depth--;
    if (depth !== 0 || (char !== "+" && char !== "-")) continue;
    const before = text.slice(termStart, index).trimEnd();
    // A sign at the start of a term, or right after "*" or "/", belongs to that term.
    if (before === "" || /[*/]$/.test(before)) continue;
    const termEnd = termStart + before.length;
    let next = index + 1;
    while (next < end && /\s/.test(text.charAt(next))) next++;
    push(termStart, termEnd, true);
    push(termEnd, next, false);
    termStart = next;
  }
  push(termStart, end, true);
  push(end, text.length, false);
  return segments;
}

/** Index of the bracket that closes the one at `open`; -1 if it is never closed. */
export function closingBracket(text: string, open: number): number {
  let depth = 0;
  for (let index = open; index < text.length; index++) {
    const char = text.charAt(index);
    if (char === "(") depth++;
    else if (char === ")" && --depth === 0) return index;
  }
  return -1;
}
