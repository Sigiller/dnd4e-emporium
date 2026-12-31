import { fox4eTokens } from "@sigiller/foundry-kit/styles/fox4e";

export const xpAwardTheme = { ...fox4eTokens } as const;

export type XpAwardTheme = typeof xpAwardTheme;
