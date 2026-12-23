## Пирамида тестов, границы и детерминизм
Unit проверяет доменное правило без I/O. Integration проверяет HTTP stack, ORM или внешнюю систему через контролируемый environment. Contract test проверяет совместимость интерфейса клиента и сервера; end-to-end проверяет продуктовый путь через реальную инфраструктуру. Главная цель — поймать релевантную регрессию. Контролируйте время, random seed, credentials, data и внешние вызовы.

```python
def discount(price, percent):
    if not (0 <= percent <= 100):
        raise ValueError(percent)
    return price * (100 - percent) // 100


assert discount(1000, 15) == 850
```

## pytest, fixtures и параметризация
Fixture через yield создаёт состояние и обеспечивает cleanup. Scope function обычно изолирует состояние теста, session scope выгоден для дорогой инфраструктуры при явной очистке данных. @pytest.mark.parametrize проверяет несколько boundary случаев. pytest.raises проверяет исключение и optionally match. monkeypatch временно заменяет attribute/env и откатывается. Mock проверяет исходящий контракт, не алгоритм сторонней библиотеки.

```python-backend
import pytest


@pytest.mark.parametrize("value, expected", [(0, 0), (2, 4), (-3, 9)])
def test_square(value, expected):
    assert value**2 == expected
```

## TestClient и проверка HTTP
FastAPI TestClient работает синхронно, проводит запросы через приложение. Контекст with включает lifespan. Проверяйте status, JSON shape, headers, отсутствие закрытых данных, 404/409/422. Тест 500 можно запускать с raise_server_exceptions=False, иначе TestClient пробросит exception. Для WebSocket используется websocket_connect. Для async теста HTTPX ASGITransport вызывает ASGI; lifecycle нужно управлять отдельно.

```python-backend
from fastapi import FastAPI
from fastapi.testclient import TestClient

app = FastAPI()


@app.get("/orders/{order_id}")
def find(order_id: int):
    return {"id": order_id}


with TestClient(app) as client:
    assert client.get("/orders/1").json() == {"id": 1}
    assert client.get("/orders/x").status_code == 422
```

## Подмена зависимостей и внешнего HTTP
dependency_overrides отображает исходный callable в fake. Очищайте после теста. Для внешнего HTTP используйте HTTPX MockTransport и сценарии статуса, таймаута, неверного JSON, повторной попытки. Для SQL создайте отдельную test DB, примените миграции, изолируйте транзакции. SQLite не доказывает поведении PostgreSQL по lock/типам/изоляции; серьёзные integration tests запускают на том же диалекте.

## Контрактная и негативная проверка
Для CRUD проверяйте schema и переходы; для Auth — отсутствие, просрочку, issuer/audience, недостаточные scopes и чужой tenant; для retry — duplicate и fail-after-commit; для streaming — лимит и disconnect. Добавьте тесты boundary 0, max, max+1 для page size/files. Property-based подход (Hypothesis) проверяет инварианты на широком наборе входов; flaky test диагностируется, а не скрывается бесконечными retry.

## CI, воспроизводимость и качество
Poetry lock фиксирует совместимые версии, CI выполняет install, ruff check/format, pytest, type checks, schema diff и сборку. Не запускайте тесты на production creds. Используйте временные fixtures для тестовых секретов. Coverage показывает исполненные строки/ветви, но высокий процент не гарантирует корректный контракт. Для API полезнее проверить критические ошибки и переходы, чем гнаться за числом без смысла.
