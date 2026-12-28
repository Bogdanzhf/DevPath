## Очередь, broker и фоновые задачи
FastAPI BackgroundTasks выполняет работу после ответа в процессе сервера, но падение worker может потерять задачу. Для долговечной обработки используют broker (RabbitMQ, Kafka, Redis streams и т. п.) плюс отдельные workers. Queue распределяет работу между consumers; pub/sub доставляет нескольким подписчикам, partition/event log задаёт упорядочивание в partition. Выбор зависит от durability, routing, replay, throughput, latency.

## Delivery, ACK и идемпотентность
At-most-once допускает потерю, at-least-once допускает повтор, exactly-once имеет ограниченную область гарантий конкретной системы. После обработки commit, затем ACK; падение между ними приводит к повтору. Consumer хранит обработанный event_id в inbox вместе с бизнес-изменением в транзакции. Unique constraint защищает от параллельного дубликата.

```python
def apply_event(seen, balance, event):
    if event["id"] in seen:
        return balance
    seen.add(event["id"])
    return balance + event["delta"]


seen = set()
event = {"id": "e1", "delta": 100}
balance = apply_event(seen, 0, event)
print(apply_event(seen, balance, event))
```

Пример моделирует один процесс. В реальном consumer состояние и дедупликация сохраняются атомарно.

## Outbox и transactional publish
Проблема двойной записи: commit order, затем publish может упасть; publish до commit может породить ложное событие. Transactional outbox: доменное изменение и outbox row добавляются в одну транзакцию. Relay читает непереданные события, публикует и помечает delivered. Возможен повтор после publish до mark, поэтому consumer остаётся идемпотентным. Сохраняйте event id, aggregate id/version, type, schema version и correlation ID, timestamp.

## Retry, DLQ и порядок
Повтор ограничьте attempts, backoff и deadline. Poison message после ограниченного числа попыток попадает в DLQ вместе с причиной и метаданными, доступ для replay контролируется. Удалять message до надёжного сохранения результата опасно. Требование порядка между событиями одного aggregate обеспечивают partition key/version; глобальный порядок дорог. Consumer проверяет sequence, обрабатывает gap через retry/reconciliation.

## Saga и долгие операции
При заказе, оплате и бронировании состояние хранится явно: pending, reserved, paid, failed, compensation_pending. Orchestration управляет шагами из одного координатора, choreography использует события. Компенсация может не быть точной обратной операцией и тоже может отказать; её повторяют по idempotency key. Клиенту можно вернуть 202 + Location job resource, где GET показывает статус и результат.

## Практический pipeline
Сервис заказов создаёт order и OrderCreated в SQLite в одной транзакции; relay читает outbox, broker подаёт duplicate, consumer применяет событие ровно один раз по idempotency. Для интеграции с реальным брокером отдельно проверяются reconnect, visibility/ACK, retention, poison message, DLQ и мониторинг lag. Не сохраняйте токены и секреты в payload.


## Сбой между отправкой и ACK

Представь, что обработчик записал бонус и завершился до подтверждения сообщения. Брокер пришлёт событие повторно. Если отметить сообщение обработанным до записи бонуса отдельной транзакцией, сбой между записями приведёт к потере бонуса. Помести уникальную запись о событии и локальное изменение в одну транзакцию. Подтверждай сообщение после фиксации.

~~~python
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE credits(event_id TEXT PRIMARY KEY, amount INTEGER)")
for key, value in [("a", 30), ("a", 30), ("b", 20)]:
    with db:
        db.execute("INSERT INTO credits VALUES (?, ?) ON CONFLICT(event_id) DO NOTHING",
                   (key, value))
print(db.execute("SELECT SUM(amount) FROM credits").fetchone()[0])
db.close()
~~~

Журнал в примере сам служит балансом. Для отдельного счётчика меняй его только при фактической вставке. Один идентификатор с разными суммами требует расследования конфликта. При отправке во внешнюю систему локальная транзакция не охватывает сеть. Передавай устойчивый ключ идемпотентности и сверяй состояние операции после неопределённого ответа.
