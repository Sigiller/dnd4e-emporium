import type { ReactNode } from "react";
import { ThemeProvider } from "styled-components";
import { GlobalStyles } from "../styles/GlobalStyles.js";
import { lootboxTheme } from "../styles/theme.js";
import { LootboxRoot, type LootboxProps } from "./LootboxRoot.js";

/** The Lootbox window's React content, with its theme and global styles. */
export function lootboxNode(props: LootboxProps): ReactNode {
  return (
    <ThemeProvider theme={lootboxTheme}>
      <GlobalStyles />
      <LootboxRoot {...props} />
    </ThemeProvider>
  );
}
