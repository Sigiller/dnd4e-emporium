# D&D 4e Status Effects Automation

A Foundry VTT v14 module for the [dnd4e](https://github.com/EndlesNights/dnd4eBeta) system. Statuses assigned from
the Token HUD get the system's effect automation: durations, attack and defence modifiers, ongoing damage and
regeneration.

- A duration row above the status palette in the Token HUD (Default, No duration, Save Ends, start or end of a
  turn, End of Encounter, End of Day). "Default" uses each status's default duration from the module settings.
- Numeric statuses (attack and defence up or down, ongoing damage, regeneration) carry a value: left-click adds the
  status or raises the value, right-click lowers it.
- Save-ends statuses expire on a successful saving throw; NPCs roll their saves automatically, player characters
  keep the save dialog.
- Module settings choose which statuses the palette shows and their default durations.

Requires the dnd4e system 0.9.2 or later.

## Install

Manifest URL:

```
https://github.com/Sigiller/dnd4e-emporium/releases/download/dnd4e-status-effects-automation-latest/module.json
```

## Development

This module lives in the [dnd4e-emporium](https://github.com/Sigiller/dnd4e-emporium) monorepo. Run `npm ci` at the
repository root, then from this folder:

```bash
npm run check      # lint + typecheck + tests + build
npm run dev        # rebuild dist/ on change
```

After a rebuild, hard-reload the Foundry tab: module scripts are cached by version. The manual test plan is in
[docs/qa-checklist.md](docs/qa-checklist.md).

## Releases

Bump `version` in `module.json` and `package.json` together, then push the tag
`dnd4e-status-effects-automation-vX.Y.Z`. The monorepo release workflow builds `module.zip` and `module.json` and
updates the manifest URL above.
