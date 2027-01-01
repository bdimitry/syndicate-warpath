# Ивану · удалённая проверка Зои на Render

**Только тестовый контур.** Закрытый API 1.1.0 для A10–A11. База доступна до **31 января 2027, 17:12 UTC**. Не вводите реальные Telegram ID, состав альянса или рабочие ключи. Не перенаправляйте сюда рабочий триггер Sheets, webhook или планировщик.

## Первое подключение

1. Откройте [проверку готовности](https://zoya-acceptance-fxla.onrender.com/api/ready). Ожидается HTTP 204 без текста. После 15 минут простоя [бесплатный сервис Render](https://render.com/docs/free) может засыпать. Сначала дождитесь пробуждения, затем запустите клиент.
2. Получите у Дмитрия **отдельный тестовый** файл `ZOYA_SERVICE_KEY.env` по защищённому каналу. Храните его вне репозитория бота. Не заменяйте рабочий .env. Для запросов Зои ключ подписания Sheets не нужен.
3. Используйте [ветку RC1](https://github.com/vetoskoivan-arch/synapse-bot/tree/zoya-site-v2-rc1). В [клиенте 2290cb7](https://github.com/vetoskoivan-arch/synapse-bot/blob/2290cb779c3025c07de3e849c16b7e966c462818/site_player_client.py) адрес задан в коде. Одной замены ключа недостаточно. Пример ниже переопределяет адрес и список разрешённых маршрутов только в отдельном тестовом процессе.

**Базовый URL** — `https://zoya-acceptance-fxla.onrender.com/api/v1/bot`. [Схема OpenAPI](https://github.com/bdimitry/syndicate-warpath/blob/2741d50db25d751fe38920f117b17537140260dd/specs/zoya-openapi.json). В обычном браузере без авторизации [capabilities](https://zoya-acceptance-fxla.onrender.com/api/v1/bot/capabilities) вернёт 401. Это ожидаемо.

## Проверка без запуска Telegram

Сохраните код в `check_render.py` рядом с site_player_client.py и site_gateway.py в тестовой копии RC1. Нужен Python с установленным aiohttp. Выполните `python check_render.py /путь/к/ZOYA_SERVICE_KEY.env`. В аргументе передавайте только путь.

```python
import asyncio
import sys
from pathlib import Path
import site_player_client as api
from site_gateway import Gateway

api.HOST = "https://zoya-acceptance-fxla.onrender.com"
api.BASE = api.HOST + "/api/v1/bot"
api.ROUTES["alliance/roster/cards"] = {"GET"}

async def main():
    line = Path(sys.argv[1]).read_text(encoding="utf-8-sig").strip()
    field, _, key = line.partition("=")
    if field != "ZOYA_SERVICE_KEY" or not key:
        raise ValueError("Нужен тестовый файл ZOYA_SERVICE_KEY.env")
    client = api.SitePlayerClient(key)
    gateway = Gateway(client)
    room = api.RequestContext(90002, -90002)
    try:
        caps = await gateway.capabilities(room)
        assert caps["roster"] and caps["officer"] and not caps["personal"]
        cards = []
        for query in ({"nickname": "STRASSE"}, {"gameId": "98765"}):
            cards.append(await gateway.read(
                room, "alliance/roster/cards", params=query, cap="roster"))
        assert cards[0]["account"] == cards[1]["account"]
        assert cards[0]["data"]["nickname"] == "Straße"
        print("OK: R4, ник и подтверждённый игровой ID")
    finally:
        await client.close()

asyncio.run(main())
```

## Тестовые участники

| Роль | X-Telegram-User-Id | X-Chat-Id | Ожидание |
|---|---|---|---|
| Игрок | 90001 | 90001 | Свой профиль и состав |
| R4 | 90002 | -90002 | Реестр и карточки Sheets |
| R5 | 90003 | -90002 | Реестр и карточки Sheets |
| R4 в личке | 90002 | 90002 | Экспорт анкет с согласием, без карточек Sheets |
| R4 в общем чате | 90002 | -90001 | Реестр закрыт |
| Игрок в офицерской группе | 90001 | -90002 | 403 |
| Другой альянс | 90004 | -90002 | 403 |
| Отозванный доступ | 90005 | 90005 | 403 |

Для прямых HTTP-запросов передавайте Authorization с Bearer, оба заголовка из таблицы и уникальный X-Request-Id. Ключ нельзя помещать в URL или логи. Не следуйте перенаправлениям с авторизацией.

## Что проверить в обработчиках

- **Реестр.** [Поиск по нику](https://zoya-acceptance-fxla.onrender.com/api/v1/bot/alliance/roster/cards?nickname=STRASSE) и [по игровому ID](https://zoya-acceptance-fxla.onrender.com/api/v1/bot/alliance/roster/cards?gameId=98765) дают одну запись. Передавайте ровно один параметр. Для /registrycard используйте capability roster. [Полный реестр](https://zoya-acceptance-fxla.onrender.com/api/v1/bot/alliance/roster) доступен в том же контексте. Не подменяйте его анкетами players/cards.
- **Профиль.** GET [me/profile](https://zoya-acceptance-fxla.onrender.com/api/v1/bot/me/profile) в личке игрока. Для PATCH используйте If-Match с revision в двойных кавычках и новый Idempotency-Key. Установите tier в F2P, перечитайте версию, отправьте `{"tier":null}`. Проверьте удаление свойства и сохранность прочих полей. Не вызывайте DELETE для очистки одного поля. Из двух разных записей с общей исходной версией вторая получит 412.
- **Экспорт.** GET [alliance/export](https://zoya-acceptance-fxla.onrender.com/api/v1/bot/alliance/export) от офицера в личке возвращает XLSX. В офицерской группе ожидается 403. Колонки — ID, Nickname, Unit, Stars, Commander, Adjutant. Выгрузка относится к личным анкетам с согласием.
- **Импорт.** Дмитрий подготовил синтетический снимок. Первое принятие выполняет R4/R5 в личке через alliance/import. Штатные обновления применяются автоматически. Подозрительные изменения остаются в preview с reviewReason. Повторный тест отправителя — только по согласованию с Дмитрием на синтетических данных.

При ошибке передайте Дмитрию время UTC, маршрут, код HTTP, requestId и ожидаемый результат. Не отправляйте ключи, содержимое анкет или заголовки авторизации. Этот стенд не подтверждает миграцию реальных данных, статистику Afuns и доставку в Telegram.
