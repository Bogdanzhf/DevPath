## INSERT и выбор столбцов

INSERT INTO table(columns) VALUES(...) вставляет строки. Указывай столбцы явно (порядок схемы может измениться). INSERT ... SELECT переносит набор строк, транзакция должна определять атомарность. DEFAULT, NOT NULL, CHECK/UNIQUE/FK обеспечивают инварианты. Для денег и timestamps соблюдай единицы и типы.

```sql-script-operations
INSERT INTO jobs(id,state,attempts,priority,created_at)
VALUES(6,'pending',0,15,'2025-03-05 10:00:00');
```

## UPDATE, DELETE и условия

UPDATE изменяет строки, прошедшие WHERE. DELETE удаляет строки, прошедшие WHERE. Без WHERE затрагиваются все строки, поэтому в production сначала в отдельной среде проверь фильтр и предполагаемую cardinality, используй rollback/transaction. Присваивание available=available-3 атомарно на уровне statement и лучше read-modify-write в Python.

```sql-script-operations
UPDATE inventory SET available=available-2,reserved=reserved+2,version=version+1
WHERE sku='A' AND available>=2;
DELETE FROM jobs WHERE state='done';
```

## RETURNING и работа со строками

PostgreSQL и SQLite поддерживают INSERT/UPDATE/DELETE RETURNING для получения изменённых значений. В SQLite RETURNING не является обычным table-valued subquery (ограничения отличаются от PostgreSQL), порядок строк RETURNING не гарантирован. Для optimistic update проверяй row count или наличие RETURNING. В DevPath скрипт может содержать RETURNING, но результат проверяется отдельным SELECT состояния после выполнения.

```sql-script-operations
UPDATE inventory SET available=available-1,version=version+1
WHERE sku='A' AND version=1 AND available>=1
RETURNING sku,available,version;
```

## UPSERT, conflict target и EXCLUDED

INSERT ... ON CONFLICT(key) DO NOTHING идемпотентно пропускает существующий ключ. DO UPDATE SET field=excluded.field использует предложенную к вставке запись. В SQLite для INSERT SELECT ... ON CONFLICT иногда необходимо WHERE true для однозначного парсинга. Не используйте INSERT OR REPLACE как эквивалент update: REPLACE может удалить старую строку и затем вставить новую, влияя на FK и triggers. MySQL имеет ON DUPLICATE KEY UPDATE, MSSQL MERGE имеет собственные правила конкуренции.

```sql-script-operations
INSERT INTO inventory(sku,available,reserved,version)
VALUES('A',12,0,1),('D',7,0,1)
ON CONFLICT(sku) DO UPDATE SET available=excluded.available,
version=inventory.version+1;
```

## Batch, параметризация и SQL injection

Используй параметры драйвера SQLite ? или :name, в psycopg %s с отдельными values. Нельзя формировать строку вставкой пользовательских значений. Имена таблиц/столбцов нельзя так параметризовать — выбирай по allowlist или identifier API. Для batch применяй executemany, bulk loader или COPY PostgreSQL, контролируй transaction size. Один batch в транзакции уменьшает overhead, но увеличивает lock duration и объём rollback.

## Условная запись и бизнес-операция

Optimistic locking использует UPDATE ... WHERE id AND version=:old_version и version=version+1. Если affected rows=0, версия/состояние изменилось или объект отсутствует. Для резервирования запасов WHERE available>=qty предотвращает отрицательный остаток. Идемпотентный ключ требует уникального ограничения и проверки совпадения payload, а не только SELECT перед INSERT.
