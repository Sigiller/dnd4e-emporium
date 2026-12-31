import type { ReactNode } from "react";
import { ThemeProvider } from "styled-components";
import { GlobalStyles } from "../styles/GlobalStyles.js";
import { lootboxTheme } from "../styles/theme.js";
import { LootboxSettingsRoot, type LootboxSettingsProps } from "./LootboxSettingsRoot.js";

/** The Lootbox Numbers window's React content, with its theme and global styles. */
export function lootboxSettingsNode(props: LootboxSettingsProps): ReactNode {
  return (
    <ThemeProvider theme={lootboxTheme}>
      <GlobalStyles />
      <LootboxSettingsRoot {...props} />
    </ThemeProvider>
  );
}
