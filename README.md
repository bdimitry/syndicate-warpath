# SyndiCate — Warpath Field Manual

Every published page includes localized explanations beside its recommendations. `src/rationale.js` stores the reasoning for every supported language, and `src/Why.jsx` renders the shared explanation block. Coverage includes the homepage, all unit rules and coupon choices, each calendar day and Jurisdiction step, every parts section, and every research stage plus its three initial parallel tracks. `AGENTS.md` preserves this editorial requirement for future work. Explanations distinguish alliance strategy from game mechanics and avoid invented guarantees or savings.

The language registry in `src/languages.js` covers Russian, English, Vietnamese, Arabic (RTL), Polish, Portuguese, French and German. The application, prerenderer and tests share this registry. Keep screenshots intact and place markers in a separate left-to-right layer.

## Development

The combat theory guide is at `ru/combat/`, linked from the homepage and section navigation. `src/combat.js` adapts the user-supplied shared chat on artillery sorties, reload/range, base targeting and reserve attrition. Each topic retains a nearby rationale and controlled-test instructions. Historical tactics and hidden targeting/reload models remain explicitly unverified; the shared-chat source is linked on the page. No game screenshots or numerical mechanics were invented.

Requires Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Translations live in `src/features/*/locales/`, with quiz exercises in `practice-locales/` and client data under `public/catalog/`. A localized URL such as `/de/research/` takes priority. The root page uses the saved language, then the browser language, then English. Legacy query links such as `?lang=de&page=research` retain their fragment. Storage-disabled browsers can use localized paths.

The army card opens the unit-upgrade guide at `?page=units&lang=ru`. Guide translations and the alliance training content are in `src/units.js`, with rendering in `src/UnitsGuide.jsx`. The guide is based on the alliance's training letters of 27 October 2026; it preserves the rules on star tiers, identical copies, faction draws and coupons. Prices and rewards should be checked against the current game interface. Translations are editorial drafts; game-specific terminology should be reviewed by native-speaking alliance members.

## GitHub Pages

Tank and Helicopter pairs are at `?page=tanks&lang=ru`. There are 22 pairs in 13 categories: Light Tank F2P (4) / P2W (3), field MBT F2P (2) / P2W (3), B2B tanking MBT F2P (1) / P2W (1), MBT garrison (1), Helicopter F2P (2) / P2W (1), Helicopter Base Buffer garrison (1), Helicopter skill damage (1, no spending category supplied), B2B Super Heavy Tank F2P (1) / P2W (1). Each pair and category explains its job and skill conditions. Shared identities are in `src/officers.js`; PNG provenance is in `public/officers/SOURCES.json`. Stable group anchors use `#builds-<group-id>`, alongside existing numbered anchors.

The research guide at `/ru/research/` describes the current SyndiCate route. See `src/features/research/locales/` for the order of stages, parallel tracks and exceptions, and `src/researchScreenshots.js` for the supplied images. Keep the corresponding explanations and quizzes in sync.

The parts guide is available at `?page=parts&lang=ru`. It covers campaign bronze auto-disassembly, blueprint conversion, perfect crafting, role-based equipment, Mechanic bonuses, dismantling and blueprint sources. `src/parts.js` contains localized content and source links; `src/PartsGuide.jsx` renders it. Player-provided screenshots illustrate building locations, campaign Copper auto-disassembly, conversion selection and filters, the Conversion Store, dismantling, the Alliance Store and the Arena Store. Files are in `public/guides/parts/`, with localized numbered legends in `src/partScreenshots.js` and CSS markers rendered by `src/PartScreenshot.jsx`. Original image pixels are preserved, including Russian UI. An accessible native dialog enlarges each image; the original can be opened separately for native browser zoom. Marker positions never mirror in RTL. Prices and stock are account-specific examples, and distinct store currencies are not combined. The player's dismantling screen confirms 50% material return for gold ++, full material return for other parts, and no blueprint return. The campaign setting is confirmed at the bottom left of the main campaign screen, labeled Copper (Медь). The AK-190 screenshot illustrates the result of a perfect craft; a separate pre-craft screen would be needed to show material selection and costs. The supplied commander-energy screenshot is unrelated to this guide and is not published. Do not invent perfect-crafting probabilities. Raw attachments are ignored; only the selected guide images are published.

