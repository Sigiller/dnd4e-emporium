# Design Discovery — Party Sheet

Ответы на discovery-опросник перед Design Plan и Penpot.  
**Статус:** v2 — с учётом комментариев автора (2026-06-04).

---

## 8 блокеров (кратко)

| # | Вопрос | Решение |
|---|--------|---------|
| 1 | Primary use case | **Оба равно:** Overview для состояния партии; Stash для loot, currency и **обмена предметами между PC** |
| 2 | fox-4e parity | **Только палитра и шрифты** (beige + `#193D5E`, DragonBodySans) — без копирования layout/паттернов fox-модуля; он скорее ограничивает |
| 3 | Плотность | **Comfortable:** 4–6 членов; scroll допустим |
| 4 | Member card (always visible) | Portrait, HP/surges, имя, subtitle, AC + saves; senses/effects/skills — ниже, wrap |
| 5 | Skills default + party size | **Compact** default; Detailed до **6** cols + horizontal scroll; режим **не** persist |
| 6 | Sidebar | **200px fixed** desktop; collapse — out of scope v1 |
| 7 | Inventory | Пустые секции **да**; item-create **нет** v1; row expand **нет** v1; edit/delete **да** |
| 8 | Scope redesign | Polish + мелкая IA + **темing (dark default)**; без новых табов и без смены DnD flow |

---

## 1. Цели и критерии успеха

**Зачем открывают sheet:** быстрый обзор HP/defences/skills/languages; совместный stash (loot split, currency pool, **передача предметов между персонажами**).

**«Комфортно смотреть»:** узнаваемые цвета D&D 4e / fox, но **собственная компоновка**. Контент — на **мягких панелях с подложкой** (не «голый» белый на gradient: слишком ярко, режет глаз вечером). Воздух, иерархия, без ощущения сырого HTML.

**Успех redesign:**
- меньше визуального шума;
- member cards читаются с первого взгляда;
- stash inventory **консистентен внутри Party Sheet**, без обязательного pixel-match к PC fox sheet.

**Не трогаем:** drag-and-drop stash ↔ PC; двухколоночный Stash; отсутствие MAX LOAD / equip toggle; party folder + stash actor lifecycle.

---

## 2. Аудитория и контекст

**Пользователи:** игроки (stash edit при LIMITED+) и GM. Один UI.

**Частота:** Overview — эпизодически; Stash — loot-сцены, обмен между PC, иногда дольше открыт.

**Read-only:** **не проектируем** отдельный режим или визуальный skin; права решаются скрытием controls в коде.

**Окно:** target **920×720**; resize best effort (min ~640); mobile — out of scope v1.

**i18n:** EN primary; +20% запас ширины для labels.

---

## 3. Визуальная система

**fox-4e:** **не** ориентир для layout (tabs, inventory rows, section chrome). Берём **ограниченный набор цветов и шрифтов**, чтобы не раздувать палитру.

**Тема по умолчанию — тёмная.** Светлая fox-подобная тема — **опционально** через настройку модуля (world/client). Dark-first снижает усталость глаз; светлую включают осознанно.

**Панели:** всегда с **видимой подложкой** (фон panel ≠ фон sheet); в dark — приглушённые поверхности; в light — **тёплый cream**, не чистый `#FFFFFF`.

**Палитра:** расширяем `theme.ts` — dual theme tokens (dark + light), spacing/radius/shadow.

**Шрифты:** DragonBodySans при fox; system-ui fallback — ok.

**Плотность:** comfortable (12px gutter, 16px card pad).

**Стиль:** card UI (radius 6–8px, 1px border, лёгкая shadow где уместно).

---

## 4. Информационная архитектура

**Header:** emblem + name + party level — достаточно.

**Табы:** Overview | Stash — финальные.

**Overview:** Skills/Languages сверху, Members снизу.

**Sidebar:** 200px fixed.

**Пустые состояния:** empty inventory category = header only; empty skills = copy в panel; 1 PC = те же компоненты.

---

## 5. Party Skills

- Default: **Compact**; persist: **нет**
- Tooltip owners: **достаточно**
- Detailed: ≤6 cols + horizontal scroll; sticky first column — v2
- Toggle: **IconButton в sub-tab header**
- Только skills **с данными**

---

## 6. Party Languages

- Spoken / Script + chips (как skill badges)
- Tooltip owners: **достаточно**
- Длинные списки: **flex wrap**

---

## 7. Member Cards

- Всё на одной карточке; wrap при нехватке места
- HP bar **под portrait**
- Effects: все с wrap v1; +N overflow — v2
- Клик → navigation: **нет** v1
- Сортировка: **имя**
- 6+ members: **cards + scroll**

---

## 8. Stash — Sidebar

- Party Total + stash load: **одна карточка**
- Member cards: thumb + truncated name + GP + load
- Residuum: **не в Party Total**; в sidebar v1 **не показываем**

---

## 9. Currency bar

- Horizontal strip — ok
- +/- dialogs — ok v1
- Coin icons + tint — оставляем, чуть больше gap

---

## 10. Stash — Inventory

- Empty sections: **всегда**
- Collapse: **нет** v1
- Columns: **собственная таблица Party Sheet** (читаемость > parity fox); текущие колонки ok как старт, упрощение — v2
- item-create: **нет** v1
- Row expand: **нет** v1
- DnD extra chrome: **нет** v1
- Loot accent row: **сохраняем** семантику (loot = distinct), exact hex — из theme token

---

## 11. Навигация и состояния

- **Active tab:** в dark — **приподнятая panel-surface**, не белый fill; в light — cream panel, не pure white (см. design-plan)
- Sub-tabs: тот же паттерн, слабее main tabs
- Sticky header/tabs: **не** v1
- Loading: мгновенный re-render

---

## 12. Интеракции

- Tooltips: primary
- Confirm dialogs: Foundry — ok
- Inline toasts: **нет**
- a11y: baseline v1

---

## 13. Будущее

- Не резервируем: party notes, journal, encumbrance warnings
- Mobile / print: out of scope

---

## 14. Процесс

**Penpot:** tokens (dark + light), Overview dark, Stash dark, Skills Detailed, empty stash section. ~~Read-only board~~ — **не нужен**.

**Tokens:** Penpot + `theme.ts` (dual theme).

**Handoff:** [`design-plan.md`](design-plan.md) + mockups.

**Итерации:** tokens/themes → shell/tabs → panels/cards → inventory styling.
