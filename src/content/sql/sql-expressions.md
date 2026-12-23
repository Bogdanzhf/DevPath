## Выражения и арифметика

Выражение может быть столбцом, литералом, оператором, функцией или CASE. В SQLite деление целых усекается к нулю, в PostgreSQL integer / integer тоже целочисленное. Для дробного результата используй 1.0 * numerator / NULLIF(denominator,0) либо точный numeric в PostgreSQL. Умножение целых может переполниться в фиксированной разрядности; деньги храни в согласованной единице.

```sql-market
SELECT id, qty * unit_price_cents AS line_total_cents
FROM order_items
ORDER BY id;
```

## CASE — условия в выражениях

Searched CASE проверяет WHEN condition последовательно, выбирает первый TRUE, ELSE применяется при отсутствии совпадения. Simple CASE сравнивает значение через равенство, поэтому WHEN NULL не является корректной проверкой NULL. CASE работает в SELECT, ORDER BY и внутри агрегата.

```sql-market
SELECT id,
  CASE WHEN status = 'paid' THEN 'success'
       WHEN status = 'pending' THEN 'waiting'
       ELSE 'other' END AS state_group
FROM orders ORDER BY id;
```

## CAST и преобразования типов

CAST(value AS type) меняет представление. SQLite часто преобразует некорректный текст в число (например CAST('abc' AS INTEGER) даёт 0), PostgreSQL выдаст ошибку для integer. Проверяй грязные данные до преобразования. Сравнение неодинаковых типов зависит от affinity и СУБД. PostgreSQL использует также ::type, это синтаксис диалекта.

```sql-market
SELECT id, typeof(amount_cents) AS storage_type,
       CAST(amount_cents AS REAL)/100 AS amount
FROM orders ORDER BY id;
```

## Строковые функции и шаблоны

LENGTH, LOWER, UPPER, TRIM, SUBSTR/SUBSTRING, REPLACE, concatenation ||. LIKE использует % для произвольной последовательности, _ для одного символа; для пользовательского шаблона учитывают escaping. SQLite LOWER/UPPER без ICU ориентированы на ASCII, PostgreSQL учитывает locale/collation. ILIKE — расширение PostgreSQL, в SQLite применяй подходящую collation/нормализацию. Параметры запроса защищают от SQL injection, но не отменяют смысл wildcard.

```sql-market
SELECT id, name, UPPER(category) AS category_upper
FROM products
WHERE category LIKE 'e%'
ORDER BY id;
```

## Числовые функции и округление

ABS, ROUND, CEIL/FLOOR (доступность функций в SQLite зависит от сборки), MIN/MAX как агрегаты или скаляры в SQLite. Округление денежных расчётов зависит от правил бизнеса. Для среднего округляй после агрегации, иначе накопишь ошибку; учитывай тип numeric/real и формат вывода.

```sql-market
SELECT ROUND(AVG(amount_cents)/100.0,2) AS average_amount
FROM orders WHERE status='paid';
```

## Вычисления и бизнес-правила

При подготовке признаков обрати внимание на диапазон, пропуски и единицы измерения. Признак average paid check = сумма оплаченных заказов / число оплаченных заказов, включая нулевые суммы если контракт допускает, но NULL при отсутствии заказов. Фильтры должны применяться к тому же набору строк для числителя и знаменателя. SQL не должен скрывать ошибку деления/неизвестные данные случайным COALESCE.
