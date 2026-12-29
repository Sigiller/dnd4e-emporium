import type { ColourScheme } from "./theme.js";

/** Text lighter than this (relative luminance, 0–1) is light text, which sits on a dark card. */
const LIGHT_TEXT_LUMINANCE = 0.4;

/** The red, green and blue channels (0–255) of a computed CSS colour; null for a notation this does not read. */
export function parseColour(colour: string): [number, number, number] | null {
  const match = /^(rgba?|color)\((.*)\)$/.exec(colour.trim());
  if (!match) return null;
  const [, notation = "", body = ""] = match;
  // Drop the alpha channel of the modern notation ("r g b / a"); the legacy one lists it fourth
  const parts = (body.split("/")[0] ?? "").split(/[\s,]+/).filter(Boolean);
  const isSrgb = notation === "color";
  if (isSrgb && parts.shift() !== "srgb") return null;
  const channels = parts.slice(0, 3).map((part) => Number(part) * (isSrgb ? 255 : 1));
  if (channels.length !== 3 || channels.some((channel) => !Number.isFinite(channel))) return null;
  return channels as [number, number, number];
}

/** WCAG relative luminance of a colour with channels 0–255. */
export function luminance(colour: readonly [number, number, number]): number {
  const [r = 0, g = 0, b = 0] = colour.map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * The colour scheme of a chat card, told by the computed colour of its text: light text means a dark card. The
 * chat theme alone does not say it: a styling module can draw light cards in the dark theme (Fox Burble does).
 * Null when the colour cannot be read; the card then keeps the light scheme.
 */
export function schemeForTextColour(colour: string): ColourScheme | null {
  const channels = parseColour(colour);
  if (!channels) return null;
  return luminance(channels) > LIGHT_TEXT_LUMINANCE ? "dark" : "light";
}
