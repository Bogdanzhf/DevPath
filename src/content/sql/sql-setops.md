## Множество и мультимножество SQL

SELECT обычно сохраняет дубликаты. Set operations комбинируют два совместимых результата: число столбцов совпадает, типы совместимы и позиции имеют одинаковый смысл. Алиасы берутся из первого SELECT. Сортировка итогового результата задаётся общим ORDER BY.

```sql-market
SELECT user_id FROM orders WHERE status='paid'
UNION
SELECT user_id FROM events WHERE event_type='purchase' AND user_id IS NOT NULL
ORDER BY user_id;
```

## UNION ALL и UNION

UNION ALL сохраняет каждое вхождение, обычно дешевле по вычислениям, если удаление дублей не требуется. UNION = объединение с удалением повторов по всей строке. Для событий из нескольких источников используй UNION ALL и явно добавь source. Не теряй разные события, совпавшие по значениям.

```sql-market
SELECT 'order' AS source,id, user_id FROM orders WHERE status='paid' AND user_id=1
UNION ALL
SELECT 'event',id,user_id FROM events WHERE event_type='purchase' AND user_id=1
ORDER BY source,id;
```

## INTERSECT и EXCEPT

INTERSECT возвращает уникальные строки обеих частей, EXCEPT — уникальные строки первой части, отсутствующие во второй. PostgreSQL поддерживает формы ALL, в SQLite INTERSECT/EXCEPT реализуют distinct semantics. Для сравнения nullable полей set operations рассматривают NULL как совпадающее при устранении дублей.

```sql-market
SELECT id FROM users WHERE city='Тюмень'
INTERSECT
SELECT user_id FROM orders WHERE status='paid'
ORDER BY id;
```

## Область ORDER BY и скобки

В составном запросе ORDER BY/LIMIT обычно относятся ко всему результату. Если нужно ограничить каждый источник, оформи подзапрос или CTE отдельно. Приоритет операций различается между диалектами (PostgreSQL INTERSECT имеет более высокий приоритет, SQLite вычисляет compound left-to-right); используй CTE/скобки для однозначности.

```sql-market
WITH a AS (
 SELECT id FROM orders WHERE status='paid' ORDER BY id LIMIT 2
), b AS (
 SELECT id FROM orders WHERE status='cancelled' ORDER BY id LIMIT 2
)
SELECT id FROM a UNION ALL SELECT id FROM b ORDER BY id;
```

## Проверки полноты и reconciliation

Для сверки двух систем используй A EXCEPT B и B EXCEPT A, но отдельно сравни количество повторов, если данные представляют журнал. Можно GROUP BY key, SUM и COUNT с каждой стороны перед сравнением. Различие nullability/типов, разные даты snapshot и часовые зоны могут создавать ложные несовпадения.
