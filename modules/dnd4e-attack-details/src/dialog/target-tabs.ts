/**
 * Pure logic of the target tabs in dnd4e's attack roll dialog: what each target's ticked modifiers add up to,
 * and how one target's choices are copied to the others.
 */

/** One checkbox of a target's "Conditional Attack Modifiers". */
export interface ModifierCheck {
  checked: boolean;
  /** A checkbox the system fixed (a charge attack keeps Charge ticked); it is never changed. */
  locked: boolean;
}

/** What the dialog holds for one target. */
export interface TargetChoices {
  /** By common attack bonus key ("comAdv", "cover", ...). */
  modifiers: Record<string, ModifierCheck>;
  /** The defence attacked ("ac", "ref", ...); null when the dialog has no such field. */
  defence: string | null;
}

/** The tab and bonus key in the name of a dialog field: "2.comAdv" → tab 2, key "comAdv". */
export function parseFieldName(name: string): { tab: number; key: string } | null {
  const match = /^(\d+)\.(.+)$/.exec(name);
  if (!match) return null;
  const [, tab = "", key = ""] = match;
  return { tab: Number(tab), key };
}

/**
 * The sum of a target's ticked modifiers. `values` holds what each bonus is worth for this attacker; a bonus
 * without a finite number there (a formula, a missing entry) counts as 0.
 */
export function targetTotal(choices: TargetChoices, values: Readonly<Record<string, unknown>>): number {
  let total = 0;
  for (const [key, check] of Object.entries(choices.modifiers)) {
    if (!check.checked) continue;
    const value = Number(values[key]);
    if (Number.isFinite(value)) total += value;
  }
  return total;
}

/** A total for display: "+2", "−5", and "0" without a sign. */
export function formatTotal(total: number): string {
  if (total === 0) return "0";
  return total < 0 ? `\u2212${String(Math.abs(total))}` : `+${String(total)}`;
}

/**
 * Copy the choices of the target at `from` to every target: the defence and each modifier the other target also
 * has. A locked checkbox keeps its own state. Returns new choices; an index out of range changes nothing.
 */
export function applyToAll(targets: readonly TargetChoices[], from: number): TargetChoices[] {
  const source = targets[from];
  if (!source) return targets.map((target) => ({ ...target }));
  return targets.map((target, index) => {
    if (index === from) return { ...target };
    const modifiers: Record<string, ModifierCheck> = {};
    for (const [key, check] of Object.entries(target.modifiers)) {
      const wanted = source.modifiers[key];
      modifiers[key] = wanted && !check.locked ? { ...check, checked: wanted.checked } : { ...check };
    }
    return { modifiers, defence: target.defence === null ? null : (source.defence ?? target.defence) };
  });
}

/** The tab to show: `wanted` kept inside the range of `count` tabs, 0 when it is not a whole number. */
export function clampTab(wanted: number, count: number): number {
  if (!Number.isInteger(wanted) || count <= 0) return 0;
  return Math.min(Math.max(wanted, 0), count - 1);
}

/**
 * Where each target of a redrawn dialog takes its choices from: the position the same token had before, or null
 * for a token that was not a target then. `before` and `after` hold token ids in the order of the dialog's tabs.
 */
export function carryOver(before: readonly string[], after: readonly string[]): (number | null)[] {
  return after.map((id) => {
    const index = before.indexOf(id);
    return index === -1 ? null : index;
  });
}

/**
 * The tab to show after the targets changed: the target shown before when it is still one, otherwise the tab at
 * the same position, so that removing a target shows its neighbour.
 */
export function tabAfterChange(before: readonly string[], shown: number, after: readonly string[]): number {
  const id = before[shown];
  const kept = id === undefined ? -1 : after.indexOf(id);
  return kept === -1 ? clampTab(shown, after.length) : kept;
}

/** Whether two lists of token ids name the same targets in the same order. */
export function sameTargets(before: readonly string[], after: readonly string[]): boolean {
  return before.length === after.length && before.every((id, index) => id === after[index]);
}
