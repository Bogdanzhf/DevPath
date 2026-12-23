## Границы метрик и единица анализа

Каждую метрику начинай с определения числителя, знаменателя, grain, окна, фильтра (например paid) и единицы измерения. GMV, net cash, выручка и прибыль отличаются. При расчёте пользовательской метрики предварительно агрегируй факты до user_id. Для эксперимента используй всех назначенных eligible пользователей (intent-to-treat), если выбран именно этот контракт.

```sql-market
SELECT COUNT(*) AS paid_orders,
 COUNT(DISTINCT user_id) AS buyers,
 SUM(amount_cents) AS gmv_cents,
 ROUND(AVG(amount_cents),2) AS aov_cents
FROM orders WHERE status='paid';
```

## DAU, WAU, MAU и активность

DAU — уникальные активные пользователи за день, WAU/MAU — за согласованное недельное/месячное окно. Определи активное событие. SUM(DAU) не равен MAU, потому что пользователь может быть активен в несколько дней. Anonymous NULL обычно не считается user_id, если нет стабильного anonymous identity. Rolling MAU — COUNT DISTINCT для последних 30 дней либо оптимизированная модель на больших объёмах.

```sql-market
SELECT date(event_time) AS day,COUNT(DISTINCT user_id) AS dau
FROM events GROUP BY date(event_time) ORDER BY day;
```

## Воронка с последовательностью этапов

Воронка view → cart → purchase должна учитывать этапы, scope (сессия/пользователь/продукт), порядок и допустимый gap. Просто COUNT DISTINCT пользователей с каждым событием может дать неверные конверсии при покупках до корзины. Выбирай допустимые совпадения последовательно, при равном времени используй event_id как tie-breaker. В примере для каждой сессии проверяем существование упорядоченной цепочки.

```sql-market
SELECT DISTINCT v.session_id
FROM events v
WHERE v.event_type='view' AND EXISTS (
 SELECT 1 FROM events c
 WHERE c.session_id=v.session_id AND c.event_type='cart'
 AND (c.event_time,c.id)>(v.event_time,v.id) AND EXISTS (
  SELECT 1 FROM events p WHERE p.session_id=c.session_id AND p.event_type='purchase'
  AND (p.event_time,p.id)>(c.event_time,c.id)
 )
) ORDER BY v.session_id;
```

## Когорты и retention

Cohort — набор пользователей с одинаковым моментом включения (например месяц регистрации). Retention на период t = число пользователей когорты с активностью в периоде t / размер когорты. Нужно дедуплицировать до (user,period) и сохранять пользователей без событий в знаменателе. Ненаблюдаемые будущие периоды (right censoring) не равны нулевому retention.

```sql-market
WITH cohort AS (
 SELECT id,substr(signup_date,1,7) AS cohort FROM users
), activity AS (
 SELECT DISTINCT user_id,substr(event_time,1,7) AS month
 FROM events WHERE user_id IS NOT NULL
)
SELECT c.cohort,a.month,COUNT(*) AS active_users
FROM cohort c JOIN activity a ON a.user_id=c.id AND a.month>=c.cohort
GROUP BY c.cohort,a.month ORDER BY c.cohort,a.month;
```

## A/B: датасет для статистического анализа

Единица рандомизации и анализа должна совпадать или учитывать кластеризацию. Определи time zero assigned_at и окно наблюдения. Соедини assignments с user-level outcome через LEFT JOIN, чтобы не потерять неконвертировавшихся. Дату заказа проверяй >= assigned_at. Для A/B выгружай user_id, variant, outcome, exposure/eligibility по контракту. SRM проверяет фактические группы против ожидаемого распределения; значимость потребует статистики отдельной главы.

```sql-market
WITH outcomes AS (
 SELECT a.user_id,a.variant,COUNT(o.id) AS paid_orders,
 COALESCE(SUM(o.amount_cents),0) AS revenue
 FROM assignments a LEFT JOIN orders o ON o.user_id=a.user_id
 AND o.status='paid' AND o.created_at>=a.assigned_at
 GROUP BY a.user_id,a.variant
)
SELECT variant,COUNT(*) AS n,
 SUM(CASE WHEN paid_orders>0 THEN 1 ELSE 0 END) AS converted,
 ROUND(AVG(revenue),2) AS arpu_cents
FROM outcomes GROUP BY variant ORDER BY variant;
```

## RFM, сегментация и unit economics

Recency — время после последней покупки относительно фиксированного as_of, frequency — количество покупок, monetary — сумма. У пользователей без покупок recency NULL, F/M ноль. ARPU = выручка/все eligible users, ARPPU = выручка/платящие. CAC = затраты на привлечение / новые привлечённые пользователи, LTV требует окна, допущений и маржи. Избегай деления на ноль и leakage при построении признаков.
