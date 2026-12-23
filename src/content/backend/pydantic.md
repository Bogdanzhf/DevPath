## DTO и границы доверия
Pydantic v2 преобразует данные в модель с типами и ограничениями. Модель входа не совпадает с доменной сущностью или записью БД: DTO определяет договор c клиентом. В обычном режиме возможна coercion, например "123" → 123; строгий режим полезен там, где тип важен. ConfigDict(extra="forbid") отклоняет неожиданные поля; default поведение обычно игнорирует лишние.

```python-backend
from pydantic import BaseModel, ConfigDict, Field


class OrderIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    sku: str = Field(min_length=1, max_length=80)
    quantity: int = Field(ge=1, le=100, strict=True)


print(OrderIn.model_validate({"sku": "A-1", "quantity": 2}))
```

## Поля, defaults, вложенные модели
Field задаёт constraints, alias, описание schema. Field(default_factory=list) создаёт новое значение для каждого объекта. Optional[T] означает, что допустим None, и само по себе не делает поле необязательным в Pydantic v2; нужен default. Для входа из ORM используют ConfigDict(from_attributes=True) и model_validate. Не сериализуйте произвольные объекты БД напрямую.

```python-backend
from pydantic import BaseModel, Field


class Line(BaseModel):
    sku: str
    cents: int = Field(ge=0)


class Order(BaseModel):
    lines: list[Line] = Field(default_factory=list)


print(Order.model_validate({"lines": [{"sku": "x", "cents": 150}]}).model_dump())
```

## Валидация полей и модели
field_validator(mode="before") получает сырой input, mode="after" получает проверенный тип. model_validator(mode="after") полезен для нескольких полей и возвращает self. Ошибки ValueError преобразуются в ValidationError; не используйте assert для обязательного production-контракта (Python -O отключает assert). Проверка уникальности в БД остаётся в сервисе/репозитории.

```python-backend
from pydantic import BaseModel, model_validator
from typing import Self


class Interval(BaseModel):
    start: int
    end: int

    @model_validator(mode="after")
    def check_range(self) -> Self:
        if self.end < self.start:
            raise ValueError("Конец раньше начала")
        return self
```

## Сериализация, частичное обновление и версии
model_dump(mode="json") возвращает JSON-совместимые структуры; model_dump_json() — JSON-строку. exclude_unset=True использует model_fields_set и отличает отсутствующее поле от явного None. field_serializer и model_serializer влияют на вывод. model_copy(update=...) не валидирует переданные обновления: если данные недоверенные, повторно валидируйте объединённый dict.

```python-backend
from pydantic import BaseModel


class Patch(BaseModel):
    title: str | None = None


print(Patch().model_dump(exclude_unset=True))
print(Patch(title=None).model_dump(exclude_unset=True))
```

## Union, TypeAdapter, schema
Для разных событий используйте discriminated union по Literal-полю kind. Он выбирает вариант по тегу и генерирует schema, удобную для клиентов. TypeAdapter валидирует тип без отдельного BaseModel (например list[OrderIn]), умеет формировать schema и сериализовать. Для произвольных union проверяйте поведение на пересечениях типов.

```python-backend
from typing import Annotated, Literal
from pydantic import BaseModel, Field, TypeAdapter


class Paid(BaseModel):
    kind: Literal["paid"]
    cents: int


class Cancelled(BaseModel):
    kind: Literal["cancelled"]
    reason: str


Event = Annotated[Paid | Cancelled, Field(discriminator="kind")]
print(TypeAdapter(Event).validate_python({"kind": "paid", "cents": 10}))
```

## Settings и конфигурация
pydantic-settings предоставляет BaseSettings и SettingsConfigDict. Environment variables читаются во время создания, .env опционален (локальный dev). Секреты берут из окружения/секрет-хранилища; SecretStr маскирует repr, но не шифрует данные. Объект settings создают один раз на процесс или через кешируемую зависимость, передают явно в тестах. Не коммитьте .env, не логируйте модель с секретами и проверяйте обязательные настройки на старте.