The resource calendar and Jurisdiction guide are available at `?page=events&lang=ru`, linked from the homepage. Content and source links are in `src/events.js`; `src/EventsGuide.jsx` renders the guide and converts the six UTC stage boundaries to the browser time zone for the current date. It does not claim a live task rotation: community schedules conflict, so players are directed to the active in-game scoring conditions. Battle Honors is recommended for discretionary stockpiles because of additional officer statue rewards; necessary account progress is not blocked by this recommendation. The Mission Rewind section (`#mission-rewind`) uses three player screenshots with localized overlays to explain stage selection, reward thresholds, notifications and the Battle Honors comparison. Its copy is in `src/missionRewind.js`.

Push the project to the `main` branch of a GitHub repository, then select **Settings → Pages → Source → GitHub Actions**. The included workflow builds and deploys `dist`. Relative asset paths support repository subdirectories. Publication is not enabled until the repository and Pages are configured. Existing spreadsheets and notes are not included in the published build.

Fonts use the local system stack. Artwork and the public catalog are served from the site. When the API is configured, public views send a daily random visitor ID in the request body. The browser stores it locally and replaces it on the next UTC day. The API counts views even if storage is unavailable. Admin and traffic pages skip this request. Builds, administration and authentication use the configured backend and Supabase services.

### Infantry officer pairs

`?page=infantry&lang=ru` presents seven SyndiCate compositions in each supported language. Attacking F2P: Rogue Edge + Lady Shadow; Rogue Edge + Herald of Peace. Attacking P2W: Wings of Wanderlust + Rogue Edge; Wings of Wanderlust + Lady Shadow. Tanking F2P: Everbloom + Angel of Light; Scavenger + Everbloom. Tanking P2W: The Arbitrator + Everbloom. Every pair has a skill-based explanation and relevant conditions. Categories and order follow the supplied alliance plan, not a tested ranking. Portrait provenance is in `public/officers/SOURCES.json`; assets are PNG.

### Artillery officer pairs

`?page=artillery&lang=ru` has 14 cards in six groups. Howitzers and Rocket Launchers are merged by mode and spending category: Artillery/RL B2B F2P (1), B2B P2W (2), garrison (3), field F2P (2), field P2W (3). Anti-Tank Gun garrison remains separate (3). Silent Thunder + Madame Vindicta appears once within the field P2W group; its separate B2B card preserves the assault context. Earlier howitzer/rocket group anchors resolve through aliases. Explanations retain unit and mode conditions rather than promise identical performance.

### Construction priorities

Construction priorities at `/ru/construction/` follow the alliance plan. The guide covers the wall, fire tower, air defense, Research Center, Engineering Center and one or two buildings for the main troops. Follow the actual requirements shown in the game. The priorities and exceptions live in `src/features/construction/locales/`.

The construction economy section explains when to defer other upgrades and how timing depends on event conditions and the player’s current bottleneck. See `src/features/construction-economy/locales/` and `src/features/rationale/locales/`.

### Officer card presentation

The published guide pairs use the shared `OfficerPair` card: two officer portraits around a raster unit illustration, gold border, context tags and red/blue loadout panels. Illustrative units are not unit-model or star-level requirements. Unassigned roles remain Officer 01/02 and skills/gear are explicitly unspecified. Two exact user references have confirmed loadouts: Super Heavy Tank B2B F2P Iron Cavalier + Dawn Anthem; field MBT F2P Lady Shadow + Madame Havoc. Those references do not create new pairings or apply to other categories. Lv 40 is shown as an example, not a minimum. Skill and gear names retain their English labels to identify the source items. Icon regions use CSS backgrounds from unchanged user JPEGs. Unit-art provenance and reference notes are in `public/guides/officers/SOURCES.json`. All interface labels and notes support ru/en/vi/ar, including RTL.

### Gridlock + Uncle · Base Buffer

