## Окно сохраняет строки

GROUP BY сворачивает строки в группы. Оконная функция добавляет значение на каждой строке результата после WHERE/GROUP BY/HAVING. OVER задаёт partition, порядок и frame. SUM(amount) OVER(PARTITION BY user_id) повторяет общую сумму пользователя на всех его заказах.

```sql-market
SELECT id,user_id,amount_cents,
       SUM(amount_cents) OVER(PARTITION BY user_id) AS user_revenue
FROM orders WHERE status='paid' ORDER BY user_id,id;
```

## PARTITION BY и ORDER BY

PARTITION BY делит результат на независимые окна, без него окно всё множество строк. ORDER BY внутри OVER определяет порядок вычисления, но не порядок итогового SELECT. Tie-breaker id важен при ROW_NUMBER, LAG, LEAD и рамках ROWS. При RANK намеренно не добавляй id к ключу ранга, иначе равные значения перестанут иметь общий ранг. Для отображения сортируй отдельно.

## ROW_NUMBER, RANK, DENSE_RANK, NTILE

ROW_NUMBER присваивает уникальный номер в partition. RANK даёт одинаковый ранг равным peer rows с пропуском следующих номеров. DENSE_RANK не оставляет пропусков. NTILE(n) распределяет строки по n группам приблизительно одинакового размера. PERCENT_RANK=(rank-1)/(n-1), один элемент даёт 0. CUME_DIST — доля строк с порядком не позже текущего peer.

```sql-org
SELECT id,dept_id,salary,
 ROW_NUMBER() OVER(PARTITION BY dept_id ORDER BY salary DESC,id) AS rn,
 RANK() OVER(PARTITION BY dept_id ORDER BY salary DESC) AS rnk,
 DENSE_RANK() OVER(PARTITION BY dept_id ORDER BY salary DESC) AS dense_rnk
FROM employees ORDER BY dept_id,salary DESC,id;
```

## LAG, LEAD и first/last

LAG(expr,offset,default) получает значение предыдущей строки (если нет, default), LEAD — следующей. Это соседство по оконному ORDER BY, а не гарантированно календарный день. FIRST_VALUE/LAST_VALUE/NTH_VALUE учитывают frame, в отличие от LAG/LEAD. Для LAST_VALUE всей группы задай полную frame, иначе default с ORDER BY часто возвращает текущего peer.

```sql-market
SELECT id,user_id,amount_cents,
 LAG(amount_cents) OVER(PARTITION BY user_id ORDER BY created_at,id) AS previous
FROM orders WHERE status='paid' ORDER BY user_id,created_at,id;
```

## Top-N и фильтрация окна

Оконная функция недоступна напрямую WHERE/HAVING того же SELECT. Используй CTE/подзапрос с rn, потом WHERE rn<=N. QUALIFY имеется в отдельных диалектах, в PostgreSQL/SQLite применяй вложение. ROW_NUMBER даёт максимум N строк на группу, DENSE_RANK — N различных значений и может вернуть больше строк.

```sql-market
WITH ranked AS (
 SELECT id,category,price_cents,
 DENSE_RANK() OVER(PARTITION BY category ORDER BY price_cents DESC) AS rnk
 FROM products
)
SELECT id,category,price_cents FROM ranked WHERE rnk<=2
ORDER BY category,price_cents DESC,id;
```

## Несколько окон и агрегирование

WINDOW w AS (...) позволяет переиспользовать одинаковое partition/order. Можно агрегировать по месяцу и применить окно к агрегированным месячным строкам, например SUM(SUM(amount)) OVER(ORDER BY month). Для читаемости часто CTE. Если нужно ранжировать пользователей по общей выручке, окно должно работать на user-level, а не на деталях order-level.
