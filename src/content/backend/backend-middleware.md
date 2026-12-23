## Порядок ASGI middleware
Middleware оборачивает ASGI callable и видит scope, receive, send. Для HTTP scope содержит method, path, headers; тело приходит через receive events. Не читайте тело без ограничения — stream может быть большим. Пример добавления заголовка к ответу без буферизации:

```python
class MarkerMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_with_marker(message):
            if message["type"] == "http.response.start":
                message = {
                    **message,
                    "headers": [*message["headers"], (b"x-marker", b"devpath")],
                }
            await send(message)

        await self.app(scope, receive, send_with_marker)
```

Порядок вложения влияет на видимость ошибок и времени обработки: внешняя обёртка получает запрос раньше и ответ позже. BaseHTTPMiddleware удобен для типичных HTTP-операций, pure ASGI лучше управляет потоковыми ответами и распространением contextvars.

## Request ID и контекст
Request ID должен быть ограниченной длины и допустимого формата, либо генерироваться сервером; доверяйте ID только согласованным upstream. Сохраните ContextVar token и reset в finally. ContextVar привязан к контексту задачи, при создании task наследуется снимок. Фоновой работе передавайте контекст явно, не полагайтесь на состояние глобальной переменной.

```python
from contextvars import ContextVar
from uuid import uuid4

request_id = ContextVar("request_id", default="-")
token = request_id.set(uuid4().hex)
try:
    print(request_id.get())
finally:
    request_id.reset(token)
```

## Обработка ошибок и Problem Details
HTTPException предназначен для предсказуемого HTTP-ответа; RequestValidationError — валидация входа. Ошибки сериализации выхода и необработанные исключения обычно обозначают проблему сервера, их не следует автоматически превращать в 422. DomainError преобразуют в HTTP на границе, логируя причину с контекстом.

```python-backend
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse


class Conflict(Exception):
    pass


app = FastAPI()


@app.exception_handler(Conflict)
async def conflict(request: Request, exc: Conflict):
    return JSONResponse(
        {"type": "urn:problem:conflict", "title": "Конфликт", "status": 409},
        status_code=409,
        media_type="application/problem+json",
    )
```

После отправки http.response.start статус уже нельзя изменить; при исключении в stream нужно завершить соединение/протокол согласно контракту и записать ошибку.

## CORS и политика браузера
Origin = scheme + host + port. Браузер применяет Same Origin Policy и CORS к cross-origin запросам; preflight OPTIONS спрашивает разрешённый метод/headers. Настраивайте точный allow_origins, allow_methods, allow_headers; при credentials избегайте wildcard. CORS не является серверной авторизацией: curl и чужой сервер могут обращаться напрямую.

```python-backend
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://app.example.test"],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)
```

## Ограничения запросов, прокси и диагностика
Лимит размера тела задаётся на gateway и в потоковой обработке приложения, учитывайте Content-Length и actual bytes. TrustedHostMiddleware помогает ограничить доверенные Host; HTTPSRedirectMiddleware полезен при корректной передаче scheme от доверенного прокси. Middleware для latency измеряет монотонный clock и при необходимости завершение последнего body frame. Тестируйте middleware на обычном HTTP, 4xx, 5xx, preflight, streaming и параллельных запросах: каждая стадия может менять поведение.
