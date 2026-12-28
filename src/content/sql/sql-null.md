## NULL и логика TRUE/FALSE/UNKNOWN

SQL использует трёхзначную логику. Сравнение NULL = NULL выдаёт UNKNOWN, как и NULL <> 5. WHERE, HAVING и ON рассматривают TRUE как совпадение, ложь и неизвестность не проходят. IS NULL и IS NOT NULL дают определённый результат.

| x | x = 1 | NOT(x = 1) | x IS NULL |
|---|---|---|---|
| 1 | TRUE | FALSE | FALSE |
| 2 | FALSE | TRUE | FALSE |
| NULL | UNKNOWN | UNKNOWN | TRUE |

```sql-market
SELECT id, city, city = 'Тюмень' AS is_tyumen, city IS NULL AS missing
FROM users
ORDER BY id;
```

## Логические комбинации

FALSE AND UNKNOWN = FALSE, TRUE AND UNKNOWN = UNKNOWN, TRUE OR UNKNOWN = TRUE, FALSE OR UNKNOWN = UNKNOWN. NOT UNKNOWN остаётся UNKNOWN. Поэтому отрицание условия не обязательно дополняет его до полного набора строк. NULL в CHECK даёт UNKNOWN и обычно не нарушает CHECK, поэтому обязательность отдельно задаётся NOT NULL.

```sql-market
SELECT id, name, city
FROM users
WHERE city <> 'Москва' OR city IS NULL
ORDER BY id;
```

## COALESCE, NULLIF и CASE

COALESCE выбирает первое не-NULL выражение. NULLIF(a,b) возвращает NULL, когда a и b равны, иначе a. Это позволяет защитить деление на ноль и явно выделить неизвестный результат. Не заменяй отсутствующие данные на ноль автоматически: отсутствие цены и бесплатная цена различаются.

```sql-market
SELECT id, COALESCE(city, 'Не указан') AS city,
       COALESCE(channel, 'unknown') AS channel
FROM users ORDER BY id;
```

## IN, NOT IN и NULL-safe comparison

Если правый список NOT IN содержит NULL, для отсутствующего значения итог UNKNOWN. NOT EXISTS проверяет отсутствие строк, существование NULL в другой строке не мешает. PostgreSQL и современные SQLite поддерживают IS DISTINCT FROM и IS NOT DISTINCT FROM для сравнения с NULL как определённым случаем.

```sql-market
SELECT u.id
FROM users u
WHERE NOT EXISTS (
  SELECT 1 FROM events e WHERE e.user_id = u.id
)
ORDER BY u.id;
```

## NULL в агрегации, JOIN и бизнес-метриках

COUNT(*) считает строки, COUNT(col) игнорирует NULL. SUM, AVG, MIN, MAX игнорируют NULL и при отсутствии ненулевых значений обычно дают NULL, COUNT даёт 0. LEFT JOIN создаёт NULL справа при отсутствии совпадения. COUNT(o.id) показывает количество реальных заказов. В продуктовой аналитике сначала определяй, является ли NULL отсутствующим событием, неизвестным атрибутом или особым сегментом.


## NULL в ограничениях и сверка неизвестных значений

Для CHECK(amount > 0) строка с NULL может пройти проверку, поскольку результат неизвестен. Если сумма обязательна, добавь NOT NULL. При сравнении снимков обычное неравенство также теряет переходы между NULL и известным значением. В SQLite оператор IS NOT даёт определённый результат.

~~~sql-market
WITH changes(id, old_value, new_value) AS (
  VALUES (1,NULL,0), (2,NULL,NULL), (3,1,1), (4,1,NULL)
)
SELECT id, old_value <> new_value AS ordinary,
       old_value IS NOT new_value AS changed
FROM changes ORDER BY id
~~~

Ожидаемые изменения у строк 1 и 4. Для PostgreSQL используй IS DISTINCT FROM. Замена NULL на ноль через COALESCE потеряет первое изменение, если ноль является допустимым значением.
