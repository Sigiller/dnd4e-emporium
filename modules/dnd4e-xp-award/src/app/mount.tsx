import type { ReactNode } from "react";
import { ThemeProvider } from "styled-components";
import { GlobalStyles } from "../styles/GlobalStyles.js";
import { xpAwardTheme } from "../styles/theme.js";
import { XpAwardRoot, type XpAwardProps } from "./XpAwardRoot.js";

/** The XP Award window's React content, with its theme and global styles. */
export function xpAwardNode(props: XpAwardProps): ReactNode {
  return (
    <ThemeProvider theme={xpAwardTheme}>
      <GlobalStyles />
      <XpAwardRoot {...props} />
    </ThemeProvider>
  );
}
