## GROUP BY и зерно результата

GROUP BY объединяет строки с одинаковыми ключами, включая NULL. Каждая группа выдаёт одну строку. SELECT незагруппированного и неагрегированного столбца в переносимом SQL недопустим (некоторые исключения функциональных зависимостей). SQLite допускает bare columns, но выбираемое значение может быть неоднозначно. Всегда определяй grain результата.

```sql-market
SELECT user_id, COUNT(*) AS order_count, SUM(amount_cents) AS amount
FROM orders WHERE status='paid'
GROUP BY user_id ORDER BY user_id;
```

## COUNT, SUM, AVG, MIN, MAX

COUNT(*) учитывает каждую строку; COUNT(col) — ненулевые значения; COUNT(DISTINCT col) — уникальные ненулевые. AVG считает сумму / количество ненулевых значений. MIN/MAX выбирают крайние значения в порядке типа. Без группировки пустой ввод даёт одну строку с COUNT=0 и NULL для SUM/AVG. С GROUP BY пустой ввод даёт ноль групп.

```sql-market
SELECT COUNT(*) AS users, COUNT(city) AS known_city,
       COUNT(DISTINCT city) AS unique_city
FROM users;
```

## WHERE, HAVING и условная агрегация

WHERE фильтрует исходные строки. HAVING — группы после агрегации. Условные агрегаты позволяют посчитать несколько метрик в одном запросе: SUM(CASE WHEN ... THEN 1 ELSE 0 END) или COUNT(*) FILTER (WHERE ...). FILTER поддерживают PostgreSQL и современные SQLite.

```sql-market
SELECT user_id, COUNT(*) AS orders,
       COUNT(*) FILTER(WHERE status='paid') AS paid,
       SUM(CASE WHEN status='paid' THEN amount_cents ELSE 0 END) AS revenue
FROM orders GROUP BY user_id
HAVING COUNT(*) >= 2 ORDER BY user_id;
```

## Агрегаты после JOIN

Соединение заказа и позиций размножает заказ по числу позиций. SUM(o.amount_cents) после JOIN может завысить сумму. SUM(DISTINCT amount_cents) не исправляет это: разные заказы могут иметь одинаковую сумму. Вычисляй сумму заказа по orders, сумму товаров по order_items, затем связывай агрегаты по подходящему ключу.

```sql-market
SELECT o.id, o.amount_cents, SUM(i.qty*i.unit_price_cents) AS item_amount
FROM orders o JOIN order_items i ON i.order_id=o.id
GROUP BY o.id,o.amount_cents ORDER BY o.id;
```

## GROUPING SETS, ROLLUP и CUBE

PostgreSQL поддерживает GROUPING SETS (наборы ключей), ROLLUP (иерархические промежуточные итоги) и CUBE (все комбинации). GROUPING отличает NULL уровня итога от NULL данных. В SQLite можно построить явные агрегаты UNION ALL.

```sql-postgresql
SELECT user_id, status, SUM(amount_cents), GROUPING(user_id,status)
FROM orders
GROUP BY GROUPING SETS ((user_id,status), (user_id), ());
```

## Средние, взвешивания и метрики

Среднее пользовательских конверсий не равно отношению общих числителя / знаменателя, если denominators различаются. Для weighted average используй SUM(value*weight)/NULLIF(SUM(weight),0). PostgreSQL содержит percentile_cont/percentile_disc, статистические агрегаты. SQLite можно вычислить медиану оконными функциями. Округляй после расчёта, проверяй нулевые группы и дубликаты.
