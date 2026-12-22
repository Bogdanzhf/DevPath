## Функция как объект и контракт

`def` создаёт объект функции и связывает его с именем при выполнении инструкции. Тело выполняется при вызове. Функции можно передавать как аргументы, возвращать, хранить в коллекциях. `return` завершает функцию; при отсутствии явного результата возвращается None. `lambda` создаёт функцию с одним выражением. Вызов функции включает связывание переданных аргументов с параметрами.

```python
def double(x):
    return x * 2

def transform(values, convert):
    return [convert(value) for value in values]

print(transform([1, 2, 3], double))
print(transform([1, 2, 3], lambda x: x + 1))
```

Контракт функции фиксирует допустимые входы, выход, побочные эффекты и ожидаемые исключения. Для тестируемости полезно отделять чистые вычисления от ввода-вывода. Чистая функция при одинаковом входе не зависит от изменяемого глобального состояния и возвращает одинаковый результат, не меняя внешние данные.

## Параметры, аргументы и распаковка

В Python есть пять видов параметров. `POSITIONAL_ONLY`, `POSITIONAL_OR_KEYWORD`, `VAR_POSITIONAL`, `KEYWORD_ONLY`, `VAR_KEYWORD`. В объявлении `/` отделяет positional-only параметры, `*` или `*args` — keyword-only. `*args` собирает лишние позиционные в кортеж, `**kwargs` — именованные в словарь. В вызове `*iterable` и `**mapping` распаковывают аргументы. Повторная передача одного параметра вызывает TypeError.

```python
import inspect

def request(method, url, /, *args, timeout=5, **headers):
    return method, url, args, timeout, headers

print(inspect.signature(request))
print(request('GET', '/items', 1, timeout=2, accept='json'))
```

Positional-only позволяет менять имя параметра без нарушения публичных вызовов. Keyword-only удобен для конфигурационных флагов и исключает неоднозначность. `inspect.signature(...).bind()` выполняет связывание аргументов, но не вызывает саму функцию.

```python
def f(a, /, b=1, *, c=2):
    return a + b + c

bound = inspect.signature(f).bind(10, c=3)
bound.apply_defaults()
print(bound.arguments)
```

## Значения по умолчанию и побочные эффекты

Выражение по умолчанию вычисляется один раз при определении функции. Вызовы могут повторно использовать mutable default. Этот же механизм иногда намеренно применяется как кэш, но разделяемое состояние должно быть явной частью контракта. Без такой цели используйте None или отдельный sentinel.

```python
def collect(value, items=None):
    if items is None:
        items = []
    return [*items, value]

print(collect('A'), collect('B'))
original = [1]
print(collect(2, original), original)
```

В ситуации, когда None является допустимым значением, отсутствие аргумента можно отличить уникальным `MISSING = object()` и сравнением `is`. Не путайте изменение аргумента in-place с переназначением локального имени.

## LEGB, global и nonlocal

Разрешение обычного имени внутри функции следует цепочке Local → Enclosing → Global → Builtins. Присваивание имени в теле обычно делает его локальным для всей функции, даже если ветка с присваиванием не выполнилась. Чтение такого локального имени до присваивания вызывает UnboundLocalError. `global` связывает присваивание с пространством имён модуля; `nonlocal` — с ближайшей подходящей внешней функцией.

```python
def counter(start=0):
    value = start
    def increment(step=1):
        nonlocal value
        value += step
        return value
    return increment

first, second = counter(), counter(10)
print(first(), first(2), second())
```

При замыкании значение свободной переменной может разрешаться в момент вызова. Поэтому функции, созданные в цикле, могут использовать последнее значение переменной. Для фиксации значения используют отдельную фабрику или параметр по умолчанию.

```python
callbacks = [lambda x, factor=factor: x*factor for factor in range(3)]
print([callback(10) for callback in callbacks])
```

## Декораторы и метаданные

`@decorate` эквивалентно `func = decorate(func)` после определения. При нескольких декораторах оборачивание идёт снизу вверх. Декоратор с параметрами возвращает собственно декоратор. `functools.wraps` переносит метаданные и задаёт `__wrapped__`, помогая отладке и introspection. Для асинхронных функций следует сохранить async-вызов и корректно ожидать корутину.

```python
from functools import wraps

def require_positive(fn):
    @wraps(fn)
    def wrapper(amount, *args, **kwargs):
        if amount <= 0:
            raise ValueError('amount must be positive')
        return fn(amount, *args, **kwargs)
    return wrapper

@require_positive
def payment(amount):
    '''Создать демонстрационный платёж.'''
    return {'amount': amount, 'status': 'accepted'}

print(payment(100), payment.__name__)
```

Декораторы применяют для кеширования, проверок разрешений, мониторинга и регистрации обработчиков. Не перехватывайте все исключения без необходимости. Если декоратор изменяет контракт, документируйте это явно.

## Рекурсия и стек вызовов

Рекурсивный вызов требует базового случая и перехода к меньшей задаче. Каждый вызов имеет собственный frame и локальные значения. CPython ограничивает глубину рекурсии, чтобы защитить стек; превышение вызывает RecursionError. Хвостовая рекурсия обычно не оптимизируется CPython. Большие линейные обходы лучше писать итеративно.

```python
def factorial(n):
    if n < 0:
        raise ValueError('n < 0')
    result = 1
    for k in range(2, n + 1):
        result *= k
    return result

print(factorial(5))
```

Для рекурсивных задач с повторяющимися одинаковыми подзадачами memoization убирает перерасчёт. `functools.cache()` подходит для функций с хешируемыми аргументами и отсутствием нежелательных побочных эффектов. Учитывайте рост кеша и время жизни процесса.

## Аннотации типов и API

Аннотации `def total(prices: list[int]) -> int` — контракт для читателя и статического анализатора. Они не гарантируют автоматической runtime-валидации входа. В Python 3.14 аннотации по умолчанию вычисляются отложенно, поэтому для introspection используйте современные `annotationlib` или `typing.get_type_hints()` согласно нужному представлению. При вычислении аннотация может исполнить произвольный код, если он задан выражением. В библиотеках API типа FastAPI и Pydantic аннотации участвуют в проверке отдельно реализованными механизмами.

```python
def calculate_total(prices: list[int]) -> int:
    """Посчитать сумму целых цен."""
    return sum(prices)

print(calculate_total([10, 20]))
print(calculate_total.__doc__)
```

На собеседовании полезно объяснить различие `iterator` и `iterable`, `return` и `yield`, positional-only и keyword-only, closure и default arguments. В production проекте главное — понятный контракт, контроль состояния, обработка ошибок и тестирование крайних случаев.
