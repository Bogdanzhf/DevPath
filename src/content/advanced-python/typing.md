## Статический и динамический контракт

Аннотация описывает ожидаемые типы для IDE и анализаторов, CPython обычно не проверяет её при вызове. `Any` допускает операции без проверки и распространяет потерю информации; `object` требует сужения перед операцией, характерной для конкретного типа. `Never` описывает невозможное значение, `NoReturn` — функцию, которая не возвращается обычным способом. `Literal` ограничивает допустимые литералы.

```python
from typing import Any, Literal, Never
def parse(value: object) -> int:
    if isinstance(value,str):
        return int(value)
    if type(value) is int:
        return value
    raise TypeError('expected int or str')
def fail(message: str) -> Never:
    raise ValueError(message)
print(parse('5'))
```

Для внешнего JSON, сообщений и HTTP-параметров нужен runtime-валидатор, например собственная проверка или Pydantic. Type checker проверяет согласованность статических предположений, а не содержимое реального входящего payload. В Python 3.14 аннотации по умолчанию вычисляются отложенно (PEP 649/749); `annotationlib` предоставляет разные формы получения аннотаций. `typing.get_type_hints()` вычисляет их с учётом контекста и может исполнить выражения, заданные в недоверенном коде.

## Union, Optional и narrowing

`int | str` — объединение типов; `str | None` эквивалент Optional[str], но не делает параметр необязательным. Необязательность вызова определяется значением по умолчанию. Сужение через `is None`, isinstance, литеральное поле и match помогает уточнить тип внутри ветви. Например, `if x is not None:` оставляет не-None значение. Проверка truthiness потеряет допустимую пустую строку или ноль.

```python
def limit(value: int | None = None) -> int:
    return 100 if value is None else value
print(limit(0),limit())
```

`TypeGuard[T]` позволяет пользовательскому предикату сужать положительную ветвь; `TypeIs[T]` должен описывать совместимый подтип и поддерживает положительное и отрицательное сужение. Runtime-проверка должна действительно поддерживать контракт. `assert isinstance` также может сужать тип статически; для валидации внешнего входа используйте явное условие, так как assert отключается при -O.

## Контейнеры и типовая структура

`list[int]`, `dict[str,int]`, `tuple[int,str]`, `tuple[int,...]` описывают коллекции, `collections.abc.Iterable`, Iterator, Sequence, Mapping описывают поведение. `Sequence` удобна для чтения по индексу, Iterable — если нужен только обход. Runtime `isinstance(x,list[int])` вызывает TypeError: параметризованный список не означает проверку всех элементов.

`TypedDict` описывает словарь фиксированной схемы для анализатора. Он поддерживает Required, NotRequired и total=False, а также ReadOnly для статических ограничений ключей. Это обычный dict в runtime, поэтому отсутствие обязательного ключа проверяется отдельным валидатором. `NewType` создаёт отличимое для анализатора имя типа на базе исходного; runtime-вызов оставляет значение. `type Alias = ...` создаёт type alias, не самостоятельный номинальный тип.

```python
from typing import TypedDict, NotRequired, NewType
OrderId=NewType('OrderId',int)
class OrderPayload(TypedDict):
    order_id:OrderId
    amount:int
    comment:NotRequired[str]
o:OrderPayload={'order_id':OrderId(7),'amount':100}
print(o)
```

## overload, Literal и контракты результата

`@overload` сообщает анализатору несколько сигнатур с зависимыми типами параметра и результата. В runtime требуется одна реализация с тем же именем после overload-объявлений. `Annotated[T, metadata]` прикрепляет метаданные к T; анализатор обычно рассматривает исходный T, библиотеки могут интерпретировать metadata по своему контракту.

```python
from typing import overload,Literal
@overload
def convert(value:int,mode:Literal['text'])->str: ...
@overload
def convert(value:int,mode:Literal['number'])->int: ...
def convert(value:int,mode:Literal['text','number'])->str|int:
    return str(value) if mode=='text' else value
print(convert(42,'text'),convert(42,'number'))
```

`Final` и `ClassVar` описывают статические ограничения изменения и принадлежность атрибута классу. Для runtime неизменяемости используйте подходящую модель (frozen dataclass, immutable type), потому что `Final` само по себе присваивание не запрещает при выполнении.

## Инструменты анализа и интеграция в проект

Mypy и Pyright — анализаторы типов со своими правилами и настройками. Определяйте режим строгости постепенно для проекта, фиксируйте версию инструмента, проверяйте конфигурацию CI и реальные публичные границы. Типизированные callback, Protocol, generic repository и Result/Optional помогают объяснить возможные состояния до запуска. Используйте `reveal_type` только при анализе либо совместимый `typing.reveal_type`.

```text
# Пример команд локального статического анализа (если инструменты установлены):
poetry run mypy src
poetry run pyright src
```

`typing.cast(T, obj)` сообщает статическое предположение и возвращает obj без преобразования. Применяйте cast на границе с подтверждённым контрактом, а не вместо проверки внешних данных. `# type: ignore` лучше ограничить конкретным кодом ошибки и основанием. Избегайте внутренней несогласованности типов: проверка должна завершаться по правилам проекта, а tests отдельно подтверждать runtime поведение.
