## Подзапрос как значение, таблица или набор

Scalar subquery возвращает один столбец и максимум одну строку (в PostgreSQL ошибка при нескольких, SQLite берёт первую строку, поэтому контракт лучше задавать явно). Если строк нет, значение NULL. Derived table в FROM выдаёт отношение и требует осмысленный alias. Подзапрос для IN/EXISTS представляет набор строк.

```sql-market
SELECT id,amount_cents FROM orders
WHERE status='paid'
  AND amount_cents > (SELECT AVG(amount_cents) FROM orders WHERE status='paid')
ORDER BY id;
```

## Коррелированный подзапрос

Коррелированный подзапрос ссылается на поля внешней строки. Логически вычисляется для каждой строки, физически оптимизатор может преобразовать его в join/aggregate. Например сравнить заказ со средним по тому же пользователю. Определяй scope алиаса и не используй неявные имена.

```sql-market
SELECT o.id,o.user_id,o.amount_cents
FROM orders o
WHERE o.status='paid' AND o.amount_cents > (
 SELECT AVG(x.amount_cents) FROM orders x
 WHERE x.user_id=o.user_id AND x.status='paid'
)
ORDER BY o.id;
```

## EXISTS, IN и NOT EXISTS

EXISTS возвращает TRUE при наличии хотя бы одной строки, выбираемые значения внутри несущественны. IN сравнивает со списком, UNKNOWN при nullable значениях влияет на отрицание. NOT EXISTS полезен для проверки отсутствия зависимых строк. Выбор оптимизатором может отличаться, измеряй план, а не утверждай, что EXISTS всегда быстрее IN.

```sql-market
SELECT u.id,u.name FROM users u
WHERE EXISTS(SELECT 1 FROM orders o WHERE o.user_id=u.id AND o.status='paid')
ORDER BY u.id;
```

## ANY, ALL и реляционное деление

PostgreSQL поддерживает сравнение op ANY(subquery) и op ALL(subquery). ANY пустого набора ложен, ALL пустого набора истинен, NULL может дать UNKNOWN. В SQLite аналогичную логику реализуют через EXISTS/NOT EXISTS с явным учётом NULL. Задача «пользователь купил все товары категории» = не существует товара требуемой категории, который пользователь не купил. Двойной NOT EXISTS естественно выражает универсальную квантификацию.

```sql-market
SELECT u.id FROM users u
WHERE NOT EXISTS (
 SELECT 1 FROM products p WHERE p.category='electronics'
 AND NOT EXISTS (
  SELECT 1 FROM orders o JOIN order_items i ON i.order_id=o.id
  WHERE o.user_id=u.id AND o.status='paid' AND i.product_id=p.id
 )
) ORDER BY u.id;
```

## LATERAL и альтернативы

PostgreSQL LATERAL позволяет подзапросу FROM ссылаться на предыдущие элементы FROM. Удобен для top-1 по группе, когда индекс позволяет взять первую запись. SQLite не имеет общего LATERAL JOIN в используемом режиме, применяй оконный ROW_NUMBER или коррелированный scalar с ORDER BY LIMIT 1.

```sql-postgresql
SELECT u.id,o.id AS latest_order_id
FROM users u LEFT JOIN LATERAL (
 SELECT id FROM orders WHERE user_id=u.id AND status='paid'
 ORDER BY created_at DESC,id DESC LIMIT 1
) o ON true;
```

## Как разбирать на интервью

Определи тип подзапроса, корреляцию, наличие NULL и ожидаемую кардинальность. Если требуется одна строка на пользователя, не JOIN-ись с деталями до дедупликации. Сравни решение с pre-aggregation или оконной функцией по читаемости, плану и объёму данных.