Vanya Gefesto supplied the Helicopter garrison/Base Buffer pairing. Gridlock Architect leads with Shaped Charge, Best of the Best, and Painter Rocket Launcher Lv 40. Uncle Ivankov is aide with Armed to the Teeth, Explosive Expression, and Sky Eye Holographic Field Map Lv 40. Spending category is unspecified. The loadout uses the supplied English item names without invented icons; its Lv 40 labels are specified levels, not screenshot example levels. The claimed doubling is qualified: Base Normal Attack Resilience, Officer Skill Resilience and Dmg Resist are distinct stats; a universal x2 is not established. Existing reversed-order MBT garrison pair remains separate.

### Additional Vanya Gefesto loadouts

Seven unique authored builds are represented without duplicating repeated Base Buffer entries. `src/vanyaBuilds.js` stores six added/updated loadouts; Base Buffer remains in `src/baseBuffer.js`. Helicopter: Haymaker + Margarita (F2P, dodge/normal attacks, gear may be any level); Lady Shadow + Madame Havoc (skill damage, unspecified spending category, any gear level). Light Tank: Haymaker leads Lady Shadow; Haymaker leads Desert Jaeger; Desert Jaeger leads Steel Phoenix; Rapier leads Golden Eagle (F2P). Existing spending categories and unmentioned alternatives are retained. Explicit leader/aide order supersedes earlier unassigned order within the relevant category only. Margarita and Golden Eagle portraits are verified PNG assets. Names, trained skills and gear follow the submitted list, while guaranteed kills and universal doubled defenses are not asserted. Infantry and artillery pairings remain unchanged.

Infantry tanking loadouts supplied by Vanya Gefesto: Everbloom leads Angel of Light (Tribal Tenacity + Absolute Justice / Crimebuster + Full Suppression); Scavenger leads Everbloom (Tribal Tenacity + Absolute Justice / Crimebuster + Explosive Expression). Both use Bulwark Shield on the leader and Omni Keycard on the aide, listed at Lv 40. They fill existing tanking cards rather than add duplicates; the Scavenger pair order is updated. All supported languages explain the group-support conditions and awakening requirement.

### Artillery loadouts and merged lists

Five Vanya Gefesto builds fill six context-specific cards: Steel Angel leads Lady Shadow (ATG garrison); Red Heat leads Fighting Falcon (field); Silent Thunder leads Madame Vindicta (B2B and field); Futurus Venturer leads Eye of Providence (B2B F2P); Stinger Fist leads Red Heat (garrison). Exact trained skills and Lv 40 gear are in `src/vanyaBuilds.js`. Eye of Providence explicitly has no trained skills for the supplied build, displayed separately from missing data and without implying his intrinsic skills are absent. Red Heat and Fighting Falcon use verified PNG portraits. The Burning explanation preserves Falcon’s Base-attack limitation. All merged Artillery/RL headers display actual Howitzer and Rocket Launcher raster illustrations; ATG remains separate.

### Aircraft and naval officers

La Sirena and Steel Commodore are alternatives for the same slot, as clarified by SyndiCate: Ripcurrent + Steel Commodore is the P2W alternative to Ripcurrent + La Sirena. This is a substitution, not a La Sirena + Steel Commodore pair, and does not imply identical skills or performance.

`?page=aircraft&lang=ru` adds five fighter cards in four attack/defense and F2P/P2W groups. `?page=naval&lang=ru` adds eleven cards across six ship classes. Both share the existing card component, link all officer branches, and explain each pair and class. The naval selection checklist preserves SyndiCate’s La Sirena / Steel Commodore P2W note without assigning undocumented leader/aide roles. New skills and gear remain explicitly unspecified. The 43 previously published land/helicopter/artillery cards and their authored loadouts are preserved. New verified PNG portraits and unit art have provenance in the corresponding SOURCES.json files. Surf Strider and Skiptide remain distinct identities despite an ambiguous Russian source label; Skiptide uses the supplied name Волнорез.

### Trained skill icons and hover details

