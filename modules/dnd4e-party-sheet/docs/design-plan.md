# Design Plan — Party Sheet UI v2

Основано на [`design-discovery.md`](design-discovery.md) (v2, с комментариями автора).

**Главные сдвиги от v1:**
- Dark theme **по умолчанию**; light fox-like — через настройку.
- fox-4e — **только цвета/шрифты**, не layout inventory/tabs.
- Панели с **мягкой подложкой** (не яркий white-on-gradient).
- Read-only режим и Penpot board — **убраны**.

---

## 1. Information Architecture

Без изменений структуры:

```
PartySheet (920×720 min)
├── PartyHeader
├── SheetTabs (Overview | Stash)
└── SheetBody [scroll]
    ├── OverviewTabPanel
    │   ├── OverviewSubSection (Skills | Languages sub-tabs + panel)
    │   └── MembersSection (MemberCard × N)
    └── StashTabPanel [row]
        ├── PartyOverviewSidebar 200px
        └── StashMain (Currency + Inventory)
```

**Scroll:** весь tab content; header + main tabs внутри column sheet (sticky — v2).

---

## 2. Theme System

### 2.1 Режимы

| Mode | Default | Activation |
|------|---------|------------|
| **dark** | yes | `game.settings` world, key `sheetTheme: "dark"` |
| **light** | no | `"light"` в настройках модуля |

При смене setting — remount / `ThemeProvider` с новым token set. Класс на root: `party-theme-dark` | `party-theme-light`.

### 2.2 Shared tokens (оба режима)

| Token | Value |
|-------|-------|
| `colourPcHead` | `#193D5E` |
| `spacingGutter` | `12px` |
| `spacingCardPad` | `16px` |
| `spacingBadgeGap` | `8px` |
| `radiusPanel` | `6px` |
| `radiusCard` | `8px` |
| `radiusBadge` | `4px` |
| `radiusControl` | `3px` |
| `fontFamily` | DragonBodySans, system-ui |

### 2.3 Dark theme (default)

| Token | Value | Usage |
|-------|-------|--------|
| `backgroundSheet` | `#1E2430` | Sheet body gradient base |
| `backgroundSheetGradient` | `#1E2430 → #252B38` | SheetInner |
| `backgroundPanel` | `#2C3340` | Cards, sub-content, sidebar |
| `backgroundPanelRaised` | `#343C4A` | Active tab, hover surfaces |
| `backgroundMuted` | `#3A4454` | Badges, wealth inner, currency bar |
| `borderMuted` | `#4A5568` | Panel/card borders |
| `colourTextOnLight` | `#E8E6E1` | Primary text on panels |
| `colourTextInside` | `#A8B0BC` | Secondary text |
| `colourHeading` | `#D9C676` | Section titles (vitalsGold — readable on dark) |
| `colourAccentOnLight` | `#C4B070` | Language group labels |
| `shadowCard` | `0 2px 12px rgba(0,0,0,0.35)` | Cards |
| `colourLootRow` | `#5B1E34` | Loot item expanded header |
| `colourTextOnDark` | `#FFFFFF` | Header bar text |

### 2.4 Light theme (optional, settings)

| Token | Value | Usage |
|-------|-------|--------|
| `backgroundSheet` | `#DDDCCB` | gradient end |
| `backgroundSheetGradient` | `#FFFFFF → #DDDCCB` | как сейчас `gradient4e` |
| `backgroundPanel` | `#F0EDE4` | **warm cream**, не `#FAFAF7` / не pure white |
| `backgroundPanelRaised` | `#F5F2EA` | Active tab |
| `backgroundMuted` | `#D3D1BA` | Tab bar, badges, currency bar |
| `borderMuted` | `#B8B5A0` | Borders |
| `colourTextOnLight` | `#221F1F` | Body |
| `colourTextInside` | `#484A3D` | Secondary |
| `colourHeading` | `#193D5E` | Headings |
| `colourAccentOnLight` | `#6B5620` | Labels |
| `shadowCard` | `0 2px 8px rgba(0,0,0,0.08)` | Cards |
| `colourLootRow` | `#5B1E34` | Loot |

### 2.5 Что **не** наследуем от fox-4e

- Pixel-match PC inventory columns и section chrome.
- Beige tab bar как единственный паттерн — в dark заменяем на `backgroundMuted` / raised panel.
- `--background-row-even` из gradient как row stripe — в dark свои stripe tokens.

---

## 3. Component Specs

