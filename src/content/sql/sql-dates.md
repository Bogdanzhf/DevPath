## Типы даты и время UTC

PostgreSQL: date хранит календарную дату, timestamp без часового пояса хранит локальное представление без зоны, timestamptz задаёт момент времени (отображение зависит от TimeZone сессии). SQLite не имеет отдельного storage class даты и хранит ISO 8601 TEXT, Julian day REAL или Unix timestamp INTEGER. Все timestamps DevPath в UTC с одинаковым форматом, поэтому текстовая сортировка соответствует хронологии. Не смешивай строки с offset и без нормализации.

## Полуинтервалы и границы

Для фильтра по календарному месяцу используй created_at >= начало и created_at < начало следующего периода. BETWEEN включает обе границы, может ошибочно отобрать полночь следующего месяца или исключить дробные секунды. В PostgreSQL вычисляй UTC-границы бизнес-таймзоны прежде чем фильтровать индексируемый timestamp.

```sql-market
SELECT id,created_at FROM orders
WHERE created_at >= '2025-03-01' AND created_at < '2025-04-01'
ORDER BY created_at,id;
```

## Date functions и группировка

SQLite date(), datetime(), strftime(), julianday(), unixepoch() принимают time-value и модификаторы. strftime('%Y-%m',timestamp) формирует месяц текстом. PostgreSQL date_trunc(), extract(), to_char(), INTERVAL используют типизированные выражения. Для недель согласуй старт недели (ISO Monday) и ISO year.

```sql-market
SELECT strftime('%Y-%m',created_at) AS month,
  SUM(amount_cents) AS revenue
FROM orders WHERE status='paid'
GROUP BY month ORDER BY month;
```

```sql-postgresql
SELECT date_trunc('month',created_at) AS month, SUM(amount_cents)
FROM orders WHERE status='paid' GROUP BY month ORDER BY month;
```

## Разности, интервалы и elapsed time

В SQLite julianday(b)-julianday(a) даёт дробные дни, unixepoch(b)-unixepoch(a) — целые секунды для обычного времени. PostgreSQL разность timestamps даёт interval, extract(epoch from interval) секунды. Календарный месяц не равен 30 дням; переход DST меняет длительность локального дня. Для SLA используй абсолютные секунды, для отчёта — бизнес-календарь.

```sql-market
SELECT p.id,p.order_id,
  unixepoch(p.created_at)-unixepoch(o.created_at) AS seconds_after_order
FROM payments p JOIN orders o ON o.id=p.order_id
WHERE p.status='captured' ORDER BY p.id;
```

## Заполнение дней без событий

Обычный GROUP BY выводит только даты с данными. Для плотного ряда используй calendar/date spine и LEFT JOIN к дневным агрегатам. Фильтры фактов в ON или предварительной агрегации, иначе пустые дни исчезнут. COALESCE ноль только для аддитивных метрик при гарантированной полноте поступления данных.

```sql-market
SELECT c.day,COUNT(o.id) AS orders,COALESCE(SUM(o.amount_cents),0) AS revenue
FROM calendar c LEFT JOIN orders o ON date(o.created_at)=c.day AND o.status='paid'
GROUP BY c.day ORDER BY c.day;
```

## Event time, ingestion time и as-of

В аналитике различают момент события и момент загрузки. Позднее событие может потребовать пересчёта прошлого периода, а при обучении ML недопустима утечка будущих данных. As-of join выбирает последнюю запись версии с effective_at <= event_time (при ties детерминированный ключ). PostgreSQL LATERAL, SQLite ROW_NUMBER/коррелированный подзапрос — возможные реализации.