`src/skillIcons.js` maps all 34 currently specified trained skills to their original officer (call sign, personal name, and localized call sign). `SkillItem` opens these details on hover or keyboard focus without a click, and Escape dismisses the tooltip. Existing loadouts and gear remain unchanged. Twenty-four unmodified game PNGs are stored in `public/guides/officers/skills/`; nine more icons use the native PC client atlas `UI_OfficerSkill_Land2_PNG` exported without artwork changes. This covers 33 of the 34 specified skills, including Adaptive Sight and Ruthless Takedown. The former four JPEG icon crops also use the native atlas now. Provenance and the one currently unavailable image (Full Suppression, Scavenger) are documented in that directory’s SOURCES.json. Missing artwork stays text-only, with the same owner tooltip; no substitute icons are used.

### Officer gear images

Every specified gear item now has original raster artwork through `src/GearIcon.jsx` and `src/gearIcons.js`: 11 unique items across all authored loadouts. Eight PNGs come from public gear illustrations; three use the named native equipment sprites in the previously saved `UI_New_Icon_Officer_PNG` atlas. Source URLs and sprite coordinates are recorded in `public/guides/officers/gear/SOURCES.json`. The game is not launched for this workflow. Gear names, levels and loadout assignments are unchanged.

## Workbook gear choices

Fourteen tank/helicopter cards show gear progression from the supplied `Наземные_офицеры_навыки_единая_палитра_A (3).xlsx`. The first gear row offers suitable purple items; the second offers target items. The two main-row items are choices, not one item assigned per officer. Separate right-hand items are additional alternatives. Existing explicit loadouts remain intact. `src/workbookGear.js` records sheet names and row positions; original embedded PNGs and their hashes are in `public/guides/officers/gear/workbook/`. Item labels describe the images rather than claim official localized names. The new block and its explanation are translated into all supported languages.

Skill and gear labels in `src/officialLoadoutNames.json` come from the installed Warpath PC client's `assets/luacodebase/luatable/transtable_*.unity3d` text assets, read offline. Each entry records its translation key and the localized client labels. Site Portuguese uses the client's Brazilian Portuguese table. Workbook icons 62, 79 and 135 match client sprites UI_Order_16_Skill_02, UI_Freedom_19_Skill_03 and UI_Freedom_30_Skill_02 respectively, linked to the skill keys by OfficerSkillDesc.lua.

Production builds prerender the home page and guides in each language, with canonical links, language alternates and `sitemap.xml`. For example, `/ru/tanks/` replaces `?page=tanks&lang=ru`. Old query links redirect in the browser with their section fragments. GitHub Pages serves the generated directories directly. Use `npm run preview` to verify a production build under its configured base path. If a verified custom domain is connected to GitHub Pages, set the repository variable `SYNDICATE_SITE_URL` to its HTTPS URL with a trailing slash before rebuilding.

## Тесты игроков и вход администратора

Локальный запуск — `npm ci`, затем `npm run dev`. На главной и в меню разделов есть ссылка на тест. Маршрут `/ru/quiz/` открывает выбор темы, `/ru/admin/` — форму общей админской учётной записи. При размещении на GitHub Pages оба маршрута начинаются с базового пути сайта.

Для практики доступны восемь тем по 10 или 40 вопросов, общий тест из 25 вопросов и Synapse из 20 вопросов. Смена языка сохраняет попытку в текущей вкладке. При обновлении попытка завершается без сохранения. Статические гайды открываются без Supabase.

Для входа задайте `VITE_SUPABASE_URL` и `VITE_SUPABASE_PUBLISHABLE_KEY` в локальном окружении Vite или в переменных репозитория для сборки Pages. Используйте публичный ключ проекта. Общую учётную запись создают в Supabase Auth. После входа открывается меню администратора, выход доступен внизу сайта.

Для локальных проверок установите Chromium командой `npx playwright install chromium`. Запускайте команды из корня репозитория. Браузерные проверки сами поднимают временный сервер на loopback.

## Повторная проверка

`npm test` собирает сайт и запускает статические и браузерные проверки. Для выборочного запуска после `npm run build` используйте команды из таблицы. Браузерные тесты имитируют ответы сервисов локально. Для проверки с реальными сервисами на тестовых данных предназначен отдельный сценарий администратора.

