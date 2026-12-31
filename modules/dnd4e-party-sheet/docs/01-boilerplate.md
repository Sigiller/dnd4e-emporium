# Phase 1 — Boilerplate

## Goal

Working Foundry v13 module for **dnd4e**: install via GitHub `releases/latest`, open Party Sheet from Actor folder, stash NPC lifecycle, CI build.

## Repository layout

```
dnd4e-party-sheet/
  src/main.ts
  src/constants.ts
  src/settings.ts
  src/folder/party-folder.ts
  src/party/party-store.ts
  src/app/PartySheetApp.ts
  src/app/mount.tsx
  src/styles/party-sheet.scss
  dist/                 # Vite output (shipped in release)
  lang/en.json
  module.json
  package.json
  vite.config.ts
  tsconfig.json
  .github/workflows/release.yml
  docs/                 # gitignored
```

## Vite + React + TypeScript

- Entry: `src/main.ts`
- Bundle React inside `dist/main.js`; do not bundle Foundry globals (`game`, `Hooks`, `CONFIG`, `CONST`, `foundry`)
- `module.json`: `esmodules: ["dist/main.js"]`, `styles: [{ "src": "dist/main.css" }]`
- Source manifest URLs: `releases/latest/download/module.json` and `module.zip`

## Release workflow

1. Tag `vX.Y.Z` must match `module.json` / `package.json` version
2. `npm ci && npm run build`
3. rsync to `staging/dnd4e-party-sheet/` (include `dist/`, exclude `src/`, `node_modules`, `docs/`, tests)
4. Inject per-tag `manifest` / `download` with `jq`
5. Upload `module.zip` + `module.json`

## Foundry hooks

| Hook | Action |
|------|--------|
| `init` | Settings, register `PartySheetApp` |
| `ready` | Expose `game.modules.get(id).api.openPartySheet` |
| `renderActorDirectory` | Party folder sheet icon (all users) |
| `updateActor` / `updateItem` / `deleteItem` | Refresh open Party Sheet (debounced) |
| `updateFolder` | Re-bind folder if renamed |

## Party folder binding

- Setting `partyFolderName` (default `"Party"`)
- Metadata on `folder.flags.dnd4e-party-sheet`: `emblem`, `displayName`, `stashActorId`
- First open: create **Party Stash** NPC in that folder (`flags.dnd4e-party-sheet.isStash`)

## Settings (world)

- `partyFolderName` — string
- `stashActorOwnership` — `LIMITED` | `OWNER` for non-GM users on stash actor

## PartySheetApp (phase 1 shell)

- `ApplicationV2` + React root
- Header: emblem (FilePicker), editable party name, party level (read-only)
- Tabs: Overview / Stash (placeholders until phases 2–3)

## Done criteria

- [ ] Module loads on dnd4e v13
- [ ] Sheet icon on Party folder for GM and players
- [ ] Stash actor created once and persisted in folder flags
- [ ] `npm run build` succeeds; release workflow documented in README
