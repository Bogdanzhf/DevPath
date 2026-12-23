## WITH и читаемая декомпозиция

CTE именует промежуточный набор в пределах одного statement. Удобен для «сначала отфильтровать → агрегировать → соединить → ранжировать». Определяй grain каждого CTE. Это не постоянная таблица и не гарантия материализации.

```sql-market
WITH paid AS (
 SELECT user_id,amount_cents FROM orders WHERE status='paid'
), by_user AS (
 SELECT user_id,SUM(amount_cents) AS revenue FROM paid GROUP BY user_id
)
SELECT u.id,COALESCE(b.revenue,0) AS revenue
FROM users u LEFT JOIN by_user b ON b.user_id=u.id ORDER BY u.id;
```

## Материализация и планы

PostgreSQL может inline однократно используемые non-recursive CTE без side effects и выбирать материализацию в зависимости от запроса. MATERIALIZED и NOT MATERIALIZED управляют стратегией в поддерживаемых случаях. SQLite трактует эти ключевые слова как hints. Не считай CTE автоматически быстрее/медленнее подзапроса: сравнивай планы и объёмы. Повторное использование тяжёлого CTE может быть полезно, но ограничить predicate pushdown.

## Рекурсивный CTE

WITH RECURSIVE имеет anchor и recursive term. Anchor создаёт начальные строки, recursive часть строит следующую итерацию из рабочего набора до прекращения роста. UNION удаляет повторяющиеся полные строки, UNION ALL сохраняет их. Если добавлять depth/path, повтор узла с новым depth уже другая строка, поэтому нужны явная защита от циклов и граница.

```sql-org
WITH RECURSIVE team(id,name,depth) AS (
 SELECT id,name,0 FROM employees WHERE id=1
 UNION ALL
 SELECT e.id,e.name,t.depth+1
 FROM employees e JOIN team t ON e.manager_id=t.id
)
SELECT id,name,depth FROM team ORDER BY depth,id;
```

## Граф, пути и защита от циклов

Граф зависимостей задач может иметь несколько путей к одной вершине. Для достижимости достаточно рекурсивного набора идентификаторов с UNION, а для путей — path и проверка, что следующий узел ещё не посещён. SQLite хранит path строкой с delimiters, PostgreSQL поддерживает массивы, SEARCH/CYCLE. Не путай порядок результатов с порядком физической рекурсии.

```sql-org
WITH RECURSIVE reach(id) AS (
 SELECT prerequisite_id FROM dependencies WHERE task_id=6
 UNION
 SELECT d.prerequisite_id FROM dependencies d JOIN reach r ON d.task_id=r.id
)
SELECT id FROM reach ORDER BY id;
```

## Генерация календаря

CTE может создавать числа, календарные даты и небольшие series. PostgreSQL предоставляет generate_series, SQLite — рекурсивный CTE. Верхняя граница должна быть конечной. Для регулярной аналитики обычно удобнее постоянное измерение календаря.

```sql-market
WITH RECURSIVE days(day) AS (
 SELECT '2025-03-01'
 UNION ALL SELECT date(day,'+1 day') FROM days WHERE day<'2025-03-07'
)
SELECT day FROM days ORDER BY day;
```

## Применение в проекте

Декомпозируй отчёт на CTE: paid order grain, monthly user aggregation, calendar/customer grid, final metric. Проверь каждую часть отдельным SELECT. Вложенность должна помогать отлаживать, а не скрывать ошибочный JOIN. Для рекурсивной hierarchy проверь корень, листья, orphan/cycle, нескольких родителей и максимальную глубину.
