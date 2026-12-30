# Архитектура и HTTP API

[К оглавлению](README.md) · [Приёмка](acceptance.md)

Бюджет инфраструктуры — $0 в пределах бесплатных квот. GitHub Pages отдаёт интерфейс, JSON-каталог и тесты. Render Free запускает Java 25 + Spring Framework 7.1.0. Supabase Free хранит сборки и обслуживает вход админов. Подбор состава работает без Java. Публичные данные сборок браузер читает через Supabase с правами только на чтение. Учётные данные для записи доступны лишь бэкенду. Java проверяет токен и принадлежность общей админской записи перед каждым привилегированным действием.

Таблица builds: первичный ключ id для постоянной ссылки и data JSONB. Документ содержит тип подразделения, двух офицеров по ролям с их навыками и предметами, необязательный ник, статус, даты создания/изменения и tasks с primary и массивом additional. Отдельная таблица задач сборки не требуется. Уникальный индекс по нормализованному составу защищает от одновременной публикации копий.

| Метод и ресурс | Действие |
|---|---|
| POST /api/builds | Публикация игрока |
| POST /api/admin/builds | Официальная публикация |
| PUT или DELETE /api/admin/builds/{id}/approval | Одобрить сборку игрока или снять одобрение |
| PATCH /api/admin/builds/{id}/tasks | Уточнить основную и дополнительные задачи |
| PUT или DELETE /api/admin/builds/{id}/outdated | Перенести официальную в сообщество или вернуть в рекомендации |

Сервер определяет статус по операции, проверяет совместимость, роль и полноту по согласованной версии каталога. Сохранение атомарно. Успешная публикация возвращает 201 и ссылку; дубль — 409, код DUPLICATE_BUILD, ID и ссылку на существующую сборку. Ошибка состава — 422, код причины и поле. Для админских действий 401 означает отсутствие действующей сессии, 403 — отсутствие прав.

## Публичное чтение для Зои

[Инструкция и контракт Knowledge v1](../ZOYA-CODEX-INTEGRATION.md)

| Метод и ресурс | Действие |
|---|---|
| GET /api/v1/knowledge | Согласованный снимок публикаций, аналогов и флагов вариантов. ETag и If-None-Match |
| GET /api/v1/knowledge/version | schemaVersion и revision того же снимка |
| GET /api/v1/builds | Публичные сборки всех четырёх статусов, фильтры unit, tier и task |
| GET /api/v1/builds/{id} | Одна публикация по UUID или 404 |
| GET /api/v1/recommendations | Только official из БД с теми же фильтрами |
| GET /api/v1/skill-analogs | Пары ID навыков из БД |


## Закрытые операции Зои

[OpenAPI](zoya-openapi.json) и [инструкция интеграции](../ZOYA-BOT-TASK.md). Все запросы /api/v1/bot требуют отдельного сервисного ключа и проверенного членства. Импорт Sheets использует собственную подпись, помещает снимок в предварительную область и не изменяет рабочий реестр до подтверждения.

| Метод и путь | Назначение |
|---|---|
| GET /api/v1/bot/capabilities | Доступные возможности |
| GET /api/v1/bot/me/profile | Личный профиль и видимость |
| PATCH /api/v1/bot/me/profile | Личный профиль и видимость |
| DELETE /api/v1/bot/me/profile | Личный профиль и видимость |
| GET /api/v1/bot/me/game-link | Связь с игровым ID |
| PUT /api/v1/bot/me/game-link | Связь с игровым ID |
| DELETE /api/v1/bot/me/game-link | Связь с игровым ID |
| GET /api/v1/bot/me/loadouts | Состав игрока |
| PUT /api/v1/bot/me/loadouts | Состав игрока |
| GET /api/v1/bot/players/{id}/card | Карточка по внутреннему ID |
| GET /api/v1/bot/players/cards | Поиск разрешённых карточек по точному нику |
| GET /api/v1/bot/alliance/stats | Срез альянса |
| GET /api/v1/bot/alliance/players | Игроки и поиск |
| GET /api/v1/bot/alliance/activity | Динамика за период |
| GET /api/v1/bot/alliance/c4 | Изменения за сезон |
| GET /api/v1/bot/alliance/c4/season | Даты сезона |
| PUT /api/v1/bot/alliance/c4/season | Даты сезона |
| GET /api/v1/bot/alliance/roster | Состав из Sheets |
| PUT /api/v1/bot/alliance/roster/{id}/binding | Связь строки с игроком |
| GET /api/v1/bot/alliance/ratings | Рейтинг чата и его настройка |
| POST /api/v1/bot/alliance/ratings | Рейтинг чата и его настройка |
| GET /api/v1/bot/alliance/export | Экспорт доступных составов |
| GET /api/v1/bot/subscriptions/{kind} | Настройки уведомлений |
| PUT /api/v1/bot/subscriptions/{kind} | Настройки уведомлений |
| DELETE /api/v1/bot/subscriptions/{kind} | Настройки уведомлений |
| POST /api/v1/bot/deliveries/claim | Резервирование отправки |
| POST /api/v1/bot/deliveries/{id}/result | Подтверждение результата |
| GET /api/v1/bot/alliance/import | Проверка и принятие импорта Sheets |
| POST /api/v1/bot/alliance/import | Проверка и принятие импорта Sheets |
| GET /api/v1/bot/subscriptions | Активные подписки для планировщика |
| POST /api/v1/unit-roster/sync | Подписанный предварительный импорт двух листов |
