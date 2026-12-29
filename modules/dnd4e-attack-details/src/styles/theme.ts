/**
 * Module theme. The card sits inside core's chat message and inherits its text colour; these values cover what
 * core has no variable for. Colours that must differ between a light and a dark card are CSS variables
 * (see {@link schemeVariables}).
 */
export interface TagColours {
  background: string;
  text: string;
  border: string;
}

export interface DamageColours extends TagColours {
  /** The type's colour as text on the light blocks of a roll (formula, total). */
  ink: string;
  /**
   * The same on a dark chat card: a light shade of the type's hue. It also tints the block there, because a dark
   * fill (necrotic) leaves no visible block on a dark card.
   */
  inkDark: string;
  /** Font Awesome icon of the type, without the "fa-" prefix; the icons pf2e uses for its matching types. */
  icon: string;
}

/**
 * Saturated fills told apart at a glance on the card's white body; lightning and radiant are light, so they carry
 * dark text and a darker border. Hues follow pf2e's damage colours where those stay distinct (fire, cold, force,
 * thunder) and move apart where they do not (psychic, necrotic, radiant).
 */
const DAMAGE_COLOURS: Record<string, DamageColours | undefined> = {
  acid: { background: "#6b8e00", text: "#ffffff", border: "#6b8e00", ink: "#4d6600", inkDark: "#b7d63c", icon: "vial" },
  cold: { background: "#2b78c2", text: "#ffffff", border: "#2b78c2", ink: "#1f5a94", inkDark: "#7fbdf5", icon: "snowflake" },
  fire: { background: "#c0390b", text: "#ffffff", border: "#c0390b", ink: "#9c2e09", inkDark: "#ff9a75", icon: "fire" },
  force: { background: "#6a3fb5", text: "#ffffff", border: "#6a3fb5", ink: "#55329a", inkDark: "#c0aaf7", icon: "sparkles" },
  lightning: { background: "#d9a400", text: "#2e2600", border: "#987300", ink: "#7a5b00", inkDark: "#f2c84b", icon: "bolt" },
  necrotic: { background: "#33313b", text: "#ffffff", border: "#33313b", ink: "#33313b", inkDark: "#b9b4c9", icon: "skull" },
  /** Plain weapon damage has no tag among the keywords; it shows only in the damage roll. */
  physical: { background: "#6f6f66", text: "#ffffff", border: "#6f6f66", ink: "#4a4a44", inkDark: "#cfcfc4", icon: "sword" },
  poison: { background: "#2f7d46", text: "#ffffff", border: "#2f7d46", ink: "#24633a", inkDark: "#74d291", icon: "flask-round-poison" },
  psychic: { background: "#b02e7c", text: "#ffffff", border: "#b02e7c", ink: "#8f2364", inkDark: "#f590cc", icon: "brain" },
  radiant: { background: "#ecd060", text: "#2e2600", border: "#a59243", ink: "#7a6412", inkDark: "#f5e08a", icon: "sun" },
  thunder: { background: "#00838a", text: "#ffffff", border: "#00838a", ink: "#00686e", inkDark: "#52d3d9", icon: "waveform-lines" },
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
  /** Margin of a hit or miss; the values come from {@link schemeVariables}. */
  colourGood: "var(--dad-good)",
  colourBad: "var(--dad-bad)",
  /** A modifier and its number in the roll formula while hovered; the colour dnd4e highlights formula parts with. */
  highlight: "#99ccff",
  highlightText: "#111111",
  /** Outline of a detail only the GM sees. */
  gmOnlyOutline: "1px dotted rgba(75, 174, 200, 0.9)",
} as const;

export type AttackDetailsTheme = typeof attackDetailsTheme;

/** A chat card's colour scheme: dark text on a light card, or light text on a dark one. */
export type ColourScheme = "light" | "dark";

/**
 * Good and bad outcomes. On a light card core's variables apply (Fox's 4e Styling sets them too). On a dark card
 * they do not: Fox's values are dark shades meant for its light cards, so the module sets its own.
 */
const OUTCOME_COLOURS: Record<ColourScheme, { good: string; bad: string }> = {
  light: { good: "var(--color-text-good, #1c7a2a)", bad: "var(--color-text-bad, #b3261e)" },
  dark: { good: "#7ed957", bad: "#ff7a6b" },
};

/**
 * A bonus and a penalty in the attack roll dialog. The dialog follows core's theme, and core's own good and bad
 * colours are too pale on the parchment of the light theme, so the light scheme has darker shades of its own.
 */
const DIALOG_COLOURS: Record<ColourScheme, { good: string; bad: string }> = {
  light: { good: "#125412", bad: "#96130a" },
  dark: OUTCOME_COLOURS.dark,
};

/** The CSS variables of the attack roll dialog's target tabs for one colour scheme, as [name, value] pairs. */
export function dialogVariables(scheme: ColourScheme): [name: string, value: string][] {
  const colours = DIALOG_COLOURS[scheme];
  return [
    ["--dad-good", colours.good],
    ["--dad-bad", colours.bad],
  ];
}

/** The damage type whose variables a type uses: its own, or physical for a type without colours (homebrew). */
const colouredType = (type: string): string => (Object.hasOwn(DAMAGE_COLOURS, type) ? type : "physical");

/** CSS variable of a damage type's text colour. */
export function inkVariable(type: string): string {
  return `var(--dad-ink-${colouredType(type)})`;
}

/** CSS variable of the colour that tints a damage type's block. */
export function tintVariable(type: string): string {
  return `var(--dad-tint-${colouredType(type)})`;
}

/**
 * The CSS variables of one colour scheme, as [name, value] pairs: the outcome colours, the lightening of a chip's
 * border, and for each damage type its text colour and the colour its block is tinted with.
 */
export function schemeVariables(scheme: ColourScheme): [name: string, value: string][] {
  const outcome = OUTCOME_COLOURS[scheme];
  const variables: [string, string][] = [
    ["--dad-good", outcome.good],
    ["--dad-bad", outcome.bad],
    // How far a chip's border is lightened towards white
    ["--dad-chip-edge", scheme === "dark" ? "35%" : "0%"],
  ];
  for (const [type, colours] of Object.entries(DAMAGE_COLOURS)) {
    if (!colours) continue;
    variables.push([`--dad-ink-${type}`, scheme === "dark" ? colours.inkDark : colours.ink]);
    variables.push([`--dad-tint-${type}`, scheme === "dark" ? colours.inkDark : colours.background]);
  }
  return variables;
}
