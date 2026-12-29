import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "styled-components";
import { schemeForTextColour } from "../styles/scheme.js";
import { attackDetailsTheme, inkVariable, tintVariable } from "../styles/theme.js";
import { AttackCard, type RollHosts } from "./AttackCard.js";
import { sumSegments } from "../attack/arithmetic.js";
import type { FormulaRef } from "../attack/types.js";
import { tidyPieces, topLevelOperators } from "../damage/formula.js";
import {
  AttackCardGlobalStyles,
  HAS_DEFENCE_CLASS,
  HAS_MODIFIERS_CLASS,
  HAS_RESULT_CLASS,
  INSTANCE_CLASS,
  MODIFIERS_HOST_CLASS,
  SCHEME_ATTRIBUTE,
  TYPED_CLASS,
} from "./AttackCard.styles.js";
import { DamageCard, type DamageHosts } from "./DamageCard.js";
import { HpUndoGlobalStyles } from "../hp/HpUndo.styles.js";
import type { DamageCardView, DamageTypesView } from "./damage-view.js";
import type { CardView, ModifierView } from "./view.js";

const CARD_CLASS = "dad-card";
const DEFENCE_HOST_CLASS = "dad-defence";
const DETAILS_HOST_CLASS = "dad-details";
const TERM_CLASS = "dad-term";
const TOTALS_HOST_CLASS = "dad-totals";
/** Length of the random prefix dnd4e gives the ids of one formula's spans ("form" + prefix + part index). */
const SPAN_PREFIX_LENGTH = 16;

function createHost(tag: "div" | "span", className: string): HTMLElement {
  const host = document.createElement(tag);
  host.className = className;
  return host;
}

/** Mount the global rules once; they live for the whole session. */
export function mountGlobalStyles(): void {
  const host = createHost("div", "dad-global-styles");
  host.hidden = true;
  document.body.append(host);
  createRoot(host).render(
    <>
      <AttackCardGlobalStyles />
      <HpUndoGlobalStyles />
    </>
  );
}

/** Wrap each term of the sum a formula span shows in a span of its own; null if it is not a sum of `count` terms. */
function splitTerms(span: HTMLElement, count: number): HTMLElement[] | null {
  if (span.childElementCount > 0) return null;
  const segments = sumSegments(span.textContent);
  if (segments.filter((segment) => segment.term).length !== count) return null;
  const terms: HTMLElement[] = [];
  span.replaceChildren(
    ...segments.map((segment) => {
      if (!segment.term) return segment.text;
      const term = createHost("span", TERM_CLASS);
      term.textContent = segment.text;
      terms.push(term);
      return term;
    })
  );
  return terms;
}

/**
 * The element of the system's formula line that shows each modifier's number. dnd4e wraps the parts of the
 * roll, and the variables inside a part, in spans with ids "form<prefix><part>" and "form<prefix><part>-<inner>"
 * (rolls/roll-with-expression.mjs); it does so only while its "show roll expression" setting is on.
 */
function formulaNumbers(formula: HTMLElement, refs: readonly (FormulaRef | null)[]): (HTMLElement | null)[] {
  const anchor = formula.querySelector<HTMLElement>("span.roll-formula[id^='form']");
  if (!anchor) return refs.map(() => null);
  const prefix = anchor.id.slice(0, "form".length + SPAN_PREFIX_LENGTH);
  const byId = (suffix: string): HTMLElement | null => formula.querySelector<HTMLElement>(`[id="${prefix}${suffix}"]`);
  const split = new Map<HTMLElement, HTMLElement[] | null>();
  return refs.map((ref) => {
    if (!ref) return null;
    const variable = ref.inner === undefined ? null : byId(`${String(ref.part)}-${String(ref.inner)}`);
    const span = variable ?? byId(String(ref.part));
    // A term is only looked for inside the span of the variable it belongs to, never inside a wider one.
    if (!span || ref.term === undefined || ref.terms === undefined || (ref.inner !== undefined && !variable)) return span;
    if (!split.has(span)) split.set(span, splitTerms(span, ref.terms));
    return split.get(span)?.[ref.term] ?? span;
  });
}

/** The formula line of a roll, above its total. */
function formulaLine(diceRoll: HTMLElement): HTMLElement | null {
  return diceRoll.querySelector<HTMLElement>(".dice-container > .dice-formula:not(.dice-tooltip)");
}

/**
 * The host of a roll's modifiers and the formula element behind each of them. The modifiers take the place of the
 * system's "@wepAttack + @powerMod" line, which opens on a click.
 */
