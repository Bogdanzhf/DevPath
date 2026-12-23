import type { Question } from '../../curriculum';
import { parseSections, type Detail } from '../python-core';
const files=import.meta.glob<string>('./*.md',{eager:true,query:'?raw',import:'default'});
const pg=(path:string,label:string)=>({label,href:'https://www.postgresql.org/docs/19/'+path});
const lite=(path:string,label:string)=>({label,href:'https://www.sqlite.org/'+path});
function q(prompt:string,answer:string,wrong:string[],explanation:string):Question {
  const options=[...wrong];
  options.splice(Array.from(prompt).reduce((sum,char)=>sum+char.charCodeAt(0),0)%(wrong.length+1),0,answer);
  return {prompt,answer,options,explanation};
}
function detail(id:string,objectives:string[],sources:Detail['sources'],questions:Question[]):Detail {
  return {sections:parseSections(files['./'+id+'.md']),objectives,sources,questions,version:'SQL · SQLite / PostgreSQL 19'};
}
export const sqlDetails:Record<string,Detail>={
  "sql-model":detail("sql-model",["Определять grain, ключи и кардинальность","Выбирать типы и ограничения","Понимать модель OLTP/OLAP и нормализацию"],[pg("ddl-constraints.html","Ограничения"),pg("datatype.html","Типы данных"),lite("datatype3.html","SQLite: типы")],[
    q("Что описывает grain?", "Смысл одной строки", ["Физический порядок","Цвет таблицы"], "Order и order item имеют разное зерно."),
    q("Какая связь у заказа и позиций?", "1:N", ["1:1 всегда","Без ключей"], "Позиции ссылаются на order_id."),
    q("Что хранить как историческую цену покупки?", "Цену позиции заказа на момент покупки", ["Всегда текущую цену каталога","Только название товара"], "История не должна изменяться вместе с каталогом."),
    q("Как лучше хранить суммы в SQLite для точной арифметики?", "Целые минимальные денежные единицы", ["REAL всегда точен","Строку с символом валюты"], "Integer cents исключает бинарное округление."),
    q("Зачем нормализация?", "Уменьшить зависимости и аномалии обновления", ["Увеличить дубли","Гарантировать ORDER BY"], "Ключи и зависимости определяют модель."),
  ]),
  "sql-basics":detail("sql-basics",["Писать фильтры и проекции","Контролировать порядок и пагинацию","Объяснять логический порядок SELECT"],[pg("queries.html","Запросы"),pg("queries-order.html","Сортировка"),lite("lang_select.html","SQLite SELECT")],[
    q("Какая операция логически предшествует WHERE?", "FROM/JOIN", ["ORDER BY","LIMIT"], "Сначала формируется исходный набор."),
    q("Включает ли BETWEEN обе границы?", "Да", ["Только нижнюю","Нет"], "Для времени часто лучше полуинтервал."),
    q("DISTINCT a,b удаляет дубли по чему?", "По комбинации a,b", ["Только a","Только b"], "Все выбранные выражения задают строку."),
    q("Что гарантирует порядок результата?", "Внешний ORDER BY", ["PRIMARY KEY","LIMIT"], "Физический план может меняться."),
    q("Зачем ID в ORDER BY пагинации?", "Для устойчивого порядка при равных датах", ["Для шифрования","Для GROUP BY"], "Так определяется полный ключ."),
  ]),
  "sql-null":detail("sql-null",["Применять TRUE/FALSE/UNKNOWN","Защищать операции COALESCE и NULLIF","Учитывать NULL в JOIN и IN"],[pg("functions-comparison.html","Сравнения"),pg("functions-conditional.html","Условные выражения"),lite("lang_expr.html","SQLite expressions")],[
    q("NULL = NULL выдаёт?", "UNKNOWN", ["TRUE","FALSE"], "Проверяйте IS NULL."),
    q("FALSE AND UNKNOWN?", "FALSE", ["TRUE","UNKNOWN"], "Ложь уже определяет конъюнкцию."),
    q("COUNT(col) для 1,NULL,0?", "2", ["3","1"], "Только ненулевые значения."),
    q("Что делает NULLIF(5,5)?", "NULL", ["0","5"], "Возвращает NULL при равенстве."),
    q("Почему NOT IN с NULL опасен?", "Несовпадение может стать UNKNOWN", ["NULL превращается в 0","Всегда TRUE"], "NOT EXISTS выражает отсутствие напрямую."),
  ]),
  "sql-expressions":detail("sql-expressions",["Составлять CASE и вычисляемые столбцы","Работать с преобразованиями и строками","Безопасно делить и округлять"],[pg("functions-conditional.html","CASE и COALESCE"),pg("functions-string.html","Строковые функции"),lite("lang_corefunc.html","SQLite functions")],[
    q("Чему равно 5/2 для integer в SQLite/PostgreSQL?", "2", ["2.5","3"], "Нужен дробный тип выражения."),
    q("CASE WHEN выбирает?", "Первое истинное условие", ["Все истинные сразу","Последнее условие"], "Порядок ветвей важен."),
    q("Что означает '_' в LIKE?", "Один символ", ["Любое число символов","NULL"], "% соответствует произвольной последовательности."),
    q("Чем защитить denominator=0?", "NULLIF(denominator,0)", ["DISTINCT","ORDER BY"], "Деление на NULL даёт NULL."),
    q("Что делает CAST('abc' AS INTEGER) в SQLite?", "Может вернуть 0", ["Гарантированно PostgreSQL-style exception","Возвращает abc"], "Диалекты имеют разную типизацию."),
  ]),
  "sql-aggregates":detail("sql-aggregates",["Определять grain GROUP BY","Использовать условные агрегаты и HAVING","Предотвращать двойной счёт при JOIN"],[pg("functions-aggregate.html","Агрегаты"),pg("queries-table-expressions.html","GROUP BY и HAVING"),lite("lang_aggfunc.html","SQLite aggregates")],[
    q("Что возвращает SUM на пустом входе без GROUP BY?", "NULL", ["0 всегда","Нет строк"], "COUNT при этом 0."),
    q("Как фильтровать группы после агрегации?", "HAVING", ["WHERE COUNT(*)","LIMIT"], "WHERE работает до группировки."),
    q("Почему SUM(DISTINCT amount) не лечит fan-out?", "Разные заказы могут иметь одинаковую сумму", ["DISTINCT всегда запрещён","SUM превращает в текст"], "Дедуплицируй по ключу, не по значению."),
    q("COUNT(DISTINCT col) учитывает NULL?", "Нет", ["Да как один","Только при GROUP BY"], "COUNT(col) не учитывает NULL."),
    q("Что даёт FILTER в агрегате?", "Фильтр входных строк конкретного агрегата", ["Фильтр всех строк после ORDER","Новый JOIN"], "Можно посчитать несколько метрик в группе."),
  ]),
  "sql-joins":detail("sql-joins",["Выбирать вид соединения","Оценивать fan-out и ключи","Использовать semi/anti join"],[pg("queries-table-expressions.html","Соединения"),pg("queries-table-expressions.html#QUERIES-JOIN","JOIN"),lite("lang_select.html","SQLite SELECT/JOIN")],[
    q("LEFT JOIN с отсутствующей правой строкой даёт?", "Строку слева с NULL справа", ["Нет строки","Нули справа"], "При WHERE на правом поле она может исчезнуть."),
    q("3 строки слева и 4 справа с равным ключом сколько пар?", "12", ["7","4"], "Все подходящие пары."),
    q("Что проверить для антисоединения с nullable ключом?", "NOT EXISTS", ["COUNT(*)=0 без группировки","NOT IN с NULL"], "EXISTS проверяет наличие строки."),
    q("Как устранить двойной счёт нескольких 1:N?", "Предагрегировать оба факта до общего ключа", ["SUM(DISTINCT amount)","CROSS JOIN"], "Нужно выровнять grain."),
    q("Чем опасен NATURAL JOIN?", "Новые общие столбцы меняют критерий", ["Всегда создаёт Cartesian","Игнорирует NULL"], "Явный ON стабильнее."),
  ]),
  "sql-subqueries":detail("sql-subqueries",["Различать scalar и correlated subquery","Применять EXISTS и универсальные условия","Сравнивать альтернативы с JOIN"],[pg("functions-subquery.html","Подзапросы"),pg("queries-table-expressions.html","LATERAL"),lite("lang_expr.html","SQLite subquery expressions")],[
    q("Что проверяет EXISTS?", "Наличие хотя бы одной строки", ["Равенство SELECT 1","Сумму всех строк"], "Выражение внутри SELECT не влияет."),
    q("Коррелированный подзапрос использует?", "Поля внешней строки", ["Только constants","Новый процесс"], "Логическая корреляция не гарантирует фактический цикл."),
    q("Scalar subquery в PostgreSQL с двумя строками?", "Ошибка", ["Берётся последняя","Всегда NULL"], "Нужен однозначный результат."),
    q("ALL на пустом наборе?", "TRUE", ["FALSE","UNKNOWN"], "Универсальная проверка vacuous truth."),
    q("Как выразить 'купил все товары'?", "Нет товара, который пользователь не купил", ["Любой JOIN","LIMIT 1 без условия"], "Двойное NOT EXISTS."),
  ]),
  "sql-setops":detail("sql-setops",["Выбирать UNION/ALL, INTERSECT, EXCEPT","Контролировать дубликаты","Сверять наборы"],[pg("queries-union.html","Комбинации запросов"),pg("queries-order.html","ORDER BY"),lite("lang_select.html","Compound SELECT")],[
    q("Как сохранить все дубликаты при объединении?", "UNION ALL", ["UNION","INTERSECT"], "ALL сохраняет кратность."),
    q("EXCEPT A и B означает?", "Строки A, отсутствующие в B", ["Общие строки","Все строки обоих"], "Операция направленная."),
    q("Сколько столбцов должно совпасть в частях?", "Одинаковое число", ["Любое","Только первый"], "Типы по позициям должны быть совместимы."),
    q("Как сортировать объединение?", "ORDER BY итогового запроса", ["Полагаться на первый SELECT","DISTINCT без ORDER"], "Порядок гарантируется снаружи."),
    q("Достаточно ли A EXCEPT B для проверки полной эквивалентности?", "Нет, нужна обратная разность и проверка кратности при необходимости", ["Да всегда","Только UNION"], "EXCEPT distinct не выявляет лишние копии."),
  ]),
  "sql-cte":detail("sql-cte",["Декомпозировать запросы через CTE","Строить рекурсивную достижимость и календарь","Учитывать materialization и циклы"],[pg("queries-with.html","WITH и рекурсия"),pg("queries.html","Запросы"),lite("lang_with.html","SQLite WITH")],[
    q("CTE существует сколько?", "В пределах statement", ["Пока работает сервер","Вечно"], "Это именованный подзапрос."),
    q("Что содержит recursive CTE?", "Anchor и recursive term", ["Только SELECT без UNION","Только GROUP BY"], "Рекурсивный член строит следующую итерацию."),
    q("UNION защищает от любых циклов?", "Нет при разных полных строках", ["Да всегда","Только в Python"], "Depth/path могут отличаться при повторе узла."),
    q("CTE всегда материализуется?", "Нет, зависит от оптимизатора и hints", ["Да","Нет никогда"], "Проверяй план."),
    q("Как получить reachable node ровно один раз?", "Рекурсивный набор ID с UNION", ["UNION ALL с depth","LIMIT произвольно"], "Полная строка ID дедуплицируется."),
  ]),
  "sql-windows":detail("sql-windows",["Выбирать partition/order","Применять ranking, lag/lead","Фильтровать окна в CTE"],[pg("functions-window.html","Оконные функции"),pg("tutorial-window.html","Tutorial"),lite("windowfunctions.html","SQLite окна")],[
    q("Окно меняет зерно результата?", "Обычно сохраняет строки", ["Всегда одна строка","Удаляет дубликаты"], "GROUP BY сворачивает строки."),
    q("Какая функция даёт общий ранг без пропусков?", "DENSE_RANK", ["ROW_NUMBER","RANK"], "Peers получают одинаковый плотный ранг."),
    q("Можно ли фильтровать row_number прямо WHERE того же SELECT?", "Нет, используй CTE/подзапрос", ["Да всегда","Только GROUP BY"], "Окна вычисляются позднее."),
    q("Что определяет LAG?", "Предыдущую строку по оконному порядку", ["Предыдущий календарный день всегда","Следующую строку"], "Между строками может быть разрыв."),
    q("Влияет ли ORDER BY внутри OVER на порядок вывода?", "Не гарантирует его", ["Да всегда","Только DESC"], "Нужен внешний ORDER BY."),
  ]),
  "sql-window-advanced":detail("sql-window-advanced",["Различать ROWS/RANGE/GROUPS","Считать rolling, median и running totals","Решать gaps and islands"],[pg("sql-expressions.html#SYNTAX-WINDOW-FUNCTIONS","Оконные рамки"),pg("functions-window.html","Window functions"),lite("windowfunctions.html","SQLite frame")],[
    q("ROWS 2 PRECEDING — это?", "Две предыдущие строки", ["Два дня","Два distinct ключа"], "Рамка зависит от позиции."),
    q("Default frame с ORDER BY при обычном агрегате?", "От начала до текущего peer", ["Всегда весь partition","Только текущая строка"], "Явный ROWS гарантирует нужную семантику."),
    q("LAST_VALUE всей группы требует?", "Полной frame до UNBOUNDED FOLLOWING", ["LIMIT 1","DISTINCT"], "Иначе может остановиться на current peer."),
    q("Как выделять islands произвольных разрывов?", "LAG, флаг разрыва, накопительная SUM", ["Только MAX","DISTINCT по всем полям"], "Каждый новый флаг меняет номер группы."),
    q("Медиана [1,9] равна?", "5", ["1","9"], "Среднее двух центральных значений."),
  ]),
  "sql-dates":detail("sql-dates",["Фильтровать временные окна","Агрегировать даты и строить календарь","Учитывать timezone и event time"],[pg("datatype-datetime.html","Типы времени"),pg("functions-datetime.html","Дата и время"),lite("lang_datefunc.html","SQLite date functions")],[
    q("Как выбрать полный март?", "ts >= 2025-03-01 AND ts < 2025-04-01", ["BETWEEN 01 и 31 без времени","ts = '2025-03'"], "Полуинтервал покрывает дробные секунды."),
    q("timestamptz представляет?", "Момент времени", ["Текст с неизменной зоной","Только дату"], "Отображение зависит от TimeZone."),
    q("SUM дневных событий выводит пустые дни?", "Нет без календаря", ["Да автоматически","Только при DISTINCT"], "Calendar LEFT JOIN сохраняет пустые даты."),
    q("unixepoch(b)-unixepoch(a) даёт?", "Секунды", ["Месяцы","Дни"], "Для календарных месяцев нужен иной расчёт."),
    q("Почему календарный день при DST не равен 24 часам всегда?", "Переход часового смещения", ["SQL округляет","COUNT неверен"], "Отличай календарь и elapsed time."),
  ]),
  "sql-analytics":detail("sql-analytics",["Вычислять GMV, AOV, DAU/MAU и RFM","Строить воронки, retention и A/B datasets","Согласовывать grain и eligibility"],[pg("functions-aggregate.html","Агрегаты метрик"),pg("queries-with.html","CTE"),lite("lang_select.html","SQLite SELECT")],[
    q("SUM(DAU) равен MAU?", "Нет, повторы пользователей между днями", ["Да всегда","Только в феврале"], "MAU — distinct за окно."),
    q("Для воронки важны?", "Порядок этапов и scope", ["Только число purchase","Только количество views"], "Покупка до корзины не завершает заданную воронку."),
    q("Кого оставлять в A/B ITT denominator?", "Всех eligible назначенных пользователей", ["Только покупателей","Только активных B"], "Иначе возникает selection bias."),
    q("Будущий ненаблюдаемый период retention это?", "Цензурированное значение, не ноль", ["Ноль всегда","100%"], "Ещё нет полных данных."),
    q("ARPU делит на кого?", "Всех eligible пользователей", ["Только покупателей","Только заказы"], "ARPPU — на платящих пользователей."),
  ]),
  "sql-quality":detail("sql-quality",["Проверять исходное grain и дубли","Сверять заказы, позиции и платежи","Понимать incremental ELT и view"],[pg("sql-createview.html","VIEW"),pg("sql-creatematerializedview.html","Materialized view"),lite("lang_createview.html","SQLite VIEW")],[
    q("Как найти duplicate business key?", "GROUP BY key HAVING COUNT(*)>1", ["LIMIT","SUM(DISTINCT key)"], "Группа показывает кратность."),
    q("Latest-version dedup требует?", "ROW_NUMBER по версии и tie-breaker", ["Простой DISTINCT всех полей","CROSS JOIN"], "Выбираем одну запись по определённому порядку."),
    q("Net cash учитывает refund?", "Вычитает положительную сумму refund", ["Добавляет failed","Всегда равен GMV"], "Платёжные события и заказы имеют разное grain."),
    q("Обычный VIEW хранит?", "Определение запроса", ["Отдельный результат навсегда","Индекс автоматически"], "Материализация — другая структура."),
    q("Late event при incremental обработке требует?", "Overlap/reprocessing и идемпотентность", ["Игнорировать всегда","TRUNCATE production"], "Watermark не устраняет опоздания."),
  ]),
  "sql-ddl":detail("sql-ddl",["Создавать схемы с constraints","Понимать FK actions, миграции и views","Проверять ограничения реально"],[pg("ddl-constraints.html","PostgreSQL constraints"),pg("sql-altertable.html","ALTER TABLE"),lite("lang_createtable.html","SQLite CREATE TABLE")],[
    q("Достаточно CHECK(qty>0) для запрета NULL?", "Нет, нужен NOT NULL", ["Да всегда","Только UNIQUE"], "UNKNOWN не является FALSE для CHECK."),
    q("Что гарантирует FOREIGN KEY?", "Ссылочную целостность", ["Сортировку","Автоматическое удаление всегда"], "Действие удаления определяется отдельно."),
    q("UNIQUE допускает NULL в обычном режиме?", "Обычно несколько NULL допустимы", ["Никогда","Только один везде"], "Диалекты имеют особенности."),
    q("Как включить FK в SQLite?", "PRAGMA foreign_keys=ON на соединении", ["SELECT DISTINCT","CREATE VIEW"], "DevPath включает при setup."),
    q("Как безопасно менять схему при rolling deploy?", "Expand-contract с backfill", ["Сразу удалить нужный столбец","Всегда DROP DATABASE"], "Старые и новые версии совместимы."),
  ]),
  "sql-dml":detail("sql-dml",["Вставлять и обновлять данные безопасно","Использовать RETURNING и UPSERT","Понимать rowcount и параметризацию"],[pg("sql-insert.html","INSERT"),pg("sql-update.html","UPDATE"),lite("lang_upsert.html","SQLite UPSERT")],[
    q("Что делает UPDATE без WHERE?", "Изменяет все строки", ["Только первую","Ничего"], "Фильтр определяет набор изменения."),
    q("Что даёт RETURNING?", "Значения изменённых строк", ["План SQL","Откат транзакции"], "Удобно проверить результат атомарной записи."),
    q("INSERT OR REPLACE в SQLite равен UPDATE?", "Нет, может удалить и заново вставить", ["Да всегда","Только для NULL"], "FK и triggers могут отличаться."),
    q("Что означает excluded в UPSERT?", "Предложенную строку вставки", ["Удалённую строку","Все остальные таблицы"], "Её значения применяются в DO UPDATE."),
    q("Как передавать текст пользователя?", "Bind parameters через драйвер", ["Конкатенацией SQL","Отключить проверку"], "Код и данные должны быть разделены."),
  ]),
  "sql-transactions":detail("sql-transactions",["Применять COMMIT, ROLLBACK, SAVEPOINT","Объяснять isolation и аномалии","Защищать конкурентные изменения"],[pg("transaction-iso.html","Изоляция"),pg("explicit-locking.html","Блокировки"),lite("lang_transaction.html","SQLite транзакции")],[
    q("Что делает ROLLBACK?", "Отменяет незавершённую транзакцию", ["Удаляет все таблицы","Фиксирует изменения"], "Атомарность требует явной границы."),
    q("ROLLBACK TO savepoint отменяет?", "Изменения после точки", ["Всю историю БД","Только SELECT"], "Транзакция остаётся активной."),
    q("Как предотвращается lost update?", "Атомарный UPDATE/проверка версии", ["SELECT без блокировки и UPDATE произвольного значения","ORDER BY"], "Условие проверяется при записи."),
    q("Как обрабатывать serialization failure?", "Откат и retry всей логической транзакции", ["Retry только COMMIT без проверки","Отключить constraints"], "Snapshot и промежуточные решения могли устареть."),
    q("Read Uncommitted в PostgreSQL реализуется как?", "Read Committed", ["Serializable","Repeatable Read"], "СУБД не поддерживает dirty read."),
  ]),
  "sql-performance":detail("sql-performance",["Читать EXPLAIN и план","Подбирать индексы по фильтрам и порядку","Переписывать несаргируемые запросы"],[pg("using-explain.html","EXPLAIN"),pg("indexes-multicolumn.html","Составные индексы"),lite("eqp.html","SQLite EXPLAIN")],[
    q("EXPLAIN ANALYZE исполняет запрос?", "Да", ["Нет никогда","Только при SELECT"], "DML может реально менять данные."),
    q("Почему date(col)=... может не использовать обычный индекс?", "Преобразование поля", ["Индекс всегда отключен","date — число"], "Полуинтервал позволяет искать по исходному ключу."),
    q("Составной индекс (a,b) часто эффективен для?", "Фильтра по a и диапазону b при фиксированном a", ["Только b гарантированно всегда","Всех запросов"], "Порядок ключей имеет значение."),
    q("Чем опасно индексировать все столбцы?", "Write overhead и storage", ["SELECT перестаёт работать","Все строки NULL"], "Индекс должен соответствовать нагрузке."),
    q("Почему SCAN иногда лучший план?", "Маленькая таблица или много совпадений", ["SQLite сломалась","Любой индекс быстрее"], "Cost model выбирает стоимость."),
  ]),
  "sql-interview":detail("sql-interview",["Решать типовые SQL-паттерны под таймером","Объяснять ties, NULL и grain","Проверять крайние случаи и обсуждать план"],[pg("queries.html","SQL queries"),pg("functions-window.html","Ranking"),lite("lang_select.html","SQLite SELECT")],[
    q("Второе уникальное значение требует ранга?", "DENSE_RANK=2", ["ROW_NUMBER=2 всегда","COUNT=2"], "Peers получают одинаковый плотный номер."),
    q("Top-3 строк на группу использует?", "ROW_NUMBER с tie-breaker", ["DENSE_RANK всегда ровно 3","SUM"], "Ранг может вернуть больше при ties."),
    q("Как получить все пользователи без paid заказов?", "NOT EXISTS filtered paid", ["INNER JOIN paid","COUNT(*) в WHERE"], "Не теряем неизвестные правые записи."),
    q("Когда выбирать фильтр до LAG?", "Когда соседство должно считаться только внутри фильтрованного набора", ["Никогда","Всегда после окна"], "Зерно и порядок зависят от контракта."),
    q("Первый шаг в SQL интервью?", "Определить grain результата и контракт", ["Добавить DISTINCT вслепую","Сразу создать индекс"], "Точное условие предотвращает неверную агрегацию."),
  ]),
};
