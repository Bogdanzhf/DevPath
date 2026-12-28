## Transaction boundary и единица работы
Одна бизнес-операция может менять несколько записей: заказ, позиции, остаток, outbox event. Транзакция делает их видимыми вместе (commit) или отменяет все (rollback). ACID: atomicity, consistency (инварианты и ограничения), isolation, durability. Ошибка после commit при отправке HTTP-ответа неоднозначна для клиента; идемпотентность сохраняет результат операции.

SQLAlchemy 2.0 Core предоставляет SQL expression и Connection, ORM отображает классы в таблицы и управляет identity map и unit of work. Engine управляет dialect/pool; Session — единица работы, не глобальный singleton. Сессия на запрос или use case, одна транзакция на атомарное изменение.

## Модели, запросы и параметры SQLAlchemy
Используйте DeclarativeBase, Mapped, mapped_column, select и scalars. query-стиль старых версий встречается в legacy. ORM-модель не возвращается наружу без DTO. example:

```python-backend
from sqlalchemy import create_engine, select, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, Session


class Base(DeclarativeBase):
    pass


class Order(Base):
    __tablename__ = "orders"
    id: Mapped[int] = mapped_column(primary_key=True)
    state: Mapped[str] = mapped_column(String(20))


engine = create_engine("sqlite://")
Base.metadata.create_all(engine)
with Session(engine) as session, session.begin():
    session.add(Order(state="draft"))
with Session(engine) as session:
    print(session.scalars(select(Order).where(Order.state == "draft")).one().id)
engine.dispose()
```

Не строите SQL из f-string входного текста. select/where и bindparam разделяют запрос и значение. Имена таблиц/полей нельзя передать как параметр значения: их выбирают из allowlist.

## Async session и загрузка связей
Для async применяйте create_async_engine с совместимым драйвером (например asyncpg или aiosqlite), async_sessionmaker и async with. AsyncSession не thread/task-safe. Несколько конкурентных tasks требуют независимых sessions и ограниченного pool. Не полагайтесь на неявное lazy I/O в async: selectinload/joinedload или явный refresh; N+1 увеличивает количество запросов. expire_on_commit=False в async позволяет читать уже загруженные поля после commit, но может оставить устаревшие данные.

```python-backend
import asyncio
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker


async def main():
    engine = create_async_engine("sqlite+aiosqlite://")
    factory = async_sessionmaker(engine, expire_on_commit=False)
    try:
        async with factory() as session, session.begin():
            print((await session.execute(text("SELECT 1"))).scalar_one())
    finally:
        await engine.dispose()


asyncio.run(main())
```

## Изоляция, инварианты и конкуренция
Read Committed, Repeatable Read, Serializable имеют диалектные особенности. Lost update предотвращают атомарным SQL UPDATE ... WHERE version=:old, pessimistic lock (SELECT FOR UPDATE в поддерживающей БД) или serializable с повтором целой транзакции. Unique constraint гарантирует уникальность при concurrency, предварительный SELECT сам по себе нет. Не держите транзакцию открытой во время запроса к внешнему API.

Deadlock или serialization failure должен приводить к rollback и ограниченному повтору всей логической операции. SAVEPOINT/nested trans позволяет отменить подоперацию. Ошибка IntegrityError требует rollback перед повторным использованием сессии.

## Миграции и граница с БД
Alembic revision хранит upgrade/downgrade, autogenerate проверяют вручную. В production schema обновляют миграциями с блокировками/оценкой времени. Expand-contract: add nullable column, backfill batch, переключить код, затем удалить старое поле. create_all уместен для изолированных тестов, не выполняет полноценную миграцию существующей схемы. Контрольный backup/restore, отдельная роль миграций, ограниченные application privileges.

## Практическая интеграция
Порты repo позволяют чистому сервису оперировать доменом. UoW выдаёт repositories и управляет commit/rollback. HTTP endpoint преобразует ошибки (duplicate order → 409, missing → 404) и возвращает DTO после успешного commit. SQLite подходит для автономных упражнений этой главы, но блокировки и типы отличаются от PostgreSQL. Отдельная глава SQL/СУБД углубит драйверы, индексы, планы, PostgreSQL, MySQL, MSSQL, Redis, MongoDB, ClickHouse.


## Миграция Alembic при одновременной работе двух версий API

Нужно заменить orders.amount в целых рублях на amount_cents в копейках. При постепенной раскатке старая версия пишет только рубли. Прямое переименование сразу ломает её запросы. Сгенерируй ревизию, проверь вручную тип, допускаемые NULL и блокировки. Автогенерация может показать переименование как пару удаления и добавления. [Документация Alembic](https://alembic.sqlalchemy.org/en/latest/autogenerate.html)

Фрагмент файла ревизии для проекта с установленным Alembic. Его выполняет среда миграций командой `alembic upgrade head` после настройки подключения и идентификаторов ревизии.

~~~py
from alembic import op
import sqlalchemy as sa

def upgrade():
    op.add_column("orders", sa.Column("amount_cents", sa.BigInteger(), nullable=True))

def downgrade():
    op.drop_column("orders", "amount_cents")
~~~

1. Добавь поле. Пока работают старые процессы, источником истины остаются рубли. Новая версия пишет обе суммы одной транзакцией.
2. Дождись остановки всех старых писателей. Перенеси исторические суммы порциями по первичному ключу. Повторно сверь даже заполненные строки, которые могли устареть во время совместной работы.
3. Проверь число NULL и расхождения с amount × 100. На больших таблицах отдельно оцени длительность установки ограничения. Переключи чтение и дождись исчезновения старых читателей.
4. Разрешай дробные рубли только после пересмотра плана отката. Удаление нового столбца уничтожит точность. Если частичные рубли уже записаны, подготовь исправляющую миграцию вперёд.

При репетиции останови перенос на половине диапазона, измени уже пройденный заказ и перезапусти обработку. Проверяй итог по значениям и журналу расхождений, одного счётчика строк недостаточно.
