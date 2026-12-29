/**
 * Keeps dnd4e's attack roll dialog in step with the user's targets while it is open. The system draws one panel
 * per target when the dialog opens and, at the roll, pairs the panels with the targets of that moment by
 * position; a target added or removed in between leaves the two out of step. Here the dialog is redrawn for the
 * new targets, and what the user chose for the targets that stayed is put back.
 */
import { MODULE_ID } from "../constants.js";
import type { RollDialogArguments, RollDialogClassLike, RollDialogLike, RollDialogTargetData } from "../types/dnd4e.js";
import { readChoices, readSharedFields, targetPanels, writeChoices, writeSharedFields } from "./dialog-dom.js";
import { carryOver, clampTab, sameTargets, tabAfterChange, type TargetChoices } from "./target-tabs.js";

/** What the user entered into the dialog before it is redrawn. */
interface Entered {
  /** The token ids the panels stood for. */
  targets: string[];
  choices: TargetChoices[];
  shared: Record<string, string>;
}

/** The open attack dialogs, each with the token ids its panels stand for, in the panels' order. */
const open = new Map<RollDialogLike, string[]>();
/** What to put back into a dialog at its next render. */
const entered = new WeakMap<object, Entered>();
const timers = new WeakMap<object, ReturnType<typeof setTimeout>>();
const running = new WeakSet();
const changedMeanwhile = new WeakSet();

/** Several targets change in one go (a template, a selection rectangle); the dialog is redrawn once for them. */
const SETTLE_MS = 50;

/** The ids of the user's targets, in the order the system rolls against them. */
export function targetIds(): string[] {
  return Array.from(game.user?.targets ?? []).flatMap((token) => (token.id === null ? [] : [token.id]));
}

/**
 * The system builds the per-target data (which modifiers apply, what each is worth) inside `d20Roll`, right
 * before it opens the dialog. To get that data for the new targets the same call is made again, with the dialog's
 * opening swapped for a function that only takes what the dialog would be drawn from. `d20Roll` reaches that
 * point without waiting for anything, so the swap is undone before any other code runs.
 */
function targetDataForCurrentTargets(app: RollDialogLike, hasTargets: boolean): RollDialogTargetData | null {
  const config = app.rollConfig;
  const roll = dnd4e.helpers?.dice?.d20Roll;
  const dialogClass = (app as { constructor: unknown }).constructor as RollDialogClassLike;
  const openDialog = dialogClass.asPromise;
  if (!config || typeof roll !== "function" || typeof openDialog !== "function") return null;

  const parts = [...(config.parts ?? [])];
  if (parts.at(-1) === "@bonus") parts.pop();
  // An attack opened without a target has no defence to offer; with a target it is the power's own
  const defence = config.data?.item?.attack?.def;
  if (hasTargets && config.options && !config.options.attackedDef && defence) config.options.attackedDef = defence;

  let captured: RollDialogArguments | null = null;
  dialogClass.asPromise = (args) => {
    captured = args;
    return Promise.resolve(false);
  };
  try {
    roll(null, { ...config, parts, fastForward: false, event: {} }).catch((error: unknown) => {
      console.error(`${MODULE_ID} | could not read the targets' modifiers`, error);
    });
  } finally {
    dialogClass.asPromise = openDialog;
  }
  return (captured as RollDialogArguments | null)?.dialogData?.targetData ?? null;
}

async function follow(app: RollDialogLike): Promise<void> {
  const before = open.get(app);
  const form = app.element;
  const data = app.dialogData;
  if (!before || !form || !data || !app.render) return;
  const after = targetIds();
  if (sameTargets(before, after)) return;

  const targetData = targetDataForCurrentTargets(app, after.length > 0);
  if (!targetData) {
    console.warn(`${MODULE_ID} | the attack dialog could not follow the change of targets; close it and roll again`);
    return;
  }
  const panels = targetPanels(form);
  entered.set(app, { targets: before, choices: panels.map(readChoices), shared: readSharedFields(form) });
  data.targetData = targetData;
  if (app.rollConfig) app.rollConfig.targDataArray = targetData;
  // The system shows this tab when it redraws, and fails on a tab that is no longer there
  app.currentTab = tabAfterChange(before, clampTab(app.currentTab ?? 0, panels.length), after);
  await app.render();
}

async function run(app: RollDialogLike): Promise<void> {
  if (running.has(app)) {
    changedMeanwhile.add(app);
    return;
  }
  running.add(app);
  try {
    do {
      changedMeanwhile.delete(app);
      await follow(app);
    } while (changedMeanwhile.has(app));
  } catch (error) {
    console.error(`${MODULE_ID} | failed to redraw the attack dialog for the new targets`, error);
  } finally {
    running.delete(app);
  }
}

function schedule(app: RollDialogLike): void {
  clearTimeout(timers.get(app));
  timers.set(
    app,
    setTimeout(() => {
      void run(app);
    }, SETTLE_MS)
  );
}

/**
 * Call on every render of a roll dialog, before anything reads its fields: notes which tokens the panels stand
 * for and puts back what the user had entered before a redraw.
 */
export function trackDialog(app: RollDialogLike): void {
  const form = app.element;
  if (!form || !app.dialogData?.isAttackRoll || !app.rollConfig?.actor) return;
  const ids = targetIds();
  const panels = targetPanels(form);
  const before = entered.get(app);
  entered.delete(app);
  // One panel per target, and one empty panel when there is none; anything else is a dialog not known here
  if (panels.length !== Math.max(1, ids.length)) {
    open.delete(app);
    return;
  }
  open.set(app, ids);
  if (!before) return;
  carryOver(before.targets, ids).forEach((from, index) => {
    const panel = panels[index];
    const choices = from === null ? undefined : before.choices[from];
    if (panel && choices) writeChoices(panel, choices);
  });
  writeSharedFields(form, before.shared);
}

/** Whether an attack dialog is open on this client. */
export function attackDialogOpen(): boolean {
  return open.size > 0;
}

export function forgetDialog(app: RollDialogLike): void {
  clearTimeout(timers.get(app));
  open.delete(app);
}

/** Stop targeting a token; the dialogs follow as for any other change of the targets. */
export function releaseTarget(tokenId: string): void {
  canvas?.tokens?.setTargets([tokenId], { mode: "release" });
}

/** Redraw the open attack dialogs whenever this user's targets change. */
export function registerTargetSync(): void {
  Hooks.on("targetToken", (user) => {
    if (user.id !== game.user?.id) return;
    for (const app of open.keys()) schedule(app);
  });
}
