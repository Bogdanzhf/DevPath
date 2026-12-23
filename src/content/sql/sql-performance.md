## План запроса и cost model

SQL оптимизатор выбирает физический план по статистике, селективности, типу JOIN, индексу, размеру набора и стоимости I/O/CPU. PostgreSQL EXPLAIN показывает оценки rows/cost, EXPLAIN ANALYZE исполняет запрос и даёт фактические rows/time (для DML это реально меняет данные, используй тестовую транзакцию). SQLite EXPLAIN QUERY PLAN показывает SCAN/SEARCH, индекс и temporary B-tree, формат не является стабильным API.

```sql-market
EXPLAIN QUERY PLAN
SELECT id FROM orders WHERE user_id=1 AND status='paid' ORDER BY created_at,id;
```

## B-tree и составные индексы

B-tree упорядочивает ключи, эффективен для equality, ranges, ordered scans. Composite index (user_id,status,created_at,id) имеет префиксы; WHERE user_id=? AND status=? позволяет искать и читать в порядке created_at,id. При диапазоне по первому полю возможности дальнейшего поиска/сортировки зависят от движка и условий. Индекс увеличивает write cost и storage. UNIQUE гарантирует ограничение. PostgreSQL также поддерживает Hash, GIN/GiST/BRIN, partial/expression indexes.

```sql-script-market
CREATE INDEX orders_user_status_date ON orders(user_id,status,created_at,id);
```

## Sargability и переписывание

Преобразование индексируемого поля в WHERE (date(created_at), lower(name)) обычно мешает прямому обычному индексу; перепиши date filter на полуинтервал. Expression index может поддержать конкретное выражение. leading wildcard LIKE '%term' не использует обычный B-tree как prefix search. Неявный CAST, разные collation и неправильный тип параметра могут менять план.

```sql-market
SELECT id,created_at FROM orders
WHERE created_at >= '2025-03-01' AND created_at < '2025-03-02'
ORDER BY created_at,id;
```

## Кардинальность, JOIN, N+1 и агрегаты

Nested loop выгоден при малом outer и быстром поиске inner по индексу, hash join — для equality большого набора, merge join — для упорядоченных входов. SQLite реализует joins через nested scans. Ошибка оценок rows приводит к плохому плану. Для fan-out агрегируй факты до нужного grain, не компенсируй ошибку DISTINCT. N+1 на стороне ORM часто решается join/selectinload и корректным запросом.

## Keyset, covering и измерение

Keyset pagination использует полный ключ и индекс, OFFSET пропускает строки. Covering index содержит нужные столбцы, иногда позволяет избежать обращения к таблице; PostgreSQL index-only scan также зависит от visibility. Partial index полезен для частого фильтра, например status='paid', только когда planner может вывести предикат. Замеряй на реалистичных данных, учитывая warm cache, concurrency, latency и разные значения параметров. Маленькая таблица может корректно использовать SCAN даже при наличии индекса.

## Практическая оптимизация

Порядок действий: зафиксировать правильный результат, посмотреть план и фактическую кардинальность, определить дорогую операцию, изменить запрос/индекс, снова проверить результат и замерить. Не добавляй все возможные индексы. В упражнениях SQLite проверяем состав индекса, эквивалентный результат и работу EXPLAIN. Полноценные PostgreSQL планы и нагрузочные тесты войдут в отдельную главу БД.
