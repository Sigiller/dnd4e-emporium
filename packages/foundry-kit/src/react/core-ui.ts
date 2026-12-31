import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

/**
 * Renders `node` (usually styled-components `createGlobalStyle` rules) once for the whole session,
 * from a hidden host of its own at the end of `<body>`. A second call with the same `className`
 * keeps the first host and renders nothing.
 */
export function mountGlobalStyles(node: ReactNode, className: string): HTMLElement {
  const existing = document.body.querySelector<HTMLElement>(`:scope > .${className}`);
  if (existing) return existing;
  const host = document.createElement("div");
  host.className = className;
  host.hidden = true;
  document.body.append(host);
  createRoot(host).render(node);
  return host;
}
