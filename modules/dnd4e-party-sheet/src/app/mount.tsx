import type { ReactNode } from "react";
import { ThemeProvider } from "styled-components";
import { GlobalStyles } from "../styles/GlobalStyles.js";
import { TooltipStyles } from "../styles/tooltipStyles.js";
import { FoxInventoryStyles } from "../styles/foxInventoryStyles.js";
import { partySheetTheme } from "../styles/theme.js";
import { PartySheetRoot, type PartySheetProps } from "./PartySheetRoot.js";

/** The Party Sheet's React content, with its theme and global styles. */
export function partySheetNode(props: PartySheetProps): ReactNode {
  return (
    <ThemeProvider theme={partySheetTheme}>
      <GlobalStyles />
      <TooltipStyles />
      <FoxInventoryStyles />
      <PartySheetRoot {...props} />
    </ThemeProvider>
  );
}
