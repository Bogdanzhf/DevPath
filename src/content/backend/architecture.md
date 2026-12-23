## Модульный монолит и границы
Организуйте код вокруг бизнес-возможностей: orders, inventory, payments, users. Внутри модуля transport (routers/DTO), application (use cases), domain (сущности/инварианты), adapters (DB, brokers, HTTP). Composition root создаёт зависимости. Слой domain не импортирует FastAPI, SQLAlchemy или HTTPX. Границы должны отражать необходимость изменения и ответственность; слишком много слоёв в CRUD увеличивает сложность.

```text
app/
  main.py                 # сборка приложения, lifespan
  orders/
    router.py             # HTTP
    schemas.py            # DTO
    service.py            # сценарии
    domain.py             # состояние и правила
    ports.py              # протоколы доступа
    repository.py         # реализация SQLAlchemy
  infrastructure/
    settings.py
    db.py
tests/
```

## Domain model, сервис и порты
Entity имеет identity и жизненный цикл, value object сравнивается по значению, aggregate защищает инвариант внутри границы транзакции. Domain service — правило без естественного владельца; application service координирует внешние вызовы и транзакцию. Repository возвращает доменные сущности/записи по контракту. Используйте Protocol для dependency inversion, реализации могут быть memory, SQL, external API.

```python
from dataclasses import dataclass
from typing import Protocol


@dataclass
class Order:
    id: int
    state: str = "draft"

    def pay(self):
        if self.state != "draft":
            raise ValueError("Нельзя оплатить")
        self.state = "paid"


class OrderRepository(Protocol):
    def get(self, order_id: int) -> Order | None: ...
    def save(self, order: Order) -> None: ...


def pay(repo: OrderRepository, order_id: int):
    order = repo.get(order_id)
    if order is None:
        raise LookupError(order_id)
    order.pay()
    repo.save(order)
```

## Ошибки, DTO, transaction boundary
Validation DTO отвечает за форму, domain — за бизнес-правило, DB constraint — за глобальную конкурентную целостность. Ошибку domain преобразуют на transport boundary. Единица работы охватывает несколько репозиториев и commit только после проверок. Разделяйте внешнюю сетевую операцию и локальную транзакцию через события или состояние.

## DDD, CQRS и выбор архитектуры
Bounded context обладает собственной моделью предметной области и языком. Context map описывает связи: contracts, anti-corruption layer, shared kernel. CQRS разделяет операции записи и чтения по моделям; отдельная БД или Event Sourcing не обязательны. Event Sourcing хранит события как источник истины, требует versioning/replay, snapshots, handling duplicates. Выбирайте по полезности: CRUD не обязан становиться event sourced.

## Microservices и distributed boundaries
Микросервис имеет отдельно развёртываемую ответственность, контракт и ownership данных. Плюсы независимого scaling и deploy оплачиваются сетью, latency, диагностиками, совместимостью schema и согласованностью. Не делайте синхронный distributed transaction через несколько сервисов. Saga связывает локальные транзакции, compensation отражает бизнес-отмену, а не физический rollback.

## Архитектурное решение на примере API заказов
Заказы принимают команды PlaceOrder/CancelOrder; inventory резервирует количество, payments отвечает за оплату. Сначала модульный монолит с адаптерами. При масштабе выделяют отдельный inventory сервис; сохраните контракт idempotency, событие ReservationConfirmed и состояние pending/failed. Запишите ADR: контекст, варианты, выбранный вариант, последствия, показатели пересмотра. Тестируйте перенос через contract tests.
