## DI: зависимости как граф
Depends описывает callable, чей результат передают обработчику. FastAPI разрешает подзависимости и автоматически объединяет их параметры в OpenAPI. В одном запросе результат одной и той же зависимости по умолчанию кешируется в рамках ключа зависимости; use_cache=False заставляет выполнить её снова. Depends подходит для аутентификации, settings, session и сервисов. Вызов доменной функции вне HTTP не должен зависеть от механизма Depends.

```python-backend
from fastapi import Depends, FastAPI
from typing import Annotated

app = FastAPI()


def page_limit() -> int:
    return 20


Limit = Annotated[int, Depends(page_limit)]


@app.get("/items")
def items(limit: Limit):
    return {"limit": limit}
```

## Ресурсы через yield и области жизни
Dependency с yield похожа на context manager: до yield acquire, после — cleanup. Используйте try/finally, исключения не проглатывайте, иначе исходный отказ теряется. Область request обычно охватывает ответ (важно для streaming); scope="function" завершает зависимость после обработчика до отправки ответа. Уточняйте ограничения scope по версии FastAPI, в частности долгоживущая зависимость не может полагаться на более короткоживущую при cleanup.

```python-backend
from collections.abc import Iterator
from fastapi import Depends, FastAPI
from typing import Annotated

app = FastAPI()


def buffer() -> Iterator[list]:
    state = []
    try:
        yield state
    finally:
        state.clear()


@app.get("/")
def endpoint(items: Annotated[list, Depends(buffer)]):
    items.append("request")
    return {"count": len(items)}
```

## Lifespan и общий пул
Создавайте общий AsyncClient, ML-модель или engine в lifespan, закрывайте при shutdown. Ресурс создаётся на процесс, поэтому worker count умножает connection pools и размер загруженной модели. Не выполняйте startup побочные эффекты в импорте модуля; тесты должны иметь управляемый lifecycle.

```python-backend
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
import httpx


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with httpx.AsyncClient(timeout=2.0) as client:
        app.state.client = client
        yield


app = FastAPI(lifespan=lifespan)


@app.get("/ready")
def ready(request: Request):
    return {"ready": not request.app.state.client.is_closed}
```

## APIRouter, композиция и зависимости уровня группы
Разделяйте по возможностям: orders/router.py, users/router.py; app фабрика включает routers. Router dependencies выполняются для всех маршрутов, даже если значение не передано как параметр обработчика. Общая проверка аутентификации не заменяет авторизацию на конкретных объектах. Callable dependencies с параметризованным __call__ подходят для scopes; singleton не должен хранить состояние запроса.

```python-backend
from fastapi import APIRouter, FastAPI

orders = APIRouter(prefix="/orders", tags=["orders"])


@orders.get("/{order_id}")
def find(order_id: int):
    return {"id": order_id}


def create_app():
    app = FastAPI()
    app.include_router(orders)
    return app
```

## Тестируемая сборка и ownership
Инъекция интерфейса через конструктор сервиса позволяет тестировать его чистым Python; HTTP dependency создает его на запрос, внедряет репозиторий. TestClient с app.dependency_overrides подменяет исходный callable; после теста обязательно удалить override (fixture finally) или создать новое приложение. Для async ресурсов нельзя передавать AsyncSession между конкурентными tasks. Сохраняйте таблицу ownership: app owns pool, request owns session, service owns transaction, domain не знает HTTP.
