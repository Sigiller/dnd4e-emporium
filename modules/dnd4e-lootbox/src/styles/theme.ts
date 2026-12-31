import { fox4eTokens } from "@sigiller/foundry-kit/styles/fox4e";

export const lootboxTheme = {
  ...fox4eTokens,
  colourLoss: "#8b1e1e",
  colourMarket: "#6b5620",
  colourSell: "#1f6b2a",
  colourCommon: "#5b5b5b",
  colourUncommon: "#1f6b2a",
  colourRare: "#1d4f91",
} as const;

export type LootboxTheme = typeof lootboxTheme;
