# Phase 3 — Stash tab

## Goal

**Stash** tab: 200px party overview sidebar + shared stash inventory (like PC inventory, no equip, no max load). Players can drag items in/out.

## Stash actor

- Type: `NPC`, `flags.dnd4e-party-sheet.isStash = true`
- Items embedded on actor; containers via `system.container`
- Ownership: GM owner; party players get LIMITED or OWNER per setting

## Wealth & load

**GP:** `sum(currency[k] * CONFIG.DND4E.currencyConversion[k].gp)` (same as `dnd4eProvider.getTotalGP`).

**Party Total:** all member currency + stash actor currency (coins only in v1).

**Stash load:** sum of `item.totalWeight` on stash (no encumbrance cap UI).

**Member card:** per-actor GP + `encumbrance.value` / `encumbrance.max`.

## Layout

```
StashTab
  PartyOverviewSidebar (200px)
    TotalCard
    MemberWealthCard × N
  PartyStashInventory
```

## Inventory

- `prepareInventorySections(stashActor)` — mirror dnd4e inventory types (weapon, equipment, consumable, tool, backpack, loot)
- React list modeled on `inventory.hbs`
- Hide equip toggle and max load header
- `DragDrop` on list: drop Item from any actor → `Item.createDocuments` on stash + delete from source if permitted
- Drag out: drop on actor sheet / directory handled by Foundry target

## Permissions

Editable if user can edit stash actor (party member + stash ownership).

## Hooks

Refresh on `updateItem` / `updateActor` / `deleteItem` affecting stash or party members.

## Done criteria

- [ ] Sidebar 200px with Party Total + member wealth/load
- [ ] Shared inventory with drag-drop for players
- [ ] No equip button; no MAX LOAD display
- [ ] Party Total includes member + stash currency
