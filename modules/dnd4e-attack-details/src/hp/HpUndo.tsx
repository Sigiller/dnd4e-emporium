import { useState } from "react";
import { Corner, Note, UndoButton } from "./HpUndo.styles.js";

export interface HpUndoLabels {
  undo: string;
  reverted: string;
}

interface HpUndoProps {
  /** The change was undone; everyone sees the note. */
  reverted: boolean;
  labels: HpUndoLabels;
  /** Undoes the change; absent for a user who may not (anyone but the GM). */
  onUndo?: () => Promise<void>;
}

/** What this module adds to a hit point message: the GM's undo button, or the note that the change was undone. */
export function HpUndo({ reverted, labels, onUndo }: HpUndoProps) {
  const [busy, setBusy] = useState(false);
  if (reverted) {
    return (
      <Corner>
        <Note>{labels.reverted}</Note>
      </Corner>
    );
  }
  if (!onUndo) return null;
  const undo = (): void => {
    setBusy(true);
    void onUndo().finally(() => {
      setBusy(false);
    });
  };
  return (
    <Corner>
      {/* The dotted outline marks what only the GM sees, as on the attack card */}
      <UndoButton type="button" aria-label={labels.undo} data-tooltip={labels.undo} disabled={busy} onClick={undo}>
        <i className="fa-solid fa-rotate-left" aria-hidden="true" />
      </UndoButton>
    </Corner>
  );
}
