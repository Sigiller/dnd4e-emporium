# Чеклист ручного тестирования — dnd4e-party-sheet

> **Автоматизация:** smoke/regression/perf — `npm run e2e:smoke` / `npm run e2e:perf` (см. [`e2e/README.md`](../e2e/README.md)). Этот чеклист — для major releases и визуальной полировки.

Модуль: `Data/modules/dnd4e-party-sheet` · v0.7.0  
Среда: **Foundry v14.367**, система **dnd4e 0.9.2**

**Состав тестового мира:** GM + Player + Trusted (+ опционально Observer)

```mermaid
flowchart TB
  subgraph gmOnly [Часть A — только GM]
    Install[Install + settings]
    StashInit[Stash init + ownership]
    Admin[Folder / actors / release]
  end
  subgraph shared [Часть B — GM и игроки]
    OpenSheet[Open Party Sheet]
    Overview[Overview tab]
    StashUI[Stash tab]
  end
  gmOnly --> StashReady[Stash готов]
  StashReady --> shared
```

**Порядок прогона:** сначала **Часть A** (GM), затем **Часть B** (каждая роль отдельно).

**Членство в party:** если папка Party существует, в список попадают **все PC — прямые дети папки**; ownership не проверяется (`src/party/party-members.ts`).

---

# Часть A — только Game Master

> Установка, конфигурация мира, инициализация stash, администрирование акторов и проверки, недоступные игрокам.

## A0. Подготовка мира (GM)

