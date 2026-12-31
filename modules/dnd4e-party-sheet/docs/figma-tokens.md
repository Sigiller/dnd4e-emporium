# Figma tokens — party sheet (Screens.json + Frame 706/707.svg)

Source: `docs/Screens.json`, `/Users/sigiller/Downloads/Frame 706.svg`, `Frame 707.svg`.

## Palette

| Token | Value |
|-------|-------|
| `colourPcHead` | `#053e62` |
| `colourSkillsHeader` | `#063e62` |
| `backgroundParchment` (active panel) | `#cfc3ab` |
| `colourTabInactive` / odd zebra | `#eae4db` |
| `backgroundRowEven` | `#cfc3ab` |
| `backgroundRowOdd` | `#eae4db` |
| `borderTab` / `borderMuted` | `#76694e` |
| `borderCard` | `rgba(118, 105, 78, 0.75)` |
| `colourHeading` / tab text | `#053e62` |
| `colourTextOnLight` (table body) | `#000000` |
| `colourTextInside` | `#484a3d` |
| `colourStashTitle` | `#053e62` |
| `colourTextOnDark` | `#ffffff` |

## Chrome geometry (SVG)

See `src/styles/figmaChromePaths.ts` — left/right panel fill+stroke paths and collapse hexagon from Frame exports.

- Sheet width: `751`
- Header: `751×105`, navy + wood pattern + radial shade 40%
- Tab labels: Bold 16 UPPER `#053e62`
- Collapse hex: ~97×13, stroke `#76694e`; Collapse fill `#cfc3ab`; Expand fill none
- Collapse label: Bold 10 UPPER `#76694e`
