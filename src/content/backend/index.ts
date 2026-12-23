import type { Question } from '../../curriculum';
import { parseSections, type Detail } from '../python-core';
const files = import.meta.glob<string>('./*.md', { eager:true, query:'?raw', import:'default' });
const source = (label:string, href:string) => ({label, href});
function q(prompt:string, answer:string, wrong:string[], explanation:string):Question {
  const options=[...wrong];
  const position=Array.from(prompt).reduce((sum,char)=>sum+char.charCodeAt(0),0)%(wrong.length+1);
  options.splice(position,0,answer);
  return {prompt, options, answer, explanation};
}
function detail(id:string,objectives:string[],sources:Detail['sources'],questions:Question[]):Detail {
  return {sections:parseSections(files['./'+id+'.md']), objectives,sources,questions,version:'Python 3.14 · Backend'};
}
export const backendDetails:Record<string,Detail> = {
  "http": detail("http", ["Диагностировать DNS, TCP, TLS и HTTP независимо","Применять HTTP-семантику и таймауты","Понимать ограничения прокси и keep-alive"], [
    source("RFC 9110 — HTTP Semantics", "https://www.rfc-editor.org/rfc/rfc9110.html"),
    source("RFC 9112 — HTTP/1.1", "https://www.rfc-editor.org/rfc/rfc9112.html"),
    source("Python socket", "https://docs.python.org/3.14/library/socket.html"),
    source("RFC 8446 — TLS 1.3", "https://www.rfc-editor.org/rfc/rfc8446.html")
  ], [
    q("recv(1024) гарантирует одно полное прикладное сообщение?", "Нет, TCP передаёт поток байтов", ["Да","Да, кроме TLS"], "Нужен framing и цикл чтения."),
    q("Чем HTTP/2 улучшает передачу запросов?", "Мультиплексирует streams", ["Отключает TCP","Каждый запрос создаёт TLS"], "Несколько streams используют соединение."),
    q("Что означает статус 304?", "Представление не изменилось", ["Сервер создал запись","Нужно повторно отправить POST"], "Conditional GET может переиспользовать кеш."),
    q("Где заканчивается TLS при TLS termination?", "На reverse proxy", ["Всегда в Python","Всегда в браузере"], "До upstream идёт отдельное соединение."),
    q("Что следует проверять при ошибке сертификата?", "Цепочку доверия и имя хоста", ["Отключить проверку","Только HTTP статус"], "Именно эти проверки обеспечивают identity сервера.")
  ]),
  "api-design": detail("api-design", ["Выбирать методы, статусы и контракты","Реализовать пагинацию, ETag и идемпотентность","Проектировать версионируемые ошибки"], [
    source("RFC 9110", "https://www.rfc-editor.org/rfc/rfc9110.html"),
    source("RFC 9457 — Problem Details", "https://www.rfc-editor.org/rfc/rfc9457.html"),
    source("OpenAPI Specification", "https://spec.openapis.org/oas/latest.html")
  ], [
    q("Какой статус у нового ресурса?", "201 Created", ["204 No Content","401 Unauthorized"], "Location может указывать созданный URI."),
    q("Как защитить обновление от lost update?", "If-Match и атомарная проверка версии", ["GET перед любым PUT без блокировки","Случайный request ID"], "Условие проверяется в момент записи."),
    q("Что значит повторный key с другим телом?", "Конфликт idempotency key", ["Всегда повторить операцию","Удалить историю"], "Fingerprint должен совпадать."),
    q("Почему cursor включает ID?", "Чтобы задать полный устойчивый порядок", ["Для шифрования","Для ускорения DNS"], "ID разрешает ties при одинаковом времени."),
    q("Что означает PATCH с явным null?", "Зависит от контракта, отличается от отсутствующего поля", ["Всегда игнорировать","Всегда создать ресурс"], "Нужно различать присутствие ключа.")
  ]),
  "fastapi": detail("fastapi", ["Понимать ASGI и event loop","Реализовать маршруты, параметры и публичные DTO","Запускать и тестировать HTTP-приложение"], [
    source("FastAPI Tutorial", "https://fastapi.tiangolo.com/tutorial/"),
    source("ASGI Specification", "https://asgi.readthedocs.io/en/latest/specs/main.html"),
    source("FastAPI Response Model", "https://fastapi.tiangolo.com/tutorial/response-model/")
  ], [
    q("Как ASGI отправляет HTTP-ответ?", "События response.start и response.body", ["Возврат строки обязателен","Через SQL"], "Статус и headers отправляются до тела."),
    q("Где выполняется обычный def endpoint?", "В threadpool FastAPI/Starlette", ["На GPU","В новом процессе для каждого запроса"], "Sync обработчик не блокирует loop напрямую."),
    q("Что даёт response_model?", "Проверяет и фильтрует выходные данные", ["Проверяет права на объект","Автоматически коммитит БД"], "DTO задаёт публичный контракт."),
    q("Что произойдёт при невалидном int path?", "422 при стандартной обработке", ["200","503"], "Вход валидируется до вызова обработчика."),
    q("Что нельзя делать в async endpoint при высокой нагрузке?", "Вызывать блокирующее I/O напрямую", ["await AsyncClient.get","await asyncio.sleep"], "Синхронный I/O задерживает остальные tasks.")
  ]),
  "pydantic": detail("pydantic", ["Валидировать и сериализовать DTO","Применять validators, unions и TypeAdapter","Корректно обрабатывать PATCH и настройки"], [
    source("Pydantic Models", "https://docs.pydantic.dev/latest/concepts/models/"),
    source("Валидаторы", "https://docs.pydantic.dev/latest/concepts/validators/"),
    source("Serialization", "https://docs.pydantic.dev/latest/concepts/serialization/"),
    source("Settings", "https://docs.pydantic.dev/latest/concepts/pydantic_settings/")
  ], [
    q("Можно ли опустить поле str | None без default?", "Нет, оно обязательное, но допускает None", ["Да всегда","Только при strict=True"], "В v2 nullable и required независимы."),
    q("Как различить отсутствующее поле от null?", "model_dump(exclude_unset=True)", ["model_dump(exclude_none=True)","str(model)"], "exclude_unset опирается на fields_set."),
    q("Как проверять зависимость start/end?", "model_validator(mode='after')", ["field_serializer","json.dumps"], "Оба поля уже разобраны."),
    q("model_copy(update=...) валидирует update?", "Нет", ["Да всегда","Только для int"], "Повторно валидируйте недоверенные данные."),
    q("Когда применять TypeAdapter?", "Для валидации произвольного типизированного объекта", ["Для сетевых соединений","Для хранения пароля"], "Например list[DTO] без обёртки BaseModel.")
  ]),
  "dependencies": detail("dependencies", ["Владеть графом Depends и scope","Управлять ресурсами через yield и lifespan","Собирать тестируемые router и сервисы"], [
    source("Dependency injection", "https://fastapi.tiangolo.com/tutorial/dependencies/"),
    source("Advanced dependencies", "https://fastapi.tiangolo.com/advanced/advanced-dependencies/"),
    source("Lifespan", "https://fastapi.tiangolo.com/advanced/lifespan/")
  ], [
    q("Когда создаётся пул клиента в lifespan?", "При startup каждого процесса приложения", ["При каждом запросе","В момент сборки JS"], "Ресурс имеет app/process lifetime."),
    q("Где закрывать ресурс yield dependency?", "В finally после yield", ["В глобальной переменной","Не закрывать"], "Cleanup выполняется при исключении."),
    q("Что делает use_cache=False?", "Не переиспользует сохранённый результат зависимости", ["Отключает Redis","Отключает OpenAPI"], "Управляет request-local caching."),
    q("Как подменить зависимость в тесте?", "app.dependency_overrides[callable]", ["Заменить URL клиента","Перезаписать HTTPException"], "Ключ — исходный callable."),
    q("Кому принадлежит AsyncSession?", "Конкретной единице работы", ["Всем concurrent tasks","Общему глобальному объекту"], "Сессия изменяет состояние и не разделяется между tasks.")
  ]),
  "backend-middleware": detail("backend-middleware", ["Понимать порядок ASGI обёрток","Коррелировать запросы и обрабатывать ошибки","Настраивать CORS и ограничения"], [
    source("Starlette Middleware", "https://www.starlette.io/middleware/"),
    source("FastAPI Handling Errors", "https://fastapi.tiangolo.com/tutorial/handling-errors/"),
    source("CORS", "https://fastapi.tiangolo.com/tutorial/cors/")
  ], [
    q("Можно ли изменить status после response.start?", "Нет", ["Да через JSONResponse","Да через Header"], "Заголовки уже отправлены."),
    q("Зачем reset ContextVar в finally?", "Восстановить предыдущий контекст", ["Очистить все процессы","Сбросить Redis"], "Не допускает утечку request state."),
    q("CORS защищает API от curl?", "Нет", ["Да при allow_credentials","Да при OPTIONS"], "Это политика браузера."),
    q("Ошибка ответа DTO обычно какой класс?", "Ошибка сервера", ["Ошибка клиента 422","Всегда 404"], "Backend нарушил свой выходной контракт."),
    q("Что должен делать ASGI middleware для чужого scope?", "Передать его вложенному приложению", ["Положить в БД","Всегда возвратить 200"], "HTTP, websocket и lifespan могут отличаться.")
  ]),
  "http-clients": detail("http-clients", ["Настраивать HTTPX pool и timeouts","Выбирать retry и обработку отказов","Тестировать интеграции и проверять webhook"], [
    source("HTTPX transports", "https://www.python-httpx.org/advanced/transports/"),
    source("HTTPX timeouts", "https://www.python-httpx.org/advanced/timeouts/"),
    source('Requests: advanced usage','https://requests.readthedocs.io/en/latest/user/advanced/'),
    source('aiohttp: client API','https://docs.aiohttp.org/en/stable/client_reference.html'),
    source("RFC 9110", "https://www.rfc-editor.org/rfc/rfc9110.html")
  ], [
    q("Какая стоимость создания клиента на каждый запрос?", "Теряются преимущества pooling", ["Пропадает валидация TLS","Удваивается JSON"], "Соединения и TLS устанавливаются повторно."),
    q("Read timeout — это общий deadline?", "Нет, обычно ограничение ожидания чтения", ["Да всегда","Только при HTTP/3"], "Общий бюджет задают отдельно."),
    q("Можно ли автоматически retry POST после read timeout?", "Только при гарантии идемпотентности/сверке результата", ["Всегда","Никогда при любом POST"], "Внешняя операция могла завершиться."),
    q("Как тестировать без внешней сети?", "MockTransport", ["Отключить проверку SSL","Поменять DNS наугад"], "Transport получает такой же Request."),
    q("Что предотвращает webhook replay?", "Допустимый timestamp и атомарная дедупликация ID", ["Сам HMAC без контекста","HTTPS без проверки времени"], "Подлинное сообщение можно повторить.")
  ]),
  rpc: detail('rpc', ['Проектировать версионируемые .proto контракты','Реализовать unary и streaming RPC','Обрабатывать deadline, status и cancellation'], [
    source('gRPC Python','https://grpc.io/docs/languages/python/basics/'),
    source('Protocol Buffers proto3','https://protobuf.dev/programming-guides/proto3/'),
    source('gRPC deadlines','https://grpc.io/docs/guides/deadlines/'),
    source('gRPC status codes','https://grpc.io/docs/guides/status-codes/')
  ], [
    q('Что задаёт идентичность поля в protobuf wire format?','Числовой тег',['Положение строки','Python имя класса'],'Удалённые номера помечают reserved.'),
    q('Что даёт unary RPC?','Один запрос и один ответ',['Два бесконечных потока','Только заголовок'],'Streaming имеет другие кардинальности.'),
    q('Как сообщить отсутствие ресурса в gRPC?','StatusCode.NOT_FOUND',['HTTPException в handler grpc','Всегда OK с пустым телом'],'RPC статус входит в контракт.'),
    q('Гарантирует ли cancellation откат уже выполненной транзакции?','Нет',['Да всегда','Да для TLS'],'Клиент может не получить результат завершившейся операции.'),
    q('Что требуется для теста gRPC сервера?','Управляемый канал, deadline и закрытие ресурсов',['Production доступ','Открытый внешний порт'],'Локальный loopback с динамическим портом подходит для integration tests.')
  ]),
  "security": detail("security", ["Различать authn, authz, OAuth и OIDC","Проверять токены и права на объекты","Проектировать безопасные credential flows"], [
    source("RFC 9700", "https://www.rfc-editor.org/rfc/rfc9700.html"),
    source("OWASP API Security Top 10", "https://owasp.org/www-project-api-security/"),
    source("FastAPI Security", "https://fastapi.tiangolo.com/tutorial/security/"),
    source("PyJWT", "https://pyjwt.readthedocs.io/en/stable/")
  ], [
    q("OAuth 2.0 прежде всего решает?", "Делегированную авторизацию", ["Шифрование диска","Выполнение SQL"], "OIDC добавляет аутентификацию."),
    q("Как новый публичный клиент получает access token?", "Authorization Code + PKCE", ["Implicit flow","Password grant"], "PKCE связывает обмен code с инициатором."),
    q("Достаточно ли jwt.decode без проверки подписи?", "Нет", ["Да при HTTPS","Да при длинном sub"], "Нужны подпись, алгоритм и claims."),
    q("Какая проверка предотвращает BOLA?", "Права на конкретный объект и tenant", ["Проверка типа int ID","CORS"], "Доступ проверяется для каждого ID."),
    q("Что использовать для хеша пароля?", "Argon2id с salt и адаптивной стоимостью", ["Один SHA256","base64"], "Пароль атакуют offline после утечки БД.")
  ]),
  "backend-storage": detail("backend-storage", ["Определять границу транзакции","Использовать SQLAlchemy 2.0 sync/async","Защищать инварианты под concurrency"], [
    source("SQLAlchemy ORM", "https://docs.sqlalchemy.org/en/20/orm/"),
    source("SQLAlchemy asyncio", "https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html"),
    source("Alembic", "https://alembic.sqlalchemy.org/en/latest/")
  ], [
    q("Session — объект для всех запросов?", "Нет, единица работы", ["Да","Да если async"], "Общее состояние создаёт гонки."),
    q("Почему SELECT до INSERT не гарантирует уникальность?", "Два запроса могут увидеть отсутствие одновременно", ["SELECT блокирует все таблицы","INSERT всегда заменяет"], "Нужен unique constraint."),
    q("Как предотвратить lost update optimistic locking?", "UPDATE с проверкой ожидаемой версии", ["Случайный ETag без версии","Новый engine в каждом запросе"], "Проверка атомарна."),
    q("После IntegrityError когда можно вновь использовать сессию?", "После rollback", ["Сразу","После sleep"], "Неудачная транзакция должна быть завершена."),
    q("Что выполняет create_all?", "Создаёт недостающие таблицы", ["Полноценные миграции","Автоматический backfill"], "Для эволюции schema нужны migrations.")
  ]),
  "architecture": detail("architecture", ["Отделять transport и domain","Определять use cases, порты и boundaries","Выбирать модульный монолит или распределённый сервис"], [
    source("FastAPI bigger applications", "https://fastapi.tiangolo.com/tutorial/bigger-applications/"),
    source("Martin Fowler — Microservices", "https://martinfowler.com/articles/microservices.html"),
    source("Martin Fowler — CQRS", "https://martinfowler.com/bliki/CQRS.html")
  ], [
    q("Где содержится правило допустимого перехода заказа?", "В доменной модели/сервисе", ["В CSS","В зависимости HTTPX"], "Правило должно работать вне HTTP."),
    q("Что такое composition root?", "Место сборки конкретных зависимостей", ["SQL root account","URL корня"], "В остальных слоях используют интерфейсы."),
    q("CQRS обязательно требует две БД?", "Нет", ["Да всегда","Только MongoDB"], "Разделение моделей чтения и записи может быть логическим."),
    q("Как обеспечить согласованность шагов разных сервисов?", "Локальные транзакции, saga и компенсации", ["Один global Python lock","Просто retry всех POST"], "Сеть не даёт общей атомарной транзакции."),
    q("Где преобразовать domain error в 409?", "На HTTP transport boundary", ["В доменной сущности","На этапе импорта Python"], "Домен не зависит от HTTP.")
  ]),
  "backend-cache": detail("backend-cache", ["Проектировать cache-aside и ключи","Устранять stampede и ограничивать нагрузку","Измерять кэш и корректность stale данных"], [
    source("Redis caching", "https://redis.io/docs/latest/develop/use/client-side-caching/"),
    source("Redis SET", "https://redis.io/docs/latest/commands/set/"),
    source("RFC 9111", "https://www.rfc-editor.org/rfc/rfc9111.html")
  ], [
    q("Достаточно ли TTL для немедленной согласованности?", "Нет", ["Да всегда","Да при 1s"], "До expiry возможны stale данные."),
    q("Почему token bucket допускает burst?", "Есть накопленная ёмкость", ["Всегда блокирует первые запросы","Хранит прошлый ответ"], "Короткие всплески ограничены capacity."),
    q("Что предотвращает stampede в одном процессе?", "Singleflight/keyed lock", ["Отключение TTL","Каждый запрос создаёт pool"], "Одна задача загружает ключ."),
    q("Что включить в ключ результата авторизованного запроса?", "Tenant и значимые параметры доступа", ["Только URL","Только текущую секунду"], "Иначе возможно раскрытие чужих данных."),
    q("Какая операция нужна distributed counter?", "Атомарное обновление в общем хранилище", ["Два независимых GET/SET","Перезапуск worker"], "Иначе конкурентные increments теряются.")
  ]),
  "backend-messaging": detail("backend-messaging", ["Понимать delivery и ACK","Реализовать идемпотентный consumer и outbox","Обрабатывать retry, DLQ и saga"], [
    source("RabbitMQ confirms", "https://www.rabbitmq.com/docs/confirms"),
    source("Transactional outbox", "https://microservices.io/patterns/data/transactional-outbox.html"),
    source("FastAPI Background Tasks", "https://fastapi.tiangolo.com/tutorial/background-tasks/")
  ], [
    q("Когда ACK при at-least-once?", "После надёжного сохранения результата", ["До обработки","При запуске процесса"], "Потерянный ACK может вызвать повтор."),
    q("Где записать outbox?", "В транзакции с доменным изменением", ["После HTTP ответа без гарантии","В переменной worker"], "Иначе возможна двойная запись."),
    q("Почему consumer всё равно идемпотентен с outbox?", "Relay может повторить publish", ["Broker никогда не хранит данные","JSON не уникален"], "Publish и mark не атомарны между системами."),
    q("Что хранить в DLQ?", "Событие, причину и метаданные для диагностики", ["Пароль пользователя","Только timestamp"], "Реплей должен быть управляемым."),
    q("Какой статус подходит асинхронной принятой команде?", "202 с ресурсом состояния", ["204 всегда","401"], "Выполнение будет завершено позже.")
  ]),
  "backend-streaming": detail("backend-streaming", ["Реализовать ограниченный stream и upload","Понимать SSE и WebSocket","Управлять backpressure и disconnect"], [
    source("FastAPI Custom Response", "https://fastapi.tiangolo.com/advanced/custom-response/"),
    source("FastAPI WebSockets", "https://fastapi.tiangolo.com/advanced/websockets/"),
    source("FastAPI Request Files", "https://fastapi.tiangolo.com/tutorial/request-files/"),
    source("WHATWG Server-sent events", "https://html.spec.whatwg.org/multipage/server-sent-events.html")
  ], [
    q("Почему нельзя менять статус после начала stream?", "Response headers уже отправлены", ["Генератор не поддерживает int","WebSocket закрыт"], "Завершайте поток согласно протоколу."),
    q("Как читать большой файл?", "Порциями с лимитом фактических байтов", ["await file.read() без лимита","По имени файла"], "В памяти не должен оказаться весь payload."),
    q("SSE поддерживает?", "Однонаправленные события от сервера", ["Полноценный двусторонний протокол","SQL JOIN"], "Команды клиента идут отдельными запросами."),
    q("Что делает bounded queue?", "Ограничивает буфер и создаёт backpressure", ["Увеличивает память без границ","Шифрует строки"], "Политика переполнения зависит от контракта."),
    q("Как сигнализируется отключение WebSocket?", "Событие disconnect/исключение WebSocketDisconnect", ["Любой 404","SIGINT для всех"], "Необходимо освобождать instance resources.")
  ]),
  "testing": detail("testing", ["Строить unit/integration/contract tests","Тестировать FastAPI и async-зависимости","Проверять граничные и конкурентные сценарии"], [
    source("pytest Fixtures", "https://docs.pytest.org/en/stable/how-to/fixtures.html"),
    source("FastAPI Testing", "https://fastapi.tiangolo.com/tutorial/testing/"),
    source("FastAPI Lifespan Testing", "https://fastapi.tiangolo.com/advanced/testing-lifespan/"),
    source("HTTPX transports", "https://www.python-httpx.org/advanced/transports/")
  ], [
    q("Как гарантировать lifespan с TestClient?", "with TestClient(app) as client", ["Создать только app","Запустить browser reload"], "Контекст вызывает startup и shutdown."),
    q("Где очистить dependency override?", "В fixture cleanup/finally", ["Никогда","В prod middleware"], "Изоляция исключает зависимость от порядка тестов."),
    q("Как проверить несколько граничных значений?", "pytest.mark.parametrize", ["sleep в тесте","Глобальное состояние"], "Каждый набор становится отдельным case."),
    q("Доказывает ли SQLite корректность PostgreSQL lock?", "Нет", ["Да всегда","Да при одинаковой таблице"], "Диалекты имеют разную concurrency semantics."),
    q("Как проверить 500 вместо проброса exception TestClient?", "raise_server_exceptions=False", ["verify=False","follow_redirects=False"], "Тогда возвращается сформированный response.")
  ]),
  "observability": detail("observability", ["Применять structured logs, metrics, tracing","Формулировать SLI/SLO и burn rate","Диагностировать dependency latency и ошибки"], [
    source("OpenTelemetry signals", "https://opentelemetry.io/docs/concepts/signals/"),
    source("Python logging", "https://docs.python.org/3.14/library/logging.html"),
    source("Google SRE — SLOs", "https://sre.google/sre-book/service-level-objectives/")
  ], [
    q("Что связывает spans разных сервисов?", "Trace context/trace ID", ["Имя процесса","Любой status"], "Контекст передаётся по границам."),
    q("Какие labels опасны для metrics?", "Уникальные user_id/request_id", ["Route template","Status class"], "Кардинальность растёт с каждым запросом."),
    q("Как считать burn rate?", "Доля плохих событий / допустимая доля", ["x100 latency","Число workers"], "Скорость относительно error budget."),
    q("Что подходит для p95 latency?", "Histogram/распределение длительности", ["Counter только","Хеш пароля"], "Процентили выводят из распределения."),
    q("Что не следует писать в logs?", "Access tokens и пароли", ["Код статуса","Route template"], "Telemetry не должна раскрывать секреты.")
  ]),
  "backend-production": detail("backend-production", ["Настраивать Uvicorn и жизненный цикл","Оценивать capacity и health checks","Планировать deploy, миграции и деградацию"], [
    source("FastAPI Deployment Concepts", "https://fastapi.tiangolo.com/deployment/concepts/"),
    source("Uvicorn Settings", "https://www.uvicorn.org/settings/"),
    source("Kubernetes probes", "https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/")
  ], [
    q("Чему равно max pool при 4 workers по 20?", "До 80 соединений", ["20","4"], "Ресурсы процессов независимы."),
    q("Для чего readiness?", "Определяет возможность принять трафик", ["Измеряет точность ML","Обновляет git"], "Unready исключают из routing."),
    q("Что происходит после SIGTERM?", "Graceful drain и cleanup в пределах срока", ["Бесконечное принятие запросов","Обязательный мгновенный kill"], "Сервис закрывает ресурсы и завершает inflight."),
    q("При λ=100 rps и W=0.2 s сколько inflight в среднем?", "20", ["500","0.2"], "L=λW для устойчивой системы."),
    q("Зачем expand-contract при rolling deployment?", "Старая и новая версия используют совместимую schema", ["Для увеличения размера JSON","Для отключения TLS"], "Breaking migration ломает одну из живущих версий.")
  ]),
};
