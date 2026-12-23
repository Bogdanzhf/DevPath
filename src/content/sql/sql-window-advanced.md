## ROWS, RANGE и GROUPS

Frame задаёт подмножество partition относительно текущей строки. ROWS опирается на физические позиции в оконном порядке, RANGE — на значения ORDER BY (и peers), GROUPS — на группы peers с одинаковым order key. Default при ORDER BY обычно RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW, без ORDER BY охватывает весь partition. Явно указывай frame для rolling и cumulative.

```sql-market
SELECT id,created_at,amount_cents,
 SUM(amount_cents) OVER(ORDER BY created_at) AS by_peers,
 SUM(amount_cents) OVER(ORDER BY created_at,id
 ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS by_rows
FROM orders WHERE status='paid' ORDER BY created_at,id;
```

## Накопительные суммы и скользящие окна

ROWS BETWEEN 2 PRECEDING AND CURRENT ROW — последние три строки, даже если между ними несколько дней. Для календарных окон сначала построить ряд дат с нулевыми значениями. Для SQLite RANGE numeric offset требует числового order key, например julianday(day). PostgreSQL поддерживает RANGE INTERVAL '6 days' PRECEDING при подходящем date/timestamp. Для rolling average определяй, что делать с первыми неполными окнами.

```sql-market
WITH daily AS (
 SELECT c.day,COALESCE(SUM(o.amount_cents),0) AS revenue
 FROM calendar c LEFT JOIN orders o
 ON date(o.created_at)=c.day AND o.status='paid'
 GROUP BY c.day
)
SELECT day,revenue,
 SUM(revenue) OVER(ORDER BY day ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS sum3
FROM daily ORDER BY day;
```

## FIRST_VALUE, LAST_VALUE, полный frame

LAST_VALUE с default frame до текущего peer не означает последнее значение partition. Для конца всей группы задай ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING. FIRST_VALUE учитывает нижнюю границу frame. EXCLUDE CURRENT ROW/TIES/GROUP можно применить при сравнении с другими участниками группы (поддержка зависит от диалекта).

```sql-market
SELECT id,user_id,
 FIRST_VALUE(id) OVER w AS first_id,
 LAST_VALUE(id) OVER w AS last_id
FROM orders WHERE status='paid'
WINDOW w AS (PARTITION BY user_id ORDER BY created_at,id
 ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)
ORDER BY user_id,id;
```

## Gaps and islands: группы последовательных событий

Для последовательных целых или календарных дат без дублей инвариант value - ROW_NUMBER образует группы. При произвольном разрыве сначала LAG, затем флаг начала и накопительная SUM. Отдельные CTE требуются, т.к. нельзя вложить window function в другую window function. Выбирай допустимый разрыв (например 30 минут для сессии) и правило ровно на границе.

```sql-market
WITH x AS (
 SELECT day, ROW_NUMBER() OVER(ORDER BY day) AS rn
 FROM (SELECT DISTINCT date(created_at) AS day FROM orders WHERE status='paid')
), islands AS (
 SELECT day,date(day, printf('-%d day',rn)) AS grp FROM x
)
SELECT MIN(day) AS start_day,MAX(day) AS end_day,COUNT(*) AS days
FROM islands GROUP BY grp ORDER BY start_day;
```

## Медиана и percentiles

Медиана нечётного числа значений — середина sorted, чётного — среднее двух середин. SQLite вычисляет ROW_NUMBER и COUNT(*) OVER(), выбирает позиции (n+1)/2 и (n+2)/2 с integer division. PostgreSQL percentile_cont(0.5) WITHIN GROUP выполняет интерполяцию, percentile_disc возвращает фактическое значение. Исключи NULL до ранжирования и определи разделение групп.

```sql-market
WITH ordered AS (
 SELECT amount_cents, ROW_NUMBER() OVER(ORDER BY amount_cents,id) rn,
 COUNT(*) OVER() n FROM orders WHERE status='paid'
)
SELECT AVG(amount_cents) AS median FROM ordered WHERE rn IN((n+1)/2,(n+2)/2);
```

## Sessionization и повторные события

Сессия на основе 30-минутного gap не обязательно совпадает с переданным session_id. Сортируй (event_time,id), вычисли предыдущий timestamp, флаг новой сессии при первой строке или gap > threshold. Накопи session number по user_id. Анонимные записи не объединяй в одного пользователя без согласованного anonymous key.
