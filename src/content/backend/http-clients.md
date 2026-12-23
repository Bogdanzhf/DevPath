## Клиенты, соединения и пул
HTTPX предоставляет Client и AsyncClient; оба поддерживают pool, cookie, заголовки и transport. Повторное создание клиента убирает keep-alive и создаёт лишние TLS handshakes. Общий AsyncClient открывают в lifespan и закрывают aclose/async with. Не разделяйте AsyncClient между event loops без гарантии библиотеки. Ограничивайте число соединений и одновременных запросов.

```python-backend
import httpx

limits = httpx.Limits(max_connections=40, max_keepalive_connections=20)
timeout = httpx.Timeout(5.0, connect=1.0, pool=0.5)
with httpx.Client(
    base_url="https://example.test", limits=limits, timeout=timeout
) as client:
    print(client.base_url)
```

## Requests и aiohttp

Requests — распространённый синхронный клиент. Session переиспользует соединения и cookies; передавай timeout=(connect,read), иначе запрос может ждать неопределённое время. Response.raise_for_status и закрытие потока при stream=True обязательны для управляемой интеграции. Не вызывай Requests напрямую из async event loop.

```python-backend
import requests

with requests.Session() as session:
    prepared = session.prepare_request(requests.Request("GET", "https://example.test/items", params={"limit": 20}))
    print(prepared.method, prepared.url)
```

aiohttp предоставляет async ClientSession, TCPConnector, ClientTimeout и потоковое чтение response.content.iter_chunked. Создавай ClientSession внутри event loop, закрывай через async with; используйте отдельное ограничение параллелизма и connector limit. HTTPX удобен единым sync/async API, aiohttp имеет развитую сетевую настройку и WebSocket-клиент. Выбор зависит от требований и существующего стека.

```python-backend
import asyncio
import aiohttp

async def main():
    timeout = aiohttp.ClientTimeout(total=3, sock_connect=1, sock_read=2)
    async with aiohttp.ClientSession(timeout=timeout) as session:
        print(session.closed)

asyncio.run(main())
```

## Таймауты и бюджет
Connect — установить соединение; read — ждать следующую порцию данных, write — отправить порцию, pool — получить слот. Эти параметры не являются общим дедлайном. Общий deadline можно обернуть asyncio.timeout; распределите бюджет между retries и другими зависимостями. При fan-out удерживайте лимит concurrency, при ошибке одного вызова определите fail-fast или partial response.

```python-backend
import asyncio
import httpx


async def get_json(client: httpx.AsyncClient, path: str):
    async with asyncio.timeout(3):
        response = await client.get(path)
        response.raise_for_status()
        return response.json()
```

## Повтор, backoff и circuit breaker
Retry возможен для transient failures, если операция безопасна по эффекту, соблюдены deadline и ограничение попыток. Для 429/503 учитывайте Retry-After (секунды или HTTP-date), добавляйте jitter к exponential backoff; не повторяйте validation errors и постоянные 4xx. Ошибка чтения после отправки POST неоднозначна: сервер мог изменить состояние. Нужен idempotency key или сверка результата. Breaker открывается при серии отказов, некоторое время пропускает меньше/ничего, затем ограниченная проба в half-open. Bulkhead отделяет конкурирующие зависимости лимитами и pool.

## Контракты клиента и тестирование
HTTP-клиент должен определить методы операций (fetch_user, reserve_stock), проверить статус и разобрать schema ответа, преобразовать ошибки транспорта и статуса в собственные типы. HTTPX HTTPStatusError отличается от RequestError; ошибка JSON или schema тоже отдельна. Для тестов MockTransport принимает request и возвращает Response без сети.

```python-backend
import httpx


def fake(request: httpx.Request) -> httpx.Response:
    assert request.url.path == "/users/1"
    return httpx.Response(200, json={"id": 1, "name": "Анна"})


with httpx.Client(
    transport=httpx.MockTransport(fake), base_url="https://example.test"
) as client:
    response = client.get("/users/1")
    response.raise_for_status()
    print(response.json())
```

## SSRF и вебхуки
Если endpoint принимает URL извне, это граница SSRF: allowlist схема/host/port, разрешение DNS и запрет private/loopback/link-local адресов, повторная проверка redirect и контроль egress. Фильтрации только строки URL недостаточно при DNS rebinding; используйте инфраструктурную политику. Webhook подписывают HMAC по точным байтам тела с timestamp, проверяют compare_digest, допустимое окно времени и replay ID. Запись ID и обработка события должны иметь атомарный контракт.

```python
import hashlib, hmac

secret = b"test-secret"
body = b'{"id":"evt1"}'
signature = hmac.new(secret, body, hashlib.sha256).hexdigest()
print(hmac.compare_digest(signature, signature))
```

## Реальный сценарий интеграции
Сервис заказов обращается к stock и billing. Внешние вызовы проходят через адаптеры, покрыты timeout, ограничением fan-out и тестами на 503/429, malformed JSON, потерю ответа и duplicate request. У клиента есть request ID, метрика длительности, статус/тип сбоя. Retry не удерживает транзакцию базы на время ожидания. При частичном результате определяют бизнес-компенсацию или сохраняют состояние для worker.
