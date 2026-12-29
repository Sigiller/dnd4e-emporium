# Release 0.3.1 — prepared 2026-11-05

Patch release. Fixes the intermittently lost party XP award.

Working tree (uncommitted): `src/xp/actor-xp.ts`, `tests/actor-xp.test.ts`, `module.json`,
`package.json`, `package-lock.json` (version 0.3.0 → 0.3.1). `docs/` is gitignored, so this file
and `qa-checklist.md` stay local.

## Commit message

```
Fix XP awards lost to stale open character sheets; release 0.3.1

Awards were written with render:false, so open character sheets on every client kept the old XP.
The dnd4e sheet submits its whole form on change, and the next edit on such a sheet wrote the old
XP back, silently reverting the award for that character. Let the update re-render sheets as usual.

Verified in-world on Foundry 14.367 / dnd4e 0.9.3: an award now refreshes open sheets on GM and
player clients, and a forced sheet submit afterwards produces no write.
```

## Release notes (GitHub release body)

```
## Fixed

- Party XP awards could be silently lost for a character whose sheet was open on any client.
  The award was written without re-rendering sheets, and the next change on that sheet wrote the
  old XP back. Awards (and reverts) now refresh open character sheets, so the value sticks.

Verified on Foundry VTT 14.367 with dnd4e 0.9.3.
```

## Steps (run yourself)

1. Review the diff, then commit the five files above with the message.
2. `git tag v0.3.1` on that commit (the Release workflow checks the tag against `module.json`).
3. `git push origin main --follow-tags` — the tag push builds `module.zip` + `module.json` and
   publishes the GitHub release; paste the notes above into the release body if the generated
   notes are not enough.
4. Relaunch any running world so it picks up the new `dist/main.js` (hard-reload clients).
