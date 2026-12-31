import { fox4eTokens } from "@sigiller/foundry-kit/styles/fox4e";
import { UI_ASSETS } from "../assets.js";

/**
 * Visual tokens aligned to the Figma party-sheet redesign (navy + parchment scroll).
 * Rows, radii, spacing, body text and DragonBodySans come from the fox4e tokens.
 */
export const partySheetTheme = {
  ...fox4eTokens,
  /* — Navy core (Figma "DnD 4e/Primary") — */
  colourPcHead: "#053e62",
  colourPrimary900: "#021f31",
  colourPrimary700: "#042e49",
  colourPrimary100: "#075c92",
  /** Light surface for tables/cards sitting on the parchment panel */
  backgroundPanel: "#eeeee6",
  /** Card outline (Figma Hero Overview: frame-line at 75%) */
  borderCard: "rgba(118, 105, 78, 0.75)",
  shadowCard: "0 2px 4px rgba(0, 0, 0, 0.25)",
  shadowElement: "0 2px 3px rgba(0, 0, 0, 0.12)",
  radiusBadge: "4px",
  spacingBadgeGap: "8px",
  /* — Tab frame chrome (values sampled from Figma SVG exports, not variables) — */
  /** Thin decorative line: tab inner border, divider hairlines, lozenge outline */
  colourFrameLine: "#76694e",
  /** Active tab/panel base under the damask texture */
  tabActiveBase: "#cfc3ab",
  /** Inactive (tucked-behind) tab base */
  tabInactiveBase: "#eae4db",
  /* — Member card surfaces (Figma Hero Overview 440:782) — */
  /** Translucent card wash layered over the parchment panel */
  cardSurface:
    "linear-gradient(rgba(255, 251, 245, 0.25), rgba(255, 251, 245, 0.25)), " +
    "linear-gradient(rgba(255, 255, 255, 0.5), rgba(255, 255, 255, 0.5))",
  colourHpBar: "#5d0000",
  colourHpBarBorder: "#750003",
  /* — Text — */
  /** Section headings on light backgrounds */
  colourHeading: "#053e62",
  /** Accent on dark headers only — too light for white panels */
  vitalsGold: "#ddc56a",
  vitalsGoldLight: "#e8d89b",
  colourCream: "#f2ecd9",
  /* — Currency (Figma "DnD 4e / Currency") — */
  currencyCopper: "#8b5a2b",
  currencySilver: "#9ca3af",
  currencyGold: "#c9a227",
  currencyPlatinum: "#6b7b8c",
  currencyAstral: "#5eb8d4",
  currencyResiduum: "#9b6dd7",
  /* — Sizing — */
  portraitSize: "125px",
  hpBarHeight: "24px",
  defenseCircleSize: "44px",
  /** Figma design canvas width — reference only; layout stays fluid */
  sheetContentWidth: "751px",
  /* — Fonts (DragonHead/DragonBodySans ship with fox-4e-styling; per-glyph
     fallback sends Cyrillic through Palatino, matching the Figma spec) — */
  fontFamilyHead: '"DragonHead", Palatino, "Palatino Linotype", "Book Antiqua", Georgia, serif',
  fontFamilyTitle: 'Palatino, "Palatino Linotype", "Book Antiqua", Georgia, serif',
  /* — Textures — */
  textureWood: UI_ASSETS.headerWood,
  textureDamask: UI_ASSETS.tabDamask,
} as const;

export type PartySheetTheme = typeof partySheetTheme;
