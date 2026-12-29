// @ts-check
import { moduleEslintConfig } from "@sigiller/foundry-kit/eslint";

export default moduleEslintConfig({
  dirname: import.meta.dirname,
  testFiles: ["tests/**/*.ts", "scripts/**/*.ts"],
});