- [ ] Мир на системе **dnd4e 0.9.2**, Foundry **v14.367**
- [ ] Установка / включение модуля **D&D 4e Party Sheet** (Setup → Install Module или Manage Modules)
- [ ] В консоли (F12): `dnd4e-party-sheet | ready`, без ошибок
- [ ] Создана папка акторов **Party**
- [ ] В корень Party (не подпапки) помещены ≥2 PC: HP, surges, skills, languages, defences, items
- [ ] Назначены пользователи: Player и Trusted с **Owner** на своих PC
- [ ] *(Опц.)* Включён [fox-4e-styling](https://github.com/EndlesNights/fox-4e-styling) для отдельного прогона
- [ ] Записана версия модуля (Setup → Installed Modules)

## A1. Установка и API (GM)

- [ ] Установка по manifest: `https://github.com/Sigiller/dnd4e-party-sheet/releases/latest/download/module.json`
- [ ] На папке Party — иконка свитка (tooltip: **Open Party Sheet**)
- [ ] API (консоль): `game.modules.get('dnd4e-party-sheet').api.openPartySheet()` — открывает лист
- [ ] API: `game.modules.get('dnd4e-party-sheet').api.getPartyFolder()` — возвращает папку Party
- [ ] Модуль на **не-dnd4e** мире: предупреждение в консоли, лист не работает

## A2. Настройки модуля (GM)

Путь: **Configure Settings → Module Settings → D&D 4e Party Sheet**

### Party Folder Name (`partyFolderName`)

- [ ] Дефолт: `Party`
- [ ] Переименовать на `Adventurers`, создать папку — иконка на **новой** папке
- [ ] Case-insensitive + trim: `party`, `  Party  `
- [ ] Несуществующая папка + клик по иконке → *No actor folder named "{name}" was found…*
- [ ] Смена настройки — иконка переносится (re-render sidebar)

### Players Can Edit Stash Currency (`allowPlayerStashCurrency`)

- [ ] Дефолт **включено** — проверить в Части B как Player
- [ ] **Выключено** — в Части B Player не видит **+ / −**
- [ ] Переключение → игроки переоткрывают лист → видимость обновилась

## A3. Stash — инициализация и защита (GM)

- [ ] **Player открывает лист до GM** → у игрока: *The party stash is not ready yet…* (проверить от лица Player)
- [ ] **GM открывает лист первым** → создаётся скрытый NPC **Party Stash**
- [ ] Party Stash **не виден** в Actors Directory (проверка GM)
- [ ] Party Stash **не внутри** папки Party (unfoldered)
- [ ] Попытка удалить Party Stash → *The Party Stash actor cannot be deleted…*
- [ ] Stash случайно в Party → GM на `ready` переносит наружу
- [ ] Удалить flag `stashActorId` + GM открывает лист → stash пересоздаётся

## A4. Синхронизация прав stash (GM)

- [ ] При `userConnected` / смене `role`/`active` — ownership stash пересинхронизируется
- [ ] Все **Player + Trusted** (включая offline) → **Owner** на stash
- [ ] **Observer** → **не** получает Owner на stash
- [ ] GM → Owner на stash

## A5. Членство party — административные проверки (GM)

- [ ] PC **напрямую в Party** — в списке (после открытия листа любой ролью)
- [ ] PC в **подпапке** Party — **не** в списке
- [ ] PC **вне** Party — **не** в списке
- [ ] NPC в Party — **не** в списке
- [ ] GM **перемещает** PC в/из Party при открытом листе — карточка появляется/исчезает (~150 ms)
- [ ] Несколько PC — сортировка **A→Z**
- [ ] Нет папки Party — fallback membership по ownership (README-сценарий)

## A6. Шапка — редактирование party (GM)

- [ ] **Party Emblem** — FilePicker, выбор изображения; дефолт `icons/svg/castle.svg`
- [ ] **Party Name** — blur → title окна меняется, сохраняется в flags папки
- [ ] Party name со special chars — без ошибок
- [ ] Сломанный path эмблемы — нет краша

## A7. Edge cases — GM

- [ ] Пустая папка Party — лист открывается, Party Level **0**
- [ ] Очень длинные списки — скролл работает
- [ ] Два PC с одинаковым именем — оба в таблице skills

## A8. Релиз и обновление (GM, опционально)

- [ ] Установленный `module.json`: `manifest` → `releases/latest/download/module.json`
- [ ] Кнопка **Update** видит новый релиз при bump версии
- [ ] Update скачивает `module.zip` без ручной переустановки

---

# Часть B — Game Master и игроки

> После прохождения **A3** (GM открыл лист, stash создан). Прогонять **отдельно** под каждой ролью: GM, Player, Trusted, Observer.

**Легенда:**
- **[ALL]** — все роли
- **[GM+PT]** — GM, Player, Trusted (с правами)
- **[RO]** — Observer, read-only

## B0. Открытие листа [ALL]

- [ ] Клик по иконке свитка на папке Party → окно **Party Sheet** (920×720, resizable)
- [ ] Повторный клик **не создаёт** второе окно — фокус на существующем
- [ ] Заголовок: **Party Sheet** или custom party name (если GM задал в A6)

## B1. Общий UI [ALL]

- [ ] Вкладки **Overview** / **Stash** переключаются, активная подсвечена
- [ ] Live-изменение данных (HP, item) — лист обновляется **без сброса вкладки**
- [ ] Resize окна — контент скроллится
- [ ] **Party Level** — read-only, `floor(среднее level)`; пустая party → **0**

### Шапка — просмотр и редактирование по ролям

- [ ] **[ALL]** Party Emblem и Party Name **видны**
- [ ] **[GM]** Party Name / Emblem **редактируются** и сохраняются
- [ ] **[Player/Trusted]** Party Name / Emblem: UI доступен, но сохранение зависит от прав на folder (ожидаемо — ошибка или silent fail без прав)

## B2. Overview — Party Skills / Languages [ALL]

### Sub-tabs

- [ ] Sub-tab **Party Skills** (дефолт)
- [ ] Sub-tab **Party Languages**
- [ ] Клик по **всей ячейке** sub-tab (padding) переключает вкладку
- [ ] Иконка compact/detailed **не** переключает sub-tab (stopPropagation)

### Party Skills — Compact

- [ ] Бейджи `{Label} +N` / отрицательный бонус
- [ ] Tooltip — PC с максимальным бонусом
- [ ] Навыки по алфавиту
- [ ] Пустая party — пустая секция

### Party Skills — Detailed

- [ ] Compact ↔ Detailed
- [ ] Таблица: Skill + колонка на члена
- [ ] Имя в header кликабельно → лист PC
- [ ] Zebra-строки, тёмный header, выравнивание колонок

### Party Languages

- [ ] Группы **Spoken** / **Script**
- [ ] Общий язык 2+ PC → `(count)`
- [ ] Tooltip — владельцы языка
- [ ] Custom languages (`;`)
- [ ] Дубликаты custom с разным регистром — объединяются

## B3. Overview — Party Members [ALL]

### Карточка (MemberCard)

- [ ] Портрет 100×100
- [ ] HP / surge bars
- [ ] Имя кликабельно → лист PC; tooltip **Open character sheet**
- [ ] **Enter** / **Space** на имени — то же (a11y)
- [ ] Повторный клик — фокус на открытый лист
- [ ] Subtitle: Race / Class / Paragon / Epic
- [ ] Defences: AC, Fort / Ref / Will
- [ ] Senses, active effects, trained skills (training ≥ 5)

### Навигация по ролям

- [ ] **[GM+PT]** Открывают листы всех членов party
- [ ] **[Player]** Открывает свой PC; чужие — по ownership Foundry
- [ ] **[RO]** Просмотр карточек; открытие листов по правам Foundry

## B4. Stash — просмотр [ALL]

### Sidebar

- [ ] **Party Total** — сумма gp членов + stash, округление (без лишнего `.00`)
- [ ] **Load** stash
- [ ] Карточки членов: портрет, имя, `{gp} gp`, `Load: value / max`

### Inventory (read)

- [ ] Секции по типам предметов dnd4e
- [ ] Заголовки колонок, depleted items приглушены
- [ ] Только top-level items

## B5. Stash — редактирование по ролям

### Items: edit / delete / DnD

| Проверка | GM | Player / Trusted (active) | Observer |
|----------|----|---------------------------|----------|
| Edit / Delete видны | Да | Да | Нет |
| Drag PC → stash | Да | Да (свой PC) | Нет |
| Drag stash → PC | Да | Да | Нет |
| Transfer qty dialog | Да | Да | Нет |

- [ ] **Edit** (`fa-edit`) → sheet предмета
- [ ] **Delete** (`fa-trash`) → dnd4e `itemDeleteConfirmation`
- [ ] Stack qty > 1 → **Transfer Items**, валидация 1..max
- [ ] Qty = 1 — без диалога
- [ ] Partial transfer — qty у источника уменьшается
- [ ] Drop на не-party-member — стандартное dnd4e
- [ ] Transfer без прав на PC item → `DND4E.WarnNoPermission`
- [ ] Drag из stash наружу — drag data установлен

### Currency +/−

| Проверка | GM | Player / Trusted (active), setting ON | Player / Trusted, setting OFF | Observer |
|----------|----|---------------------------------------|-------------------------------|----------|
| Кнопки +/− | Да | Да | Нет | Нет |

- [ ] **Add to Stash (+)** — все монеты + residuum, **Apply**
- [ ] Cancel / нули — без изменений
- [ ] **Subtract (−)** — точное списание
- [ ] Списание > доступного → *insufficient funds*
- [ ] **Subtract by total GP value** — residuum скрыт, cp→sp→gp→pp→ad
- [ ] Layout bar: `quantity icon` с `|`
- [ ] **[Player inactive]** — currency кнопки скрыты (ownership есть, но user не active)

### Chat log (Post Stash Actions to Chat) [ALL]

- [ ] Setting **Post Stash Actions to Chat** включена по умолчанию
- [ ] Add currency → публичное сообщение: игрок, персонаж (если есть), сумма
- [ ] Subtract exact / by GP → публичное сообщение с деталями
- [ ] Drag PC → stash → сообщение «deposited from inventory» с кликабельной ссылкой
- [ ] Drag из **compendium** → stash → копия предмета, chat с названием compendium
- [ ] Drag из **Items Directory** → stash → копия, chat «Items Directory»
- [ ] Drag stash → PC → сообщение с ссылкой на предмет на PC
- [ ] Delete из stash → сообщение с ссылкой на предмет (до удаления)
- [ ] Setting **выключена** → операции работают, чат молчит
- [ ] GM без assigned character → сообщения без `(character)` для валюты/delete

## B6. Live refresh [ALL]

- [ ] Изменение HP/skills/items **члена party** — UI обновляется
- [ ] Изменение stash items — UI обновляется
- [ ] Изменение **не-party** актора — лист **не** перерисовывается

## B7. Интеграции dnd4e / fox-4e-styling [ALL]

| Проверка | С fox-4e-styling | Без fox-4e-styling |
|----------|------------------|---------------------|
| CSS class `fox4e` | Да | Встроенная тема |
| Inventory headers | Fox4e i18n | Fallback labels |
| Шрифт | DragonBodySans | system-ui |
| Party Total / currency | `CONFIG.DND4E.currencyConversion` | То же |
| Skills / languages | `CONFIG.DND4E.*` | То же |

- [ ] Item qty 0 — transfer как qty 1

---

# Smoke-path по ролям

### GM (~20 мин) — Часть A

1. Install + settings + Party folder + 2 PC  
2. Player пробует открыть до GM → warning  
3. GM открывает → stash создан, hidden, delete blocked  
4. Ownership sync, membership edge cases  
5. Party name/emblem, опц. Update button  

### Player / Trusted (~15 мин) — Часть B

1. Открыть лист → Overview: skills, languages, members, actor links  
2. Stash: просмотр Party Total, inventory  
3. Currency add/subtract (setting ON)  
4. DnD PC↔stash, qty dialog  
5. Live HP refresh  

### Trusted — повторить B5 с другим PC

### Observer (~5 мин) — Часть B

1. Лист открывается, обе вкладки read-only  
2. Нет edit/delete, нет DnD, нет currency +/−  

### GM toggles setting OFF → Player повторяет B5 currency

---

# Шаблон отчёта о баге

```
Версия модуля:
Foundry / dnd4e:
Роль пользователя: GM | Player | Trusted | Observer
Часть чеклиста: A | B
Шаги:
Ожидание:
Факт:
Скрин / консоль:
```
