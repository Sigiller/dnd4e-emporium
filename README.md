# dnd4e-emporium

Sigiller's Foundry VTT modules for the [dnd4e](https://github.com/EndlesNights/dnd4eBeta) system, in one repository. Each module is released on its own.

## Install a module in Foundry

Use the module's manifest URL in Setup → Add-on Modules → Install Module:

```
https://github.com/Sigiller/dnd4e-emporium/releases/download/<module-id>-latest/module.json
```

## Layout

| Path | What |
|---|---|
| `modules/<module-id>/` | A Foundry module: `module.json`, `src/`, `tests/`, `lang/`, `docs/` |
| `packages/foundry-kit/` | `@sigiller/foundry-kit`: shared build configs and code, bundled into each module (not a module in the world) |
| `scripts/stage-module.sh` | Stages the files of a module's release zip |
| `scripts/link-modules.sh` | Links `modules/<module-id>` into the local Foundry data folder |

## Development

```bash
npm install                                  # once, at the repo root
npm run dev -w modules/<module-id>           # watch build into modules/<module-id>/dist
npm run check -w modules/<module-id>         # lint, typecheck, test, build one module
npm run check                                # all packages
```

Locally Foundry loads each module through a symlink, `~/Foundry12/Data/modules/<module-id>` → `modules/<module-id>`:

```bash
scripts/link-modules.sh <module-id>          # with the world stopped; relaunch it afterwards
```

The source `module.json` has no `manifest` or `download`: the release workflow adds them. With them, Foundry's Setup "Update" would replace the symlink with a downloaded copy.

## Release

1. Bump `version` in `modules/<module-id>/module.json` and `package.json`.
2. `npm run build -w modules/<module-id> && scripts/stage-module.sh <module-id>` and look at the staged files.
3. Tag `<module-id>-vX.Y.Z` and push the tag.

`.github/workflows/release.yml` checks the tag against `module.json`, runs the module's checks, publishes release `<module-id>-vX.Y.Z` with `module.zip` and `module.json`, and replaces `module.json` in the service release `<module-id>-latest`, which the manifest URL points at.
