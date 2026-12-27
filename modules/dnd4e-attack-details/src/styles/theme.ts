/**
 * Module theme. The card sits inside core's chat message, so colours come from core's CSS variables (they
 * follow the light and dark chat themes); these values cover what core has no variable for.
 */
export interface TagColours {
  background: string;
  text: string;
  border: string;
}

export interface DamageColours extends TagColours {
  /** The type's colour as text on the light blocks of a roll (formula, total). */
  ink: string;
  /** Font Awesome icon of the type, without the "fa-" prefix; the icons pf2e uses for its matching types. */
  icon: string;
}

/**
 * Saturated fills told apart at a glance on the card's white body; lightning and radiant are light, so they carry
 * dark text and a darker border. Hues follow pf2e's damage colours where those stay distinct (fire, cold, force,
 * thunder) and move apart where they do not (psychic, necrotic, radiant).
 */
const DAMAGE_COLOURS: Record<string, DamageColours | undefined> = {
  acid: { background: "#6b8e00", text: "#ffffff", border: "#6b8e00", ink: "#4d6600", icon: "vial" },
  cold: { background: "#2b78c2", text: "#ffffff", border: "#2b78c2", ink: "#1f5a94", icon: "snowflake" },
  fire: { background: "#c0390b", text: "#ffffff", border: "#c0390b", ink: "#9c2e09", icon: "fire" },
  force: { background: "#6a3fb5", text: "#ffffff", border: "#6a3fb5", ink: "#55329a", icon: "sparkles" },
  lightning: { background: "#d9a400", text: "#2e2600", border: "#987300", ink: "#7a5b00", icon: "bolt" },
  necrotic: { background: "#33313b", text: "#ffffff", border: "#33313b", ink: "#33313b", icon: "skull" },
  /** Plain weapon damage has no tag among the keywords; it shows only in the damage roll. */
  physical: { background: "#6f6f66", text: "#ffffff", border: "#6f6f66", ink: "#4a4a44", icon: "sword" },
  poison: { background: "#2f7d46", text: "#ffffff", border: "#2f7d46", ink: "#24633a", icon: "flask-round-poison" },
  psychic: { background: "#b02e7c", text: "#ffffff", border: "#b02e7c", ink: "#8f2364", icon: "brain" },
  radiant: { background: "#ecd060", text: "#2e2600", border: "#a59243", ink: "#7a6412", icon: "sun" },
  thunder: { background: "#00838a", text: "#ffffff", border: "#00838a", ink: "#00686e", icon: "waveform-lines" },
};

export const attackDetailsTheme = {
  radiusTag: "3px",
  radiusPill: "8px",
  gapTag: "3px",
  gapRow: "4px",
  fontSizeTag: "var(--font-size-11, 0.6875rem)",
  /**
   * Keyword tags: the maroon of the chat card's header band (Fox's 4e Styling draws the band in this colour), so
   * the keywords read as part of the header and the damage type is the one tag of another colour.
   */
  keywordBackground: "#5d1232",
  keywordText: "#ffffff",
  keywordBorder: "#5d1232",
  /** Damage type tags, by dnd4e damage type key. A type without an entry is drawn as a plain keyword. */
  damage: DAMAGE_COLOURS,
  /** Margin of a hit or miss. */
  colourGood: "var(--color-text-good, #1c7a2a)",
  colourBad: "var(--color-text-bad, #b3261e)",
  /** A modifier and its number in the roll formula while hovered; the colour dnd4e highlights formula parts with. */
  highlight: "#99ccff",
  highlightText: "#111111",
  /** Outline of a detail only the GM sees. */
  gmOnlyOutline: "1px dotted rgba(75, 174, 200, 0.9)",
} as const;

export type AttackDetailsTheme = typeof attackDetailsTheme;