### PartyHeader
- bg: `colourPcHead` (оба режима)
- Name input: subtle translucent overlay
- Level: muted label + bold value (как сейчас)

### SheetTabs / OverviewSubTabs
- Bar bg: `backgroundMuted`
- Bottom accent: 2px `colourPcHead`
- **Active cell:** `backgroundPanelRaised` + text `colourHeading` (dark) / `colourPcHead` (light) — **не white fill**
- Inactive: transparent, `colourTextInside`

### OverviewSubContent
- bg: `backgroundPanel`
- border: 1px `borderMuted`
- radius bottom: `radiusPanel`
- padding: 12px 16px

### PartySkills / PartyLanguages chips
- bg: `backgroundMuted`
- text: `colourTextOnLight`
- radius: `radiusBadge`; gap: 8px; no uppercase

### MemberCard
- `backgroundPanel` + border + `shadowCard`
- padding 16px; portrait border 2px `colourPcHead`

### PartyOverviewSidebar
- Same card treatment as MemberCard shell

### PartyStashCurrency
- bar: `backgroundMuted`, radius `radiusPanel`

### PartyStashInventory
- Section headers: `colourPcHead` bg, white text (оба режима)
- Rows: alternating `backgroundMuted` / `backgroundPanelRaised` (dark) или row odd/even (light)
- Controls column 50px; padding-right 0.45rem
- **Не** зависим от `foxInventoryStyles.ts` long-term — v2 вынести в `partyInventoryStyles.ts`

---

## 4. Component Map (code)

| UI | File | v2 notes |
|----|------|----------|
| Theme | [`theme.ts`](../src/styles/theme.ts) | `partySheetThemes.dark` / `.light` |
| Theme setting | [`settings.ts`](../src/settings.ts) | `sheetTheme` enum |
| Provider | [`mount.tsx`](../src/app/mount.tsx) | pick theme from settings |
| Panel primitives | [`panel.ts`](../src/styles/panel.ts) | use semantic tokens |
| Sheet shell | [`sheetLayout.ts`](../src/styles/sheetLayout.ts) | active tab raised, not white |
| Global CSS vars | [`GlobalStyles.ts`](../src/styles/GlobalStyles.ts) | per theme class |
| Inventory | [`foxInventoryStyles.ts`](../src/styles/foxInventoryStyles.ts) | interim; migrate v2 |

---

## 5. Penpot Deliverables (revised)

| Board | Notes |
|-------|-------|
| `00 — Tokens` | Dark + Light swatches side by side |
| `01 — Overview (Dark)` | Default theme, 2 members, skills compact |
| `02 — Stash (Dark)` | Currency + filled + empty section |
| `03 — Skills Detailed (Dark)` | Table 4–6 cols |
| ~~`04 — Read-only`~~ | **Removed** — не проектируем |
| `05 — Overview (Light)` | Optional reference for settings theme |

Удалить/переименовать v1 boards, где active tab = white on beige.

---

## 6. Implementation Phases (revised)

### Phase A — Theme foundation (blocking)
1. `theme.ts`: dark + light token objects
2. Setting `sheetTheme` + i18n strings
3. `ThemeProvider` reads setting; root class `party-theme-*`
4. `GlobalStyles`: CSS vars from active theme

### Phase B — Shell & tabs
1. SheetInner gradient → `backgroundSheetGradient`
2. Tab active state → `backgroundPanelRaised` (fix white fill regression)
3. Header unchanged structurally

### Phase C — Panels & cards
1. OverviewSubContent, sidebar, member cards — `backgroundPanel` + border/shadow
2. Badges/chips → `backgroundMuted`

### Phase D — Stash inventory
1. Row stripes from theme tokens
2. Plan migration off foxInventoryStyles → partyInventoryStyles (v2)

### Phase E — Penpot sync
1. Rebuild boards per §5 in dark-first
2. Validate contrast (especially `#D9C676` headings on `#2C3340`)

---

## 7. Open questions (для автора)

1. **Setting scope:** world-wide dark/light или per-user client setting?
2. **Light theme default off:** достаточно world setting, или нужен быстрый toggle в header sheet?
3. **Loot row `#5B1E34`:** оставить в dark или слегка осветлить для контраста?

---

## 8. Gap vs текущий код

Текущая реализация (v1 polish) использует **light-only** tokens (`#FAFAF7` panels, white active tabs). Следующий PR должен **Phase A–C** из §6, не точечные правки.
