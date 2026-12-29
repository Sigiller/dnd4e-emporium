import type { AttackRollFlag } from "./types.js";

export type Outcome = "critical" | "hit" | "miss" | "immune";

export interface AttackOutcome {
  outcome: Outcome;
  /** Roll total minus the defence; null when the target is immune. */
  margin: number | null;
  /** Set when the d20 alone decided the result against the total: an automatic hit or an automatic miss. */
  auto: "natural20" | "natural1" | null;
}

/** The highest d20 face: the only result that hits automatically (Rules Compendium, "Automatic Hit"). */
const NATURAL_20 = 20;

/**
 * Outcome of an attack roll by the 4e rules:
 * - a natural 1 (the fumble range) always misses;
 * - a natural 20 always hits, and is a critical hit only if the total also reaches the defence;
 * - any other d20 result in the critical range is a critical hit only if the total reaches the defence;
 * - otherwise the roll hits when the total meets or beats the defence.
 *
 * Returns null when there is no defence to compare with (a roll without a target).
 */
export function computeOutcome(
  roll: Pick<AttackRollFlag, "defence" | "immune" | "natural" | "total" | "critRange" | "fumbleRange">
): AttackOutcome | null {
  if (roll.immune) return { outcome: "immune", margin: null, auto: null };
  if (!roll.defence) return null;

  const margin = roll.total - roll.defence.value;
  const reaches = margin >= 0;
  const natural = roll.natural;

  if (natural !== null && natural <= roll.fumbleRange) {
    return { outcome: "miss", margin, auto: reaches ? "natural1" : null };
  }
  if (natural !== null && natural >= NATURAL_20) {
    if (reaches) return { outcome: natural >= roll.critRange ? "critical" : "hit", margin, auto: null };
    return { outcome: "hit", margin, auto: "natural20" };
  }
  if (reaches) {
    return { outcome: natural !== null && natural >= roll.critRange ? "critical" : "hit", margin, auto: null };
  }
  return { outcome: "miss", margin, auto: null };
}

/** The system's hit states that mean the same thing as each of this module's outcomes. */
const SYSTEM_STATES: Record<Outcome, string[]> = {
  critical: ["critical"],
  hit: ["hit"],
  miss: ["miss", "fumble"],
  immune: ["immune"],
};

/**
 * Whether the system labelled the roll differently from the rules outcome (it calls every d20 result in the
 * critical range a critical hit, whatever the total). An empty state means its combat automation was off.
 */
export function differsFromSystem(outcome: Outcome, systemHitState: string): boolean {
  if (!systemHitState) return false;
  return !SYSTEM_STATES[outcome].includes(systemHitState);
}

/** A signed margin for display: "+5", "−2", "+0". */
export function formatSigned(value: number): string {
  return value < 0 ? `−${Math.abs(value)}` : `+${value}`;
}
