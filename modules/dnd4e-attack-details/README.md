# D&D 4e Attack Details

A Foundry VTT v14 module for the [dnd4e](https://github.com/EndlesNights/dnd4eBeta) system. It adds pf2e-style
details to attack roll cards:

- **Result with a margin** — `Result: Hit by +5`, `Miss by −2`, `Critical Hit by +13`, by the 4e rules (a natural 20
  always hits but is a critical hit only if the total reaches the defence; a natural 1 always misses).
- **The defence attacked** — `(AC 24)` next to the target, with the unadjusted value struck through when effects or
  cover-like adjustments changed it for this attack.
- **Keywords** — the power's keywords as its sheet lists them: effect types, power sources and custom keywords,
  then the damage types (other than plain physical damage), each in the colour of its type.
- **Modifiers** — click a roll to see what it was made of, in place of the system's `@wepAttack + @powerMod`
  line: ability, half level, proficiency, enhancement, effect bonuses, combat advantage and other common attack
  bonuses. Hovering a modifier marks its number in the formula.
- **A plain formula** — `1d20 + 3 + 3 + 7` in place of the system's `1d20 + (3 + (3)) + 7 + 0`: no brackets that
  change nothing, no empty dialog bonus.

Damage roll cards are drawn the way pf2e draws a damage roll:

- **Damage by type in the formula** — the terms of each damage type share a tinted block that ends with the type's
  icon, the blocks joined by `+`: `1d8 + 7 + 3 [psychic]` + `1d6 [fire]`. The formula is plain: no damage type
  tags, no brackets that change nothing, no empty dialog bonus. A term without a type goes with the typed term
  before it, as the system spreads such damage over the typed terms when it applies the roll.
- **Damage by type under the total** — `(19 [psychic] + 2 [fire])`, when the roll deals damage of more than one
  type. The split is the system's own: untyped damage is spread over the typed terms.
- **Critical hit or miss** — `Damage: Critical Hit`, `Damage: Miss`, when the roll used the power's critical or
  miss formula.
- **Modifiers** — click the roll to see what it was made of: damage dice, ability, enhancement, the weapon's
  critical dice, secondary and extra damage, effect bonuses, the bonus typed into the roll dialog. Hovering a
  modifier marks its number or dice in the formula.

The power's keywords are not repeated on the damage card.

The module also repairs a fault of the system on the way: a critical roll whose formula holds a damage type tag of
its own (the weapon's critical dice) loses its damage type and is applied as physical damage. When such a roll is
made, the module gives its terms the type back, so *Apply Damage* uses the right resistances and vulnerabilities.
Rolls made before the module was enabled are not changed.

In the attack roll dialog, an attack with two or more targets gets **a tab per target** in place of the system's
row with arrows:

- Each tab shows the token's portrait and what the target's ticked modifiers add up to (`+2`, `−5`), with the full
  name as its tooltip. The line under the tabs names the active target, so the tabs and the fields keep their places
  when another target is chosen.
- The modifiers and the defence under the tabs belong to the active target. The system already rolled each target
  with its own modifiers; the dialog showed only the first target's, with the others behind the arrows.
- The button next to the tabs copies the active target's modifiers and defence to all targets. A checkbox the
  system fixed (Charge on a charge attack) is left as it is.
- The small cross on the corner of the active target's tab removes that target from the attack.
- Pointing at a tab marks the token on the canvas.

The fields stay the system's own, so the roll is made as before. The *Situational Bonus* field is still shared by
all targets. The tabs keep the dialog in the system's per-target mode; turn the setting off to get the system's
row and its shared-bonus toggle back.

The dialog **follows the user's targets** while it is open, with or without the tabs: a token targeted on the
canvas gets a panel (and a tab), a token no longer targeted loses it. What was entered for the targets that stay,
and in the shared fields, is kept. The system pairs the dialog's panels with the targets by position at the
moment of the roll, so without this a change of targets behind an open dialog gave the modifiers to the wrong
targets.

**Area templates.** The template the system places for a burst, a blast or a wall (*Place Measured Template*):

- **targets the creatures standing in it.** By default the power's *Target* line decides whom: a line naming
  enemies or allies targets that side, any other line ("each creature in burst") everyone. The user of a close
  power is left out unless the line names it ("you and each ally"). Dead creatures, tokens without an actor and
  tokens the user cannot see are left out. With nobody in the area the user's targets are cleared. An aura does
  not change the targets. A power with its own *Auto Target* mode (and *Include Self* box) is targeted by that
  mode, whatever the setting says. The module does this in place of the system's own targeting, which in dnd4e
  0.9.3 also replaces the GM's targets when a player places a template, targets tokens hidden from the user,
  fails on a token without an actor, and keeps the old targets when the area is empty.
- **opens the power's attack dialog** when it targeted somebody and the power has an attack roll, so the attack
  button on the card needs no click (also for a consumable used up by this very use). With nobody in the area a notification says so and no dialog opens. No
  dialog either when an attack dialog is open already (it follows the new targets), or when the power is used
  with fast-forward: the system then rolls the attack itself.
- **is deleted after the power's attack or damage roll**, on the client of the user who placed it. Templates of
  zones, conjurations, auras, walls and sustained powers stay, and so does a template whose region was given a
  behaviour. A power that rolls neither an attack nor damage keeps its template; an attack rolled without a
  target does too, until the damage roll.

**Undo of a hit point change.** With the 4e Compendium module's *HP Messages* setting on, every change of a
creature's hit points or temporary hit points is reported in chat ("Orana −20 HP"). The GM sees an undo button on
such a message. It takes the change back from the creature's current values, so what happened to the creature
since then stays: undoing 20 damage gives 20 hit points back, up to the maximum, and undoing temporary hit points
does not go below zero. The message is then struck through and marked "Undone" for everyone; the undo itself
posts no message. To undo several changes of one creature, go from the newest to the oldest: with the stop at
the maximum, another order can end on other numbers. Only messages created while this module is active have the button, and the module must be
active on the client that made the change.

The data is captured from the system's own hooks when the attack or damage is rolled and stored on the chat
message, so messages rolled before the module was enabled keep the system's plain card. Healing rolls are left as
the system draws them.

## Settings

| Setting | Scope | Default |
| --- | --- | --- |
| Show the target's defence | world | GM only |
| Show the margin of the roll | world | Everyone |
| Show monsters' modifiers to players | world | on |
| Show keywords | client | on |
| Show modifiers | client | on |
| Target tabs in the attack dialog | client | on |
| Area templates target creatures | world | As the power's Target line says |
| Remove area templates after the roll | world | on |
| Open the attack dialog after a template | client | on |

The defence and the margin each go to nobody, the GM only, the GM plus players for targets a player owns, or
everyone. Whoever sees the margin and the roll total can work out the defence. A detail the GM sees and players
do not has a dotted outline; a detail everyone sees has none.

## Development

This module lives in the [dnd4e-emporium](https://github.com/Sigiller/dnd4e-emporium) monorepo. Run `npm ci` at the
repository root, then from this folder:

```bash
npm run check      # lint + typecheck + tests + build
npm run dev        # rebuild dist/ on change
```

After a rebuild, hard-reload the Foundry tab: module scripts are cached by version.

## Releases

Manifest URL: `https://github.com/Sigiller/dnd4e-emporium/releases/download/dnd4e-attack-details-latest/module.json`

Bump `version` in `module.json` and `package.json` together, then push the tag `dnd4e-attack-details-vX.Y.Z`. The
monorepo release workflow builds `module.zip` and `module.json` and updates the manifest URL above.
