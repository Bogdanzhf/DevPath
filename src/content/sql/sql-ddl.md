## CREATE TABLE и контракт схемы

DDL определяет структуру: CREATE, ALTER, DROP, TRUNCATE (PostgreSQL, в SQLite DELETE без WHERE), CREATE VIEW/INDEX. Типы, defaults, NULL и constraints задают контракт. В SQLite INTEGER PRIMARY KEY — alias rowid в обычной rowid-таблице, не требует AUTOINCREMENT для обычного ID. PostgreSQL GENERATED ... AS IDENTITY использует sequence. Идентификаторы с двойными кавычками чувствительны к регистру/правилам СУБД; лучше snake_case без кавычек.

```sql-script-empty
CREATE TABLE customers (
 id INTEGER PRIMARY KEY,
 email TEXT NOT NULL UNIQUE,
 name TEXT NOT NULL
);
CREATE TABLE purchases (
 id INTEGER PRIMARY KEY,
 customer_id INTEGER NOT NULL REFERENCES customers(id),
 amount_cents INTEGER NOT NULL CHECK(amount_cents >= 0)
);
```

## PRIMARY KEY, UNIQUE, CHECK и NOT NULL

PRIMARY KEY идентифицирует запись, UNIQUE ограничивает дубли (NULL обычно может встречаться несколько раз, PostgreSQL допускает NULLS NOT DISTINCT). CHECK требует, чтобы выражение не было FALSE, поэтому NULL часто проходит. Для обязательного количества нужны NOT NULL и CHECK(qty>0). Составной unique обеспечивает scoped idempotency, например UNIQUE(tenant_id,key). SQLite исторически допускает NULL у некоторых non-INTEGER PRIMARY KEY в ordinary tables — используйте NOT NULL явно или STRICT/WITHOUT ROWID.

## FOREIGN KEY и действия ON DELETE

FK ограничивает ссылки на существующий PK/unique key. ON DELETE CASCADE удаляет зависимые строки, SET NULL обнуляет nullable FK, RESTRICT/NO ACTION запрещают несовместимое удаление (различаются моментом проверки в системах с deferred constraints). SQLite PRAGMA foreign_keys=ON на каждом соединении; DevPath включает его при создании базы. Индекс по referencing columns часто помогает при JOIN и проверках delete.

```sql-script-empty
CREATE TABLE parent (id INTEGER PRIMARY KEY);
CREATE TABLE child (
 id INTEGER PRIMARY KEY,
 parent_id INTEGER NOT NULL REFERENCES parent(id) ON DELETE CASCADE
);
INSERT INTO parent VALUES (1);
INSERT INTO child VALUES (1,1);
DELETE FROM parent WHERE id=1;
```

## ALTER, миграции и совместимость

ALTER TABLE ADD COLUMN добавляет атрибут. SQLite поддерживает ограниченный набор ALTER по сравнению с PostgreSQL (rename/add/drop column с ограничениями), сложные изменения требуют rebuild table. Production migration: сначала добавить совместимое поле, заполнить batch, обновить приложение, затем ужесточить/удалить. Проверяй lock time, backups и rollback. DROP удаляет объект и данные.

```sql-script-operations
ALTER TABLE inventory ADD COLUMN updated_at TEXT;
UPDATE inventory SET updated_at='2025-03-05' WHERE sku='A';
```

## VIEW, индексы и introspection

CREATE VIEW описывает именованный запрос. Индексы создаются CREATE INDEX, UNIQUE INDEX может enforce uniqueness, но типы и синтаксис отличаются. SQLite PRAGMA table_info('inventory') показывает столбцы, sqlite_master хранит schema, PostgreSQL information_schema/pg_catalog. DDL-практика проверяет состояние базы и реальное отклонение нарушения ограничения, а не только наличие ключевого слова.
