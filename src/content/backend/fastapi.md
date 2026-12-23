## ASGI и путь выполнения запроса
FastAPI использует Starlette для маршрутизации/ASGI и Pydantic для моделей. Uvicorn обслуживает сокеты и переводит сетевые события в ASGI. ASGI-приложение — callable (scope, receive, send): scope описывает запрос/соединение, receive получает события, send отправляет ответ. Lifespan — отдельный тип scope для startup/shutdown. WSGI модель синхронна, ASGI поддерживает async и длительные протоколы.

```python
async def app(scope, receive, send):
    if scope["type"] != "http":
        return
    await send(
        {
            "type": "http.response.start",
            "status": 200,
            "headers": [(b"content-type", b"text/plain")],
        }
    )
    await send({"type": "http.response.body", "body": b"OK"})
```

## Устройство приложения и маршрутов
Создайте pyproject из лабораторной среды DevPath, выполните poetry install. Файл main.py:

```python-backend
from fastapi import FastAPI, Path, Query
from typing import Annotated

app = FastAPI(title="Orders", version="1.0.0")


@app.get("/orders/{order_id}")
async def get_order(
    order_id: Annotated[int, Path(gt=0)],
    include_items: Annotated[bool, Query()] = False,
):
    return {"id": order_id, "include_items": include_items}
```

Запуск разработки: poetry run uvicorn main:app --reload. Swagger UI обычно /docs, ReDoc /redoc, OpenAPI /openapi.json. Совпадающие маршруты проверяются в порядке регистрации: статический /users/me перед /users/{id}. Router prefix объединяет URL, tags группируют операции для документации.

## Path, Query, Header, Cookie, Body
FastAPI определяет path-параметры по шаблону URL, простые скалярные параметры обычно из query, модели Pydantic — из тела запроса. Для явности Annotated и маркеры Query, Path, Body, Header, Cookie. Query обрабатывает repeated params в list при объявлении типа и Query; Header преобразует underscore в hyphen по умолчанию. Body(embed=True) меняет форму JSON. Ограничения описываются в OpenAPI и применяются до входа в обработчик.

```python-backend
from fastapi import FastAPI, Header
from typing import Annotated

app = FastAPI()


@app.get("/trace")
def trace(x_request_id: Annotated[str | None, Header()] = None):
    return {"request_id": x_request_id}
```

## Ответы, сериализация и ошибки
response_model или возвращаемая аннотация описывает публичное тело ответа. FastAPI валидирует и фильтрует результат; это помогает не отдавать хеш пароля, хотя бизнес-проверка прав необходима отдельно. status_code задаёт основной ответ; дополнительные responses описывают schema, не реализуют обработку автоматически. HTTPException завершает выполнение соответствующим статусом. Для 204 используйте Response без тела.

```python-backend
from fastapi import FastAPI, HTTPException, Response
from pydantic import BaseModel


class OrderOut(BaseModel):
    id: int
    state: str


app = FastAPI()


@app.get("/orders/1", response_model=OrderOut)
def order():
    return {"id": 1, "state": "paid", "internal_cost": 50}


@app.delete("/orders/{order_id}", status_code=204)
def delete(order_id: int):
    if order_id != 1:
        raise HTTPException(404, "Заказ не найден")
    return Response(status_code=204)
```

## Sync, async и ресурсы
async def выполняется в event loop и должен отдавать управление на await I/O. Прямой вызов requests.get, time.sleep или тяжёлого CPU-кода внутри async endpoint блокирует loop. FastAPI выполняет sync def endpoints и sync зависимости в threadpool; это ограниченный ресурс и не превращает sync драйвер в async. Для CPU-задач используйте процесс или внешний worker. Не создавайте AsyncClient на каждый вызов; pool принадлежит lifespan или ресурсной зависимости.

## Контрактная проверка и запуск
TestClient посылает HTTP-запросы приложению в процессе, включая middleware и валидацию. Оборачивайте клиент в with при использовании lifespan. AsyncClient с ASGITransport полезен, если тест сам async и живёт в одном loop; lifespan нужно запустить отдельно. Проверьте /openapi.json и возврат 422 на path ID неправильного типа. В production запускают сервер без --reload, с явной конфигурацией доступа, timeouts и числом процессов, временем shutdown и доверенным прокси.
