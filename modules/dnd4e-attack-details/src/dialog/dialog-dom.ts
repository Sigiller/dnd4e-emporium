/**
 * Reads and writes the markup of dnd4e's attack roll dialog (templates/chat/roll-dialog.hbs, dnd4e 0.9.3). The
 * dialog draws one `.multitarget-tab` per target, with fields named "<tab>.<bonus key>", and shows one of them;
 * the roll reads every tab's fields, shown or not.
 */
import { parseFieldName, type ModifierCheck, type TargetChoices } from "./target-tabs.js";

export interface DialogParts {
  /** The system's row with the target's name, the previous and next arrows and the shared-bonus toggle. */
  header: HTMLElement;
  /** One panel per target, in the order of the user's targets. */
  panels: HTMLElement[];
  /** The toggle between per-target and shared bonuses; the roll reads its value. */
  toggle: HTMLButtonElement | null;
}

/** The dialog's panels: one per target, or a single one without a target when the attack has none. */
export function targetPanels(form: HTMLElement): HTMLElement[] {
  return [...form.querySelectorAll<HTMLElement>(".multitarget-tab")];
}

/** The parts of an attack dialog with two or more targets; null for any other dialog. */
export function dialogParts(form: HTMLElement): DialogParts | null {
  const header = form.querySelector<HTMLElement>(".multitarget-np-flex");
  const panels = targetPanels(form);
  if (!header || panels.length < 2) return null;
  return { header, panels, toggle: form.querySelector<HTMLButtonElement>("#multibonus-toggle") };
}

const checkboxes = (panel: HTMLElement): HTMLInputElement[] => [...panel.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];

const defenceSelect = (panel: HTMLElement): HTMLSelectElement | null => panel.querySelector<HTMLSelectElement>("select.attackDef");

export function readChoices(panel: HTMLElement): TargetChoices {
  const modifiers: Record<string, ModifierCheck> = {};
  for (const box of checkboxes(panel)) {
    const field = parseFieldName(box.name);
    if (field) modifiers[field.key] = { checked: box.checked, locked: box.disabled };
  }
  return { modifiers, defence: defenceSelect(panel)?.value ?? null };
}

export function writeChoices(panel: HTMLElement, choices: TargetChoices): void {
  for (const box of checkboxes(panel)) {
    const field = parseFieldName(box.name);
    const check = field ? choices.modifiers[field.key] : undefined;
    if (check) box.checked = check.checked;
  }
  const select = defenceSelect(panel);
  if (select && choices.defence !== null) select.value = choices.defence;
}

/** Show the panel at `index` and hide the others, as the system's own arrows do. */
export function showPanel(panels: readonly HTMLElement[], index: number): void {
  panels.forEach((panel, position) => {
    panel.style.display = position === index ? "block" : "none";
  });
}

/** The system's own line for a panel's target, "Target: name", in the user's language; null when it has none. */
export function targetTitle(panel: HTMLElement): string | null {
  const title = panel.querySelector<HTMLElement>("[id^='targetName-']")?.textContent.trim();
  return title === undefined || title === "" ? null : title;
}

type SharedField = HTMLInputElement | HTMLSelectElement;

/** The fields that are not a target's own: the situational bonus, the number of d20s, the roll mode, the flavour. */
function sharedFields(form: HTMLElement): SharedField[] {
  return [...form.querySelectorAll<SharedField>("input[name], select[name]")].filter(
    (field) => !field.disabled && field.type !== "checkbox" && parseFieldName(field.name) === null
  );
}

/** What the user entered into the fields all targets share, by field name. */
export function readSharedFields(form: HTMLElement): Record<string, string> {
  return Object.fromEntries(sharedFields(form).map((field) => [field.name, field.value]));
}

export function writeSharedFields(form: HTMLElement, values: Readonly<Record<string, string>>): void {
  for (const field of sharedFields(form)) {
    const value = values[field.name];
    if (value !== undefined) field.value = value;
  }
}
