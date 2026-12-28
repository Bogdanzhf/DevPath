## Grain и контроль целостности выгрузок

Перед построением витрины проверь число записей, уникальность ключа, missingness, допустимые диапазоны, ссылочную целостность и temporal coverage. SQL-тесты возвращают нарушения (пустой результат — успех). COUNT(*) vs COUNT(DISTINCT key) обнаруживает дубли, учитывай NULL отдельно. GROUP BY key HAVING COUNT(*)>1 показывает проблемные ключи.

```sql-market
SELECT id, COUNT(*) AS n FROM orders GROUP BY id HAVING COUNT(*)>1;
```

## Дедупликация и latest record

Для журнала с повторной доставкой выбери бизнес-ключ и правило победителя. ROW_NUMBER() OVER(PARTITION BY business_key ORDER BY updated_at DESC,id DESC) = 1. DISTINCT не выбирает последнюю версию, если значения различны. Сохраняй audit trail, повторимость и reject reason для невалидных данных.

```sql-market
WITH ranked AS (
 SELECT id,session_id,event_type,product_id,event_time,
 ROW_NUMBER() OVER(PARTITION BY session_id,event_type,product_id
 ORDER BY event_time,id) AS rn FROM events
)
SELECT id,session_id,event_type FROM ranked WHERE rn=1
ORDER BY id;
```

## Reconciliation: заказы, позиции и платежи

Сравниваем суммы на одинаковом grain order_id. Сумма order.amount_cents vs SUM(qty*unit_price_cents) определяет расхождение состава заказа. Net cash = captured - refunds, failed не учитываются. Paid order может оказаться недооплаченным: в DevPath order 116 специально создан с таким расхождением.

```sql-market
WITH p AS (
 SELECT order_id,SUM(CASE status WHEN 'captured' THEN amount_cents
   WHEN 'refund' THEN -amount_cents ELSE 0 END) AS net
 FROM payments GROUP BY order_id
)
SELECT o.id,o.amount_cents,COALESCE(p.net,0) AS net
FROM orders o LEFT JOIN p ON p.order_id=o.id
WHERE o.status='paid' AND o.amount_cents<>COALESCE(p.net,0)
ORDER BY o.id;
```

## Витрины, view и материализация

VIEW хранит запрос и вычисляет данные при чтении, не копирует snapshot. PostgreSQL materialized view хранит результат и требует refresh, поддерживает индексы. SQLite обычные VIEW, для materialization можно явно создать таблицу и обновлять транзакционно. Определяй grain, источники, refresh schedule, late events, idempotency и reprocessing.

## Инкрементальная обработка и watermark

Watermark по updated_at позволяет обработать новые/изменённые записи, но timestamps могут повторяться и поступать поздно. Используй composite cursor (updated_at,id), overlap window и идемпотентный upsert. Схема удаления (tombstones) нужна для корректного удаления из витрины. Восстановление после сбоя должно повторять пакет без двойного эффекта.

## Контроль качества для ML и A/B

Проверь отсутствие отклонений grain, key nulls, join fan-out, feature leakage (as_of), дубликатов event_id, неправильных experiment assignments. Сверяй число пользователей до/после преобразования, сравни распределение вариантов и объемы по датам. Для online feature учитывай те же окна, cutoff и версию трансформации, что при обучении.


## История атрибутов SCD Type 2 и соединение на дату

Клиент сменил тариф 1 февраля. Если присоединить текущий тариф ко всем заказам, январская выручка попадёт в новый сегмент. В измерении типа 2 каждая версия занимает собственный полуинтервал. Левая граница включена, правая исключена. У последней строки конец открыт.

~~~sql-market
WITH changes(user_id, valid_from, plan) AS (
  VALUES (1,'2025-01-01','start'), (1,'2025-02-01','pro')
), history AS (
  SELECT *, LEAD(valid_from) OVER (
    PARTITION BY user_id ORDER BY valid_from
  ) AS valid_to FROM changes
)
SELECT o.id, o.created_at, h.plan
FROM orders AS o
LEFT JOIN history AS h
  ON o.user_id = h.user_id
 AND o.created_at >= h.valid_from
 AND (o.created_at < h.valid_to OR h.valid_to IS NULL)
WHERE o.user_id = 1 ORDER BY o.id
~~~

Проверь уникальность пары клиент и начало версии. При одинаковых началах задай правило выбора актуальной записи до LEAD. После JOIN сгруппируй по заказу и посчитай совпадения через COUNT(h.user_id). Ноль означает пропуск истории, больше единицы — перекрытие. Для воспроизведения старого прогноза дополнительно ограничь момент поступления исправлений.