| Команда | Покрытие |
| --- | --- |
| `npm run check:static` | Все четыре следующие проверки |
| `npm run check:locales` | Ключи, текст, объяснения и банки вопросов |
| `npm run check:game` | Каталог, навыки, портреты, связи пар и вариантов |
| `npm run check:captures` | Та же проверка с обязательным локальным архивом оригиналов и сверкой SHA-256 |
| `npm run check:assets` | Сигнатуры изображений и точное совпадение файлов в public и dist |
| `npm run check:seo` | Готовая HTML-разметка, ссылки, якоря, robots и sitemap |
| `npm run check:browser` | Следующие пять сценариев Playwright |
| `npm run check:navigation` | Языки, переходы, история, клавиатура, снимки, калькулятор, сбой и медленная загрузка |
| `npm run check:players` | Тесты с пропусками и перезагрузкой, форма входа |
| `npm run check:builds` | Каталог и конструктор с изолированной имитацией API |
| `npm run check:contrast` | Текст на сплошном фоне и на градиенте карты исследований на всех русских страницах при 1366 px |
| `npm run check:matrix` | Каждый маршрут на всех языках и 12 размерах экрана |
| `npm run check:build-admin` | Временный стек Docker, Java и GoTrue, см. [подготовку сервера](backend/README.md) |
| `npm run measure` | Три запуска Chromium на маршрут с чистыми контекстами |
| `npm run measure:lab` | Дополнительные замеры Lighthouse и времени отклика поиска и выбора офицера |

В репозитории есть шесть реестров и контрольные суммы 570 снимков. Архив `officer-screenshots/` остаётся локальным. При наличии архива `check:game` сверяет каждый PNG, при отсутствии проверяет соответствие реестров и списка контрольных сумм. Для обязательной проверки самих файлов используйте `check:captures`.

Для лабораторного замера установите изолированные инструменты командой `npm install --prefix .work/audit/lab --no-save --ignore-scripts lighthouse@13.8.0 web-vitals@5.3.0 puppeteer-core@26.1.0`. После сборки выполните `npm run measure:lab`, для сохранённой предыдущей версии — `npm run measure:lab -- --before`. Запускайте их последовательно, когда другие тесты завершились. Скрипт использует локальную сборку, перехватывает вызовы API и сохраняет только числовые результаты и версии в `lab.json`. Данные реальных посетителей не собираются.

Вывод матрицы и измерений хранится в `.work/audit/final/`. Базовую копию сборки можно положить в `.work/audit/before/` и выполнить `npm run measure -- --before`. Для матрицы доступен такой же флаг. Скриншоты сохраняются в `baseline/` или `final/`. Не запускайте новую сборку, пока проверяется текущая папка `dist`.

Реестр маршрутов находится в `src/pageLoaders.js`. Добавляя страницу, внесите её данные в `src/pageData.js`, проверьте навигацию и укажите в `src/siteRoutes.js`, если маршрут служебный. При добавлении языка обновите `src/languages.js`, локали, каталоги и переводы в учебных материалах. Проверки автоматически перебирают все записи реестра.

## Экспорт для Зои

`npm run build` также формирует dist/knowledge/v1. Для повторного экспорта без пересборки страниц служит `npm run knowledge:export`. Команда `npm run check:knowledge` проверяет файлы, связи, ссылки и изображения после сборки и входит в `npm run check:static`. [Контракт и задание разработчику бота](ZOYA-CODEX-INTEGRATION.md).


## Сайт как источник данных Зои

[Задание для Codex в боте](ZOYA-BOT-TASK.md) · [Контракт Knowledge](ZOYA-CODEX-INTEGRATION.md) · [Настройка закрытого API](backend/README.md). Для сборки нужен обычный npm ci с платформенными зависимостями Sharp. При npm run build в dist/knowledge/v1 создаются также media.json, наборы bot-content.json, schedule.json и неизменяемые копии оригиналов. Команда npm run check:knowledge дополнительно сверяет все публичные растровые файлы, связи и хеши. В публикацию Pages не включать файлы переноса и приватные выгрузки.

[Изолированная приёмка Зои](ZOYA-RENDER.md)
