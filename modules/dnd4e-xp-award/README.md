# D&D 4e XP Award

Foundry VTT **14** module for **dnd4e**: award experience after combat or manually — enemy XP pool, optional skill challenge, bonus XP, and party distribution with a chat log card (revert supported).

Repository: https://github.com/Sigiller/dnd4e-xp-award

## Install

Manifest URL:

```
https://github.com/Sigiller/dnd4e-emporium/releases/download/dnd4e-xp-award-latest/module.json
```

## Setup

1. Enable the module on a **dnd4e** world (GM only for awarding XP).
2. **Auto mode:** end combat — the XP dialog opens for the GM when **Show XP Dialog on Combat End** is enabled. Enemies come from the combat; **recipients are the full party** (not only combatants on the tracker).
3. **Manual mode:** use the **Award XP** scene control (tokens toolbar).
4. Party recipients come from the **Party** actor folder (same name as [dnd4e-party-sheet](https://github.com/Sigiller/dnd4e-party-sheet) when that module is active, or **Party Folder Name** in settings).

Drag actors from the sidebar or compendiums into the enemy list. Identical monsters (same name and per-monster XP) are grouped with a count multiplier.

## Development

This module lives in the [dnd4e-emporium](https://github.com/Sigiller/dnd4e-emporium) monorepo. Run `npm ci` at the
repository root, then from this folder:

```bash
npm run check      # lint + typecheck + tests + build
npm run dev        # rebuild dist/ on change
```

## Releases

Bump `version` in `module.json` and `package.json` together, then push the tag `dnd4e-xp-award-vX.Y.Z`. The
monorepo release workflow builds `module.zip` and `module.json` and updates the manifest URL above.

## Recommended modules

- [fox-4e-styling](https://github.com/EndlesNights/fox-4e-styling) — fonts and 4e sheet palette
- [dnd4e-party-sheet](https://github.com/Sigiller/dnd4e-party-sheet) — shared Party folder and party level for skill challenges
