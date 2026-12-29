import styled, { createGlobalStyle, css } from "styled-components";
import type { Outcome } from "../attack/outcome.js";
import { attackDetailsTheme, inkVariable, schemeVariables, tintVariable, type ColourScheme } from "../styles/theme.js";

/** Class the mount puts on a system `.dice-roll` whose defence text this module replaces. */
export const HAS_DEFENCE_CLASS = "dad-has-defence";
/** Class the mount puts on a system `.dice-roll` whose hit prediction this module replaces. */
export const HAS_RESULT_CLASS = "dad-has-result";

/** Class the mount puts on a system `.dice-roll` whose expression line this module replaces with its modifiers. */
export const HAS_MODIFIERS_CLASS = "dad-has-modifiers";
/** Class of the host the modifiers render into; it sits among the roll's `.dice-tooltip` parts and opens with them. */
export const MODIFIERS_HOST_CLASS = "dad-modifiers";
/** How strongly a damage type tints the block behind its numbers; pf2e's damage blocks use an eighth. */
const TINT = "16%";
/** Class of a damage formula line whose terms are grouped into blocks by damage type. */
export const TYPED_CLASS = "dad-typed";
/** Class of one such block: the terms of one damage type and its icon. */
export const INSTANCE_CLASS = "dad-instance";
/** Attribute the mount puts on a chat message to say which colour scheme its card has. */
export const SCHEME_ATTRIBUTE = "data-dad-scheme";
/** Class a number of the roll formula carries while its modifier is hovered. */
export const HIGHLIGHT_CLASS = "dad-highlight";

const variables = (scheme: ColourScheme): string =>
  schemeVariables(scheme)
    .map(([name, value]) => `${name}: ${value};`)
    .join("\n    ");

/**
 * Rules for the system's own markup: hides its "(Con vs. Will)", "Probable Hit!" and "@wepAttack + @powerMod"
 * lines where this module draws a replacement, keeps the modifiers closed until the roll is clicked (dnd4e
 * slides every `.dice-tooltip` of the roll open and shut), and colours a highlighted number.
 */
export const AttackCardGlobalStyles = createGlobalStyle`
  /*
   * Colours by the card's scheme. A card is light until the mount finds light text on it and marks the message
   * as dark (see schemeForTextColour).
   */
  .chat-message {
    ${variables("light")}
  }

  .chat-message[${SCHEME_ATTRIBUTE}="dark"] {
    ${variables("dark")}
  }

  .chat-message .dice-roll.${HAS_DEFENCE_CLASS} .mod-vs-def,
  .chat-message .dice-roll.${HAS_RESULT_CLASS} .hit-prediction {
    display: none;
  }

  .chat-message .dice-roll.${HAS_MODIFIERS_CLASS} .dice-tooltip.dice-formula {
    display: none !important;
  }

  .chat-message .dice-roll .dice-tooltip.${MODIFIERS_HOST_CLASS} {
    display: none;
  }

  .chat-message .dice-roll .dice-formula.${TYPED_CLASS} {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 2px 0.25em;
  }

  .chat-message .dice-roll .${INSTANCE_CLASS} {
    padding: 0 0.3em;
    border-radius: ${attackDetailsTheme.radiusTag};
    background: color-mix(in srgb, var(--dad-type-colour, currentColor) ${TINT}, transparent);
    color: var(--dad-type-ink, inherit);
  }

  .chat-message .dice-roll .${INSTANCE_CLASS} > i {
    margin-left: 0.3em;
    font-size: 0.85em;
  }

  .chat-message .dice-roll .${HIGHLIGHT_CLASS} {
    background-color: ${attackDetailsTheme.highlight};
  }
`;

/**
 * A chip's border: its own colour on a light card, lightened on a dark one, where a dark fill (a keyword, necrotic)
 * would otherwise merge with the card.
 */
const chipEdge = (colour: string): string => `color-mix(in srgb, #fff var(--dad-chip-edge), ${colour})`;

const gmOnly = css`
  outline: ${({ theme }) => theme.gmOnlyOutline};
  outline-offset: 1px;
  border-radius: ${({ theme }) => theme.radiusTag};
`;

