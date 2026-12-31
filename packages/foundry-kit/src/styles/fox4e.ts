/**
 * Design tokens of the fox-4e-styling character sheet (parchment rows, navy
 * headings, DragonBodySans). Module themes spread these and add or override
 * their own: `{ ...fox4eTokens, colourLoss: "#8b1e1e" } as const`.
 */
export const fox4eTokens = {
  gradient4e: "linear-gradient(270deg, rgba(255, 255, 255, 1) 0%, rgba(221, 220, 203, 1) 100%)",
  backgroundRowOdd: "#d3d1ba",
  backgroundRowEven: "#dddcdb",
  backgroundPanel: "#fafaf7",
  borderMuted: "#b8b5a0",
  shadowCard: "0 2px 8px rgba(0, 0, 0, 0.08)",
  radiusPanel: "6px",
  radiusCard: "8px",
  radiusControl: "3px",
  spacingGutter: "12px",
  spacingCardPad: "16px",
  /** Navy of the fox PC sheet header */
  colourPcHead: "#193d5e",
  /** Section headings on light backgrounds */
  colourHeading: "#193d5e",
  /** Body text on light / beige surfaces */
  colourTextInside: "#484a3d",
  /** Strong text on white panels */
  colourTextOnLight: "#221f1f",
  /** Readable accent on light backgrounds */
  colourAccentOnLight: "#6b5620",
  colourTextOnDark: "#ffffff",
  fontFamily: '"DragonBodySans", system-ui, sans-serif',
} as const;

export type Fox4eTokens = typeof fox4eTokens;
