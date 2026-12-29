# QA checklist — dnd4e-xp-award

Manual test plan for the module. Run it in a dnd4e world on Foundry v14 as a GM. Use the
world's **Testing Ground** scene for tokens and encounters; revert every test award from its
chat card and delete the test cards afterwards so the party's XP and chat log end unchanged.

Setup reminders

- After `npm run build`, hard-reload the client (module scripts are cached by version).
- Party recipients come from the **Party** actor folder. With dnd4e-party-sheet active its
  folder-name setting wins; otherwise the module's own **Party Folder Name** setting is used.
- "Party mode" below means **Individual XP Distribution** is off (the default).

Legend: `[ ]` not run · `[x]` pass · `[!]` fail (note the failure under the item)

## 1. Load and permissions

- [x] **L1** On a dnd4e world the console logs `dnd4e-xp-award | ready` and the module logs no errors or warnings.
- [x] **L2** `game.modules.get("dnd4e-xp-award").api.openXpAwardDialog` exists after `ready`.
- [x] **L3** GM: the Tokens toolbar shows an **Award XP** star button after the core tools.
- [x] **L4** Player: no Award XP button, and calling the API opens nothing.
- [ ] **L5** On a non-dnd4e world the module only warns and exposes no API or button.

## 2. Settings

- [x] **S1** Configure Settings lists three module settings: Show XP Dialog on Combat End (default on), Individual XP Distribution (default off), Party Folder Name (default `Party`).
- [ ] **S2** With dnd4e-party-sheet active, changing its folder name changes who receives XP; the module's own folder-name setting only applies when that module is inactive or its name is blank.

## 3. Party recipients

- [x] **P1** Recipients are actors of type **Player Character** placed directly in the Party folder (folder name matched case-insensitively). The dialog's member count matches.
- [x] **P2** PCs in sub-folders of Party (for example "Previous members", "Allies") are not recipients.
- [ ] **P3** NPCs placed in the Party folder are not recipients.
- [ ] **P4** With no Party folder, recipients are PCs owned by (or assigned to) a Player or Trusted user, including offline users.
- [ ] **P5** Auto mode with an empty party falls back to the PCs in the combat (polymorphed combatants resolve to their original actor).
- [x] **P6** Recipients are sorted by name.

## 4. Manual dialog

- [x] **M1** The toolbar button opens "Award Experience". A second open brings the existing window to front instead of opening a second one.
- [x] **M2** A fresh manual dialog shows no enemies, bonus 0, skill challenge unchecked, total 0, per-member input 0, and **Apply XP Reward** disabled.
- [x] **M3** Dragging a world actor from the sidebar onto the enemies zone adds a row with portrait, name, "Level X · type role" subtitle, count 1 and the actor's XP value.
- [x] **M4** Dragging an actor from a compendium adds a row without importing the actor.
- [x] **M5** Dropping an actor with the same name (case-insensitive) and XP as an existing row increments that row's count instead of adding a row.
- [x] **M6** Count accepts integers ≥ 1 and XP integers ≥ 0; both update the total. Editing a row's XP to match another row with the same name merges the rows.
- [x] **M7** The trash button removes a row and the total updates.
- [x] **M8** Bonus XP adds to the total; blank or negative input becomes 0.
- [x] **M9** Skill challenge: the checkbox enables the fields; level defaults to the floor of the mean party level; XP = complexity × monster XP for that level (1–5 and 1–30 are clamped); unchecking removes it from the total.
- [x] **M10** Total = Σ(count × XP) + bonus + skill challenge. Per member = floor(total ÷ member count).
- [x] **M11** Party mode: the per-member input follows the total while enemies/bonus change, but a manually typed value is what gets awarded.
- [x] **M12** Apply is disabled when the per-member XP is 0 or there are no recipients.
- [x] **M13** Apply adds the per-member XP to every recipient, closes the dialog, shows "XP awarded to N party member(s)." and posts a chat card.
- [x] **M14** The window grows and shrinks with its content (rows added/removed, skill challenge toggled) and stays resizable.
- [x] **M15** Closing the window and reopening it gives a fresh, empty dialog.

## 5. Auto mode (combat end)

- [x] **A1** Ending a started combat opens the dialog in auto mode on the GM client.
- [x] **A2** Enemies are the combatants whose token disposition is Hostile, defeated or alive, grouped by name + XP with a count; the token image is used as the portrait.
- [x] **A3** Friendly, neutral and secret combatants are not listed as enemies.
- [x] **A4** Recipients are the whole party, not only the PCs in the tracker.
- [x] **A5** Auto mode shows the computed per-member line; there is no manual per-member input.
- [x] **A6** With Show XP Dialog on Combat End off, ending combat opens nothing.
- [x] **A7** Deleting a combat that was never started opens nothing.
- [x] **A8** Player clients never get the dialog.

