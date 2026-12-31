import type { ReactNode } from "react";
import { ThemeProvider } from "styled-components";
import { statusEffectsTheme } from "../styles/theme.js";
import { StatusSettingsWindowStyles } from "./StatusSettings.styles.js";
import { StatusSettingsRoot, type StatusSettingsProps } from "./StatusSettingsRoot.js";

/** The status settings window's React content, with its theme and window styles. */
export function statusSettingsNode(props: StatusSettingsProps): ReactNode {
  return (
    <ThemeProvider theme={statusEffectsTheme}>
      <StatusSettingsWindowStyles />
      <StatusSettingsRoot {...props} />
    </ThemeProvider>
  );
}
