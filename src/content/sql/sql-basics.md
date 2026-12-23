## Логический порядок SELECT

SQL декларативен: описываешь результат, оптимизатор выбирает способ. Концептуально FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT (включая окна после группировки) → DISTINCT → ORDER BY → LIMIT/OFFSET. Реальный физический план может переставлять операции при сохранении семантики. Алиас SELECT обычно недоступен WHERE в переносимом SQL, поэтому для фильтра по вычисленному значению используй CTE.

```sql-market
SELECT id, user_id, amount_cents AS revenue
FROM orders
WHERE status = 'paid'
ORDER BY revenue DESC, id;
```

## Фильтры и логические условия

Операторы =, <>, <, <=, >, >=, BETWEEN (включает обе границы), IN, LIKE. AND имеет больший приоритет, чем OR, поэтому сложные условия лучше явно заключать в скобки. Для дат с временем пользуйся полуинтервалами [start,end), чтобы не зависеть от точности секунды. WHERE оставляет только TRUE.

```sql-market
SELECT id, created_at, status
FROM orders
WHERE created_at >= '2025-02-01'
  AND created_at < '2025-03-01'
  AND status IN ('paid', 'refunded')
ORDER BY created_at, id;
```

## Проекция, алиасы и DISTINCT

SELECT определяет столбцы и вычисления результата. AS задаёт осмысленные имена. SELECT * удобно для исследования, но в production контракт лучше перечисляет нужные поля. DISTINCT удаляет повторяющиеся комбинации всех выбранных выражений. DISTINCT user_id, status не равен DISTINCT user_id. Используй DISTINCT только при осознании зерна.

```sql-market
SELECT DISTINCT user_id, status
FROM orders
ORDER BY user_id, status;
```

## Сортировка и ограничение выборки

ORDER BY выражение ASC/DESC задаёт единственный гарантированный порядок. При равном значении добавь уникальный tie-breaker, например id. NULLS FIRST/LAST явно определяют положение NULL (дефолты разных СУБД отличаются). LIMIT n ограничивает число строк после сортировки, OFFSET пропускает строки. Без ORDER BY набор LIMIT не определён.

```sql-market
SELECT id, amount_cents
FROM orders
WHERE status = 'paid'
ORDER BY amount_cents DESC, id ASC
LIMIT 3;
```

## Keyset-пагинация и прикладной контракт

OFFSET 100000 заставляет пропустить много записей и при concurrent insert может сдвинуть страницы. Keyset-пагинация использует стабильную пару (created_at,id). Для убывания берём ключи, строго меньшие cursor, с тем же ORDER BY. В SQLite и PostgreSQL поддерживается лексикографическое сравнение row values. Cursor должен соответствовать фильтрам и порядку.

```sql-market
SELECT id, created_at
FROM orders
WHERE (created_at, id) < ('2025-03-01 09:00:00', 111)
ORDER BY created_at DESC, id DESC
LIMIT 3;
```

На собеседовании первым делом уточни, какие строки допустимы, что делать при равных датах, NULL, дублях, пустой таблице и требуется ли порядок.