## 6. Chat card

- [x] **C1** Party mode card: title "Experience Awarded", a "{xp} XP per party member (N members)" line and "Total pool: X XP"; no recipient list.
- [ ] **C2** Individual mode card lists each recipient with portrait and "+X XP".
- [x] **C3** The revert button is visible to GMs only.
- [x] **C4** Revert asks for confirmation. Yes subtracts each recipient's stored XP (never below 0), retitles the card "(Reverted)", removes the button and shows "Reverted XP for N character(s)."; No changes nothing.
- [x] **C5** A reverted card cannot be reverted again.
- [x] **C6** The card and its revert button still work after a reload and from the chat popout.

## 7. Open sheets refresh (regression: lost XP)

- [x] **R1** With a recipient's character sheet open on the GM client, apply an award: the sheet's XP field shows the new value without reopening the sheet.
- [x] **R2** Then trigger a sheet form submit (change any field, or dispatch a `change` event on an input): the XP stays at the awarded value.
- [x] **R3** Same as R1/R2 on a player client that has the sheet open (needs a player login).
- [x] **R4** Revert also refreshes open sheets.

## 8. Robustness

- [ ] **X1** A recipient deleted between opening the dialog and Apply is skipped with a console warning; the others are still awarded.
- [ ] **X2** Two GM clients both get the auto-mode dialog; applying on one does not award twice unless the other GM also applies (known behaviour).
- [ ] **X3** Enemies with 0 XP give total 0 and keep Apply disabled.
- [ ] **X4** With many enemies the list scrolls instead of growing the window without limit.

## Run log

### 2026-11-05 — Scales of War, Foundry 14.367, dnd4e 0.9.3, module 0.3.0 (fix for the lost-XP bug, uncommitted)

Driven from Claude in Chrome as the GM user "User for Claude Agent" while the Gamemaster client was
also connected. Enemy drops were dispatched as Foundry drag events (real mouse drag-and-drop was not
exercised). Every award was reverted from its card and the test cards and Testing Ground tokens were
deleted afterwards; the party ended at its starting XP.

Passed: L1–L4, S1, P1, P2, P6, M1–M15, A1–A8, C1, C3 (both sides), C4, C5, C6 (reload; popout not
tried), R1–R4.

Not run: L5, S2, P3–P5, C2, X1–X4 (need an individual-XP world, a world without a Party folder, or
deliberate data damage).

Player-side pass (second session): the player user "Gigil" (owner of Nia) joined from a second Chrome
tab on `127.0.0.1:30000`, which keeps its cookies apart from the GM tab on `localhost:30000`.
L4: no Award XP tool in `ui.controls` or the toolbar DOM, and `api.openXpAwardDialog()` created no
window and no notification. A8: deleting a started Testing Ground combat opened the auto dialog on
the GM client only. C3: the player saw the card (title, per-member and pool lines) with no revert
button and no `.gm-only` element; after the GM's revert the player's card read "(Reverted)".

Regression evidence for R1/R2: with Nia's sheet open, a 7 XP award re-rendered the sheet to the new
value and a forced form submit sent that value back with no server write. As a negative control, a
direct `actor.update(..., { render: false })` left the sheet stale and the same forced submit wrote
the old value back, which is the bug the fix removes.

Regression evidence for R3 (cross-client, the real table situation): with Nia's sheet open on the
player client, a 70 XP award from the GM's manual dialog re-rendered the player's sheet to 52916
and a forced submit there caused no actor update (counted with an `updateActor` hook on the GM
client). Negative control: a GM `update(..., { render: false })` to 52917 left the player's sheet at
52916 and the forced submit wrote 52916 back (one update). The revert then refreshed the player's
sheet to 52846.

Notes

- S1 was verified through `game.settings`, not by opening the settings window.
- A2: the test monsters' token image equals their actor image, so the token-image preference was not
  distinguishable.
- Cosmetic: an empty enemies section shows the "Drag actors…" sentence twice (section hint and drop zone).
- X2 is real: deleting the test combat opened the auto-mode dialog on the Gamemaster client as well.
- Core, not module: deleting a combat logs `CombatTracker._onRender` "Cannot use 'in' operator to
  search for 'turn' in undefined" on connected clients (seen on the GM client with the module dialog
  off, and on the player client). The dnd4e system also logs a compendium-configure permission error
  when a player joins.
- Player sessions: users without a password join by name only. "Gigil" was logged out afterwards.
