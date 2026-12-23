# Глава 4 — Backend-разработка

17 тем, 100 подробных разделов, 85 новых контрольных вопросов и 42 новых упражнения. В том числе шесть профессиональных лабораторных работ. Упражнения содержат проверяемые контракты, негативные сценарии, эталон и разбор.

| Тема | Основные материалы |
| --- | --- |
| HTTP и сети | DNS, TCP, TLS, HTTP/1.1–3, заголовки, прокси и диагностика |
| REST и API design | ресурсы, OpenAPI, HTTP статусы, Problem Details, keyset, If-Match, идемпотентность |
| FastAPI и ASGI | endpoints, параметры, DTO, sync/async, ASGI, запуск |
| Pydantic v2 | DTO, field/model validators, TypeAdapter, unions, Settings, PATCH |
| DI и lifecycle | Depends, scopes, yield, lifespan, APIRouter, подмены |
| Middleware | pure ASGI, контекст, CORS, ошибки, заголовки и ограничения |
| HTTP-клиенты | HTTPX, Requests, aiohttp, pooling, timeout, retry, SSRF, webhook |
| RPC | gRPC, protobuf, schema evolution, code generation, deadline, streaming |
| Безопасность | OAuth 2.0/OIDC, PKCE, JWT, Argon2id, RBAC, BOLA, CSRF, SSRF |
| Хранение | SQLAlchemy 2.0 Core/ORM, AsyncSession, транзакции, UoW, миграции |
| Архитектура | модульный монолит, DDD, порты, CQRS, микросервисы, saga |
| Кэширование | cache-aside, TTL, invalidation, stampede, Redis, token bucket |
| События | ACK, retry, DLQ, outbox, inbox, background jobs |
| Потоки | StreamingResponse, upload, SSE, WebSocket, backpressure |
| Тестирование | pytest, TestClient, MockTransport, overrides, contract tests |
| Наблюдаемость | logging, OpenTelemetry, correlation, RED, SLI/SLO, burn rate |
| Эксплуатация | Uvicorn, workers, pool budget, readiness, shutdown, deployment |

## Локальная практика

Учебная среда зафиксирована в `labs/backend/pyproject.toml` и `poetry.lock`. В UI можно скачать оба файла, решение с проверками и импортировать результат. На машине с установленным Poetry и CPython 3.14:

```bash
cd labs/backend
poetry install
poetry run python --version
```

Скачанный файл задания помести в эту папку и выполни `poetry run python be-lab-capstone.py` (или имя выбранного задания). После успешных проверок импортируй файл `be-lab-capstone-result.json` через карточку задания. Код запускается в CPython с реальными FastAPI, Pydantic, Starlette, HTTPX, SQLAlchemy, gRPC и другими зависимостями из lock. Тестовые HTTP вызовы идут через ASGI TestClient или MockTransport, gRPC использует loopback с временным портом. SQLite служит автономной учебной БД, расширенная работа с конкретными СУБД предусмотрена следующими модулями. FastAPI TestClient совместим с установленным HTTPX, хотя текущая версия Starlette предупреждает о переходе на httpx2.

## Профессиональные лабораторные

- API заказов с валидацией и идемпотентностью конкурентных запросов.
- Защищённое API с JWT, tenant isolation и правами на конкретный объект.
- Адаптер каталога с контролируемыми отказами, retry и проверкой upstream schema.
- Транзакционный outbox и идемпотентный consumer при повторной доставке.
- Эксплуатационный каркас с lifespan, health probes и корреляцией запросов.
- Сквозной персистентный сервис заказов с FastAPI, JWT, SQLAlchemy, уникальным idempotency key и transactional outbox.

Для средств эксплуатации есть интерактивные модели общего deadline при retry, token bucket и бюджета соединений на workers/replicas.

## Справочник

Каталог объединяет 7 570 имён CPython 3.14.10 и 12 275 имён из выбранных публичных пространств имён Backend-библиотек (FastAPI, Starlette, Pydantic, pydantic-settings, HTTPX, Requests, aiohttp, gRPC, Protobuf, SQLAlchemy, PyJWT, pwdlib, pytest, Uvicorn). Ключевые API имеют авторские русские объяснения и запускаемые примеры. Другие docstrings переведены локально с помощью Argos English→Russian 1.9 и CTranslate2, наиболее частые операции уточнены вручную. Сигнатуры и имена Python сохраняют оригинальную форму. Автоматический перевод может содержать неточности терминологии; официальная документация доступна в каждой записи. Каталог отражает выбранные установленные публичные namespaces, со ссылками на документацию соответствующей библиотеки.

`studiedApi` хранит только пользовательские отметки, экспорт и импорт прогресса сохраняют их вместе с остальными данными. Старые сохранения автоматически получают пустой список отметок без потери освоенных уроков и решений.

Для воспроизведения индексов запускать из корня DevPath:

```bash
python tools/generate_python_api.py
labs/backend/.venv/Scripts/python.exe tools/generate_backend_api.py
```

Для обновления переводов новые raw-индексы создаются с `--raw --output <файл>`, затем `tools/translate_api.py` принимает локальную модель en→ru и raw-индексы. Словарь переводов версиями фиксируется в репозитории. Модель и утилиты перевода не требуются при сборке сайта и его работе.

## Источники

Каждый урок содержит ссылки на первоисточники, в том числе [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html), [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html), [FastAPI](https://fastapi.tiangolo.com/), [Pydantic](https://docs.pydantic.dev/latest/), [SQLAlchemy 2.0](https://docs.sqlalchemy.org/en/20/), [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html), [gRPC](https://grpc.io/docs/languages/python/basics/) и [OpenTelemetry](https://opentelemetry.io/docs/concepts/signals/).
