## INNER JOIN и отношение 1:N

INNER JOIN формирует все пары строк, условие ON которых TRUE. Два совпадения справа дают две строки на одну слева. Если слева 3 и справа 4 строки одного ключа, получится 12 пар. JOIN — операция над таблицами, не цикл Python. Оптимизатор может использовать nested loop, hash или merge join.

```sql-market
SELECT o.id, u.name, o.status
FROM orders o INNER JOIN users u ON u.id=o.user_id
ORDER BY o.id;
```

## LEFT, RIGHT и FULL OUTER JOIN

LEFT сохраняет каждую левую строку и дополняет NULL при отсутствии совпадений; RIGHT зеркален; FULL сохраняет unmatched обеих сторон. RIGHT/FULL поддерживаются современными SQLite (с 3.39), PostgreSQL давно. Для LEFT JOIN условие на правой таблице в WHERE может удалить null-расширение. Условие ON ограничивает совпадения, сохраняя левую строку.

```sql-market
SELECT u.id, COUNT(o.id) AS paid_orders
FROM users u LEFT JOIN orders o
 ON o.user_id=u.id AND o.status='paid'
GROUP BY u.id ORDER BY u.id;
```

## CROSS и SELF JOIN

CROSS JOIN — декартово произведение, используется для полного календаря сегментов и комбинаций. Число строк m×n. SELF JOIN соединяет таблицу с собой по разным алиасам, например employee и manager. Иерархию произвольной глубины решают рекурсивным CTE.

```sql-org
SELECT e.id,e.name,m.name AS manager_name
FROM employees e LEFT JOIN employees m ON e.manager_id=m.id
ORDER BY e.id;
```

## SEMI и ANTI JOIN

SEMI JOIN возвращает левую строку один раз, если есть совпадение (EXISTS). ANTI JOIN — если совпадений нет (NOT EXISTS). LEFT JOIN ... WHERE right.pk IS NULL тоже подходит для антисоединения, если PK гарантированно NOT NULL. NOT IN опасен на nullable правом столбце.

```sql-market
SELECT id,name FROM products p
WHERE NOT EXISTS (
 SELECT 1 FROM order_items i WHERE i.product_id=p.id
)
ORDER BY id;
```

## Fan-out нескольких таблиц

Заказ 102 имеет две payment attempts и одну позицию, заказ 101 — две позиции и один платёж. При JOIN трёх фактов обе связи могут размножить строки. Предагрегируй payments и items отдельно до order_id. Определи в каждой промежуточной таблице уникальность ключа и проверяй COUNT(*) относительно COUNT(DISTINCT key).

```sql-market
WITH p AS (
 SELECT order_id,SUM(amount_cents) FILTER(WHERE status='captured') AS captured
 FROM payments GROUP BY order_id
), i AS (
 SELECT order_id,SUM(qty*unit_price_cents) AS items
 FROM order_items GROUP BY order_id
)
SELECT o.id,o.amount_cents,i.items,p.captured
FROM orders o LEFT JOIN p ON p.order_id=o.id
LEFT JOIN i ON i.order_id=o.id ORDER BY o.id;
```

## NATURAL, USING и составной ключ

USING(id) сокращает равенство одноимённых полей и объединяет их в выводе. NATURAL JOIN автоматически берёт все общие имена, появление нового столбца меняет семантику — в развиваемой схеме лучше явный ON. При composite key сравниваются все входящие атрибуты, например tenant_id и order_id. Пропущенный tenant в JOIN может раскрыть данные другого клиента.