export const TagRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.gapTag};
  margin: ${({ theme }) => theme.gapRow} 0;
`;

export const KeywordChip = styled.span`
  padding: 1px 5px;
  border: 1px solid ${({ theme }) => chipEdge(theme.keywordBorder)};
  border-radius: ${({ theme }) => theme.radiusTag};
  background: ${({ theme }) => theme.keywordBackground};
  color: ${({ theme }) => theme.keywordText};
  font-size: ${({ theme }) => theme.fontSizeTag};
  font-weight: 600;
  letter-spacing: 0.04em;
  line-height: 1.4;
  text-transform: uppercase;
  white-space: nowrap;
`;

/** A damage type: the keyword chip in the colours of its type. An unknown (homebrew) type keeps the keyword colours. */
export const DamageChip = styled(KeywordChip)<{ $type: string }>`
  ${({ theme, $type }) => {
    const colours = theme.damage[$type];
    return (
      colours &&
      css`
        border-color: ${chipEdge(colours.border)};
        background: ${colours.background};
        color: ${colours.text};
      `
    );
  }}
`;

/** The damage by type under the total, as pf2e writes it: "(19 [brain] + 3 [fire])". */
export const TypeTotals = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 2px 0.25em;
  margin-top: 2px;
  font-size: var(--font-size-13, 0.8125rem);
  font-weight: normal;
  line-height: 1.4;
`;

/** One damage type's share: its number and icon in the type's colour. */
export const TypeTotal = styled.span<{ $type: string }>`
  padding: 0 0.3em;
  border-radius: ${({ theme }) => theme.radiusTag};
  background: color-mix(in srgb, ${({ $type }) => tintVariable($type)} ${TINT}, transparent);
  color: ${({ $type }) => inkVariable($type)};
  font-weight: bold;

  i {
    margin-left: 0.3em;
    font-size: 0.85em;
  }
`;

/** Sits between the roll's formula and its dice, so it is centred like them. */
export const ModifierRow = styled(TagRow)<{ $gmOnly: boolean }>`
  justify-content: center;
  ${({ $gmOnly }) => $gmOnly && gmOnly}
`;

/** Drawn from the card's own text colour, so it reads on light and dark chat cards alike. */
export const ModifierPill = styled.span`
  padding: 0 6px;
  border: 1px solid color-mix(in srgb, currentColor 40%, transparent);
  border-radius: ${({ theme }) => theme.radiusPill};
  background: color-mix(in srgb, currentColor 6%, transparent);
  color: inherit;
  font-size: ${({ theme }) => theme.fontSizeTag};
  line-height: 1.5;
  white-space: nowrap;

  &:hover {
    background: ${({ theme }) => theme.highlight};
    color: ${({ theme }) => theme.highlightText};
  }
`;

export const DefenceText = styled.span<{ $gmOnly: boolean }>`
  ${({ $gmOnly }) => $gmOnly && gmOnly}
`;

export const BaseValue = styled.span`
  margin-right: 0.3em;
  opacity: 0.7;
  text-decoration: line-through;
`;

export const AdjustedValue = styled.span<{ $raised: boolean }>`
  color: ${({ theme, $raised }) => ($raised ? theme.colourBad : theme.colourGood)};
  text-decoration: underline dotted;
`;

export const ResultLine = styled.div`
  line-height: 1.4;
`;

export const ResultLabel = styled.strong`
  margin-right: 0.3em;
`;

export const OutcomeText = styled.span<{ $outcome: Outcome }>`
  color: ${({ theme, $outcome }) => ($outcome === "miss" ? theme.colourBad : $outcome === "immune" ? "inherit" : theme.colourGood)};
  font-weight: ${({ $outcome }) => ($outcome === "critical" ? 700 : 600)};
`;

export const MarginText = styled.span<{ $gmOnly: boolean }>`
  margin-left: 0.3em;
  ${({ $gmOnly }) => $gmOnly && gmOnly}
`;

export const NoteText = styled.span`
  margin-left: 0.3em;
  opacity: 0.8;
`;
