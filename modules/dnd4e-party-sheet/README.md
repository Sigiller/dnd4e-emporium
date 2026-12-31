# D&D 4e Party Sheet

Foundry VTT v14 module for the **dnd4e** system: party overview (skills, languages, member cards) and shared party stash.

## Install

Manifest URL:

```
https://github.com/Sigiller/dnd4e-emporium/releases/download/dnd4e-party-sheet-latest/module.json
```

## Setup

1. Enable the module on a **dnd4e** world.
2. Create an Actor folder named **Party** (or change **Party Folder Name** in module settings).
3. Click the scroll icon on that folder to open the Party Sheet.

Party members are Player Characters with an active **Player** or **Trusted Player** user at **Owner** ownership.

A hidden **Party Stash** NPC is created in the Party folder for shared inventory.

## Development

This module lives in the [dnd4e-emporium](https://github.com/Sigiller/dnd4e-emporium) monorepo. Run `npm ci` at the
repository root, then from this folder:

```bash
npm run check      # lint + typecheck + tests + system hook check + build
npm run dev        # rebuild dist/ on change
```

`npm run verify:system` (part of `check`) checks that the dnd4e system still has the sheet methods this module wraps.
It reads the system from `DND4E_SYSTEM_DIR`, by default `~/Foundry12/Data/systems/dnd4e`; the expected version is
`dnd4eSystem.version` in the monorepo's root `package.json`. After a rebuild, hard-reload the Foundry tab: module
scripts are cached by version.

## Releases

Bump `version` in `module.json` and `package.json` together, then push the tag `dnd4e-party-sheet-vX.Y.Z`. The
monorepo release workflow builds `module.zip` and `module.json` and updates the manifest URL above.

## Recommended modules

- [fox-4e-styling](https://github.com/EndlesNights/fox-4e-styling) — fonts and 4e sheet palette
