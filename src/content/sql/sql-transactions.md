## ACID и границы транзакции

Atomicity — все изменения или ни одного. Consistency — сохранение заданных инвариантов. Isolation — правила видимости конкурентных действий. Durability — сохранение committed результата согласно гарантиям движка/настройкам. Транзакция начинается BEGIN и заканчивается COMMIT/ROLLBACK. Autocommit выполняет отдельные statements в собственных транзакциях, если явной транзакции нет.

```sql-script-operations
BEGIN;
UPDATE accounts SET balance_cents=balance_cents-1000 WHERE id=1;
UPDATE accounts SET balance_cents=balance_cents+1000 WHERE id=2;
INSERT INTO transfers VALUES('tr-1',1,2,1000);
COMMIT;
```

## ROLLBACK, SAVEPOINT и ошибки

ROLLBACK отменяет всю незавершённую транзакцию. SAVEPOINT создаёт точку, ROLLBACK TO отменяет поздние операции, RELEASE убирает точку. Поведение после statement error зависит от СУБД: PostgreSQL обычно переводит всю транзакцию в failed state до rollback, SQLite часто отменяет только statement. При корректной бизнес-операции проверяй affected rows и откатывай при нарушении условий.

```sql-script-operations
BEGIN;
UPDATE inventory SET available=available-1 WHERE sku='A';
SAVEPOINT s1;
UPDATE inventory SET available=0 WHERE sku='C';
ROLLBACK TO s1;
RELEASE s1;
COMMIT;
```

## Изоляция, аномалии и MVCC

Read Uncommitted допускает слабую изоляцию, Read Committed предотвращает dirty read, Repeatable Read обеспечивает стабильность ранее прочитанного в зависимости от реализации, Serializable эквивалентен последовательному порядку успешных транзакций. PostgreSQL Read Uncommitted реализуется как Read Committed, Repeatable Read предотвращает phantom reads, но возможны serialization anomalies. MVCC хранит версии строк, reader видит snapshot. SQLite сериализует записи, WAL позволяет readers во время writer, уровни не совпадают 1:1.

## Lost update, блокировки и optimistic locking

Два воркера читают balance=100, оба записывают balance=80, суммарное списание должно было дать 60. Атомарный UPDATE(balance=balance-20) или проверка версии предотвращают lost update. PostgreSQL SELECT ... FOR UPDATE блокирует выбранные строки до завершения транзакции. Deadlock/serialization failure требуют rollback и ограниченного retry всей транзакции. SQLite BEGIN IMMEDIATE заранее получает право на запись, второй writer может ждать/получить busy.

```sql-postgresql
BEGIN;
SELECT id,balance_cents FROM accounts WHERE id IN (1,2) ORDER BY id FOR UPDATE;
-- проверить остаток, выполнить UPDATE и INSERT с idempotency key
COMMIT;
```

## Идемпотентность и надёжный повтор

Для финансовой операции idempotency key должен храниться в той же транзакции, что изменение balances. Повтор с другим payload — конфликт. При таймауте клиента после commit состояние неопределённо для него, можно безопасно узнать результат по ключу. Outbox хранит событие и бизнес-эффект атомарно. Реальный transfer обрабатывает отсутствие счёта, недостаток остатка, rowcount и duplicate key; учебные SQL-скрипты моделируют конкретные проверяемые сценарии.

## Практика с конкурентностью

Браузер создаёт отдельную in-memory SQLite на запуск, поэтому проверяет состояние после явных транзакций и rollback, а не моделирует конкурентное выполнение нескольких соединений. Для фактического изучения isolation PostgreSQL позднее применим два реальных sessions. В текущей главе разберём модель двух транзакций и безопасные атомарные SQL-операции.
