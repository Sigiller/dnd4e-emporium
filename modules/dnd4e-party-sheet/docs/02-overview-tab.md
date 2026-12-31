# Phase 2 — Overview tab

## Goal

Full **Overview** tab: party skills, languages, member summary cards. Stash tab remains placeholder until phase 3.

## Party members

Actors where an **active** non-GM user with role `PLAYER` or `TRUSTED` has ownership `OWNER` on a **Player Character**. Do not use `hasPlayerOwner`.

## Data layer (`src/party/party-data.ts`)

| UI | Source |
|----|--------|
| HP / surges | `system.attributes.hp`, `system.details.surges` |
| Subtitle | `details.race`, `class`, `paragon`, `epic` joined with `/` |
| Defences | `system.defences.ac/fort/ref/wil.value` |
| Senses | Icon tiles with tooltips, basic sight first: `system.senses.basic` (eye / light / light-off / blind core icons), then `system.senses.special` + `CONFIG.DND4E.senses`, `allAround`, `custom` |
| Effects | `actor.allApplicableEffects()` minus the race/class stat blocks (`effect-visibility.ts`: names matching "Race Stats" / "Class Stats"); senses + effects share one non-wrapping icon row sized from the card width (`iconRow.ts`: name keeps max(180px, 35%)), the rest behind a "+N" dropdown. Tooltip (`effect-tooltip.ts`, `data-tooltip-html`): the effect's description, else its source item's description (600-char excerpt), else the changes in words with formulas evaluated against the actor's roll data; source, duration and ongoing damage always |
| Trained skills | `system.skills` with `training >= 5` |
| Party skills | max `skill.total` per skill + winner names |
| Languages | `languages.spoken` / `script` unique sets + owner names |

**Party level:** `Math.floor(mean(details.level))`.

## Party skills UI

- **Compact:** badges `{label} {total}`, tooltip = all members tied for max
- **Detailed:** table rows = skills, columns = members

## Party languages UI

- Blocks **Spoken** and **Script**
- Tooltip lists character names per language

## Member card layout

1. Portrait 100×100 (fox `.image-frame` classes)
2. HP overlay bar: heart + current/max left; surges + medkit right
3. Name, race/class line
4. Defences | senses | effect icons (tooltip = effect name)
5. Trained skill badges (full skill labels)

## React tree

```
OverviewTab
  PartySkills (compact | detailed)
  PartyLanguages
  MemberCard × N
```

## Styles

- Root: `.application.dnd4e-party-sheet.fox4e`
- Reuse fox CSS variables where `fox-4e-styling` is present; system-ui fallback otherwise

## Live updates

`updateActor` on party members → re-render Party Sheet when open.

## Done criteria

- [ ] All party members listed with correct filter
- [ ] Skills + languages with tooltips
- [ ] Member cards match spec
- [ ] Stash tab visible as stub