function modifierHosts(
  diceRoll: HTMLElement,
  views: readonly ModifierView[]
): { modifiers: HTMLElement | null; highlights: (HTMLElement | null)[] } {
  const formula = formulaLine(diceRoll);
  const dice = formula?.parentElement;
  if (!dice || !formula || views.length === 0) return { modifiers: null, highlights: [] };
  const modifiers = createHost("div", `dice-tooltip ${MODIFIERS_HOST_CLASS}`);
  (dice.querySelector<HTMLElement>(":scope > .dice-tooltip.dice-formula") ?? formula).after(modifiers);
  diceRoll.classList.add(HAS_MODIFIERS_CLASS);
  return {
    modifiers,
    highlights: formulaNumbers(
      formula,
      views.map((modifier) => modifier.ref)
    ),
  };
}

/** The text nodes of a formula line, in document order. */
function textNodes(formula: HTMLElement): Text[] {
  const walker = document.createTreeWalker(formula, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) texts.push(walker.currentNode as Text);
  return texts;
}

/**
 * Group the top-level terms of a damage formula line into blocks by damage type, as pf2e draws a damage roll:
 * all terms of the same types share one block. The system's own elements are moved into the blocks, so its
 * spans keep working. Returns the blocks, or null when the line does not show one term per entry of `terms`.
 */
function groupByType(formula: HTMLElement, terms: readonly DamageTypesView[]): HTMLElement[] | null {
  if (terms.length === 0) return null;
  const texts = textNodes(formula);
  const operators = topLevelOperators(texts.map((node) => node.data));
  if (operators?.length !== terms.length - 1) return null;
  const places = operators.map((place) => ({ node: texts[place.piece], offset: place.offset }));
  // The operators must lie between the system's spans, not inside one, to be cut out as separators.
  if (places.some((place) => place.node?.parentNode !== formula)) return null;

  // Cut each operator, with the spaces around it, into a text node of its own; from the end, so offsets hold.
  const separators = new Set<Node>();
  for (const { node, offset } of places.reverse()) {
    if (!node) return null;
    let start = offset;
    let end = offset + 1;
    while (start > 0 && node.data.charAt(start - 1).trim() === "") start--;
    while (end < node.data.length && node.data.charAt(end).trim() === "") end++;
    node.splitText(end);
    separators.add(node.splitText(start));
  }

  // One run per set of types, in the order the types first appear; a term that joins an earlier run brings the
  // sign in front of it along, so "psychic + fire + psychic" reads "psychic + psychic" and "fire".
  const runs: { types: DamageTypesView; nodes: ChildNode[] }[] = [];
  let term = 0;
  let pending: ChildNode[] = [];
  for (const node of [...formula.childNodes]) {
    if (separators.has(node)) {
      term++;
      pending = [node];
      continue;
    }
    const types = terms[term];
    if (!types) return null;
    const run = runs.find((candidate) => candidate.types.keys.join() === types.keys.join());
    if (run) run.nodes.push(...pending, node);
    else runs.push({ types, nodes: [node] });
    pending = [];
  }

  formula.classList.add(TYPED_CLASS);
  return runs.map(({ types, nodes }) => {
    const block = createHost("span", INSTANCE_CLASS);
    const type = types.keys[0] ?? "";
    block.style.setProperty("--dad-type-colour", tintVariable(type));
    block.style.setProperty("--dad-type-ink", inkVariable(type));
    block.dataset.damageType = types.keys.join(",");
    block.dataset.tooltip = types.label;
    nodes[0]?.before(block);
    block.append(...nodes);
    return block;
  });
}

/** Close each block with the icons of its damage types; called once the formula inside is tidied. */
function addTypeIcons(blocks: readonly HTMLElement[]): void {
  for (const block of blocks) {
    for (const key of (block.dataset.damageType ?? "").split(",")) {
      const icon = attackDetailsTheme.damage[key]?.icon;
      if (!icon) continue;
      const element = document.createElement("i");
      element.className = `fa-solid fa-${icon}`;
      element.setAttribute("aria-hidden", "true");
      block.append(element);
    }
  }
}

/**
 * Show a roll formula without dnd4e's damage type tags, empty terms and brackets that change nothing:
 * "(1d8 + 7 + ((3)))[psychic] + (0)" becomes "1d8 + 7 + 3", "1d20 + (3 + (3)) + 7 + 0" becomes "1d20 + 3 + 3 + 7".
 * Only text is changed, so the spans the system and this module highlight stay as they are.
 */
function tidyFormulaLine(formula: HTMLElement): void {
  const texts = textNodes(formula);
  tidyPieces(texts.map((node) => node.data)).forEach((text, index) => {
    const node = texts[index];
    if (node && node.data !== text) node.data = text;
  });
}

