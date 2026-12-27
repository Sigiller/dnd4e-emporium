import "styled-components";
import type { AttackDetailsTheme } from "./theme.js";

declare module "styled-components" {
  export interface DefaultTheme extends AttackDetailsTheme {}
}