/** The hosts for one roll inside the system's markup (templates/chat/roll-template-single.hbs). */
function rollHosts(diceRoll: HTMLElement, roll: CardView["rolls"][number]): RollHosts {
  const formula = formulaLine(diceRoll);
  if (formula) tidyFormulaLine(formula);
  const result = diceRoll.querySelector<HTMLElement>(".dice-result") ?? diceRoll;
  const targetLine = result.querySelector<HTMLElement>(":scope > .target");

  let defence: HTMLElement | null = null;
  if (targetLine && roll.defence) {
    defence = createHost("span", DEFENCE_HOST_CLASS);
    targetLine.append(" ", defence);
    diceRoll.classList.add(HAS_DEFENCE_CLASS);
  }

  const details = createHost("div", DETAILS_HOST_CLASS);
  const dice = result.querySelector<HTMLElement>(":scope > .dice-container");
  if (dice) dice.before(details);
  else result.append(details);
  if (roll.result) diceRoll.classList.add(HAS_RESULT_CLASS);

  return { defence, details, ...modifierHosts(diceRoll, roll.modifiers) };
}

/** How many frames to wait for a rendered message to be put into the document before giving up on its scheme. */
const SCHEME_ATTEMPTS = 30;

/**
 * Mark the message with the colour scheme of its card, read from the computed text colour of the roll. The hook
 * hands over an element that is not in the document yet, and a detached element has no computed style.
 */
function markScheme(message: HTMLElement, sample: HTMLElement, attempt = 0): void {
  if (!sample.isConnected) {
    if (attempt < SCHEME_ATTEMPTS) {
      requestAnimationFrame(() => {
        markScheme(message, sample, attempt + 1);
      });
    }
    return;
  }
  const scheme = schemeForTextColour(getComputedStyle(sample).color);
  if (scheme) message.setAttribute(SCHEME_ATTRIBUTE, scheme);
}

/**
 * Draw the card into a rendered chat message. The React root is not tracked: it has no subscriptions, so it is
 * collected together with the message element when the chat log drops or re-renders the message.
 */
export function mountAttackCard(html: HTMLElement, view: CardView): void {
  if (html.querySelector(`.${CARD_CLASS}`)) return;
  const diceRolls = [...html.querySelectorAll<HTMLElement>(".message-content .dice-roll")];
  const first = diceRolls[0];
  // The message's markup must still pair up with its rolls; if another module reshaped it, leave it alone.
  if (!first || diceRolls.length !== view.rolls.length) return;

  const hosts = diceRolls.flatMap((diceRoll, index) => {
    const roll = view.rolls[index];
    return roll ? [rollHosts(diceRoll, roll)] : [];
  });
  const card = createHost("div", CARD_CLASS);
  first.before(card);
  markScheme(html, first);

  const root = createRoot(card);
  // Synchronous, so the chat log measures the message at its final height when it scrolls to the bottom.
  flushSync(() => {
    root.render(
      <ThemeProvider theme={attackDetailsTheme}>
        <AttackCard view={view} hosts={hosts} />
      </ThemeProvider>
    );
  });
}

/** Draw the damage card into a rendered chat message; see mountAttackCard for the React root. */
export function mountDamageCard(html: HTMLElement, view: DamageCardView): void {
  if (html.querySelector(`.${CARD_CLASS}`)) return;
  const diceRolls = [...html.querySelectorAll<HTMLElement>(".message-content .dice-roll")];
  const diceRoll = diceRolls[0];
  // A damage message holds one roll; if another module reshaped it, leave it alone.
  if (!diceRoll || diceRolls.length !== 1) return;

  const formula = formulaLine(diceRoll);
  if (formula) {
    // The blocks are cut out of the system's line as it wrote it; the tidy-up then drops what they make needless.
    const blocks = groupByType(formula, view.terms);
    tidyFormulaLine(formula);
    if (blocks) addTypeIcons(blocks);
  }
  let totals: HTMLElement | null = null;
  const total = diceRoll.querySelector<HTMLElement>(".dice-container > .dice-total");
  if (total && view.totals.length > 0) {
    totals = createHost("div", TOTALS_HOST_CLASS);
    total.append(totals);
  }
  const hosts: DamageHosts = { ...modifierHosts(diceRoll, view.modifiers), totals };
  const card = createHost("div", CARD_CLASS);
  diceRoll.before(card);
  markScheme(html, diceRoll);

  const root = createRoot(card);
  flushSync(() => {
    root.render(
      <ThemeProvider theme={attackDetailsTheme}>
        <DamageCard view={view} hosts={hosts} />
      </ThemeProvider>
    );
  });
}
