## Generic-функции и сохранение связи типов

Смысл параметра типа T — выразить зависимость типов, например вход и выход имеют одинаковый тип, а список результатов содержит результаты соответствующей функции. Современный синтаксис Python 3.12+ позволяет объявлять `def first[T](...) -> T`, `class Box[T]`, `type Alias[T]`. Старый стиль `TypeVar`, `Generic` остаётся применимым. `T: Base` задаёт upper bound, `T: (str, bytes)` задаёт constraints; это разные ограничения вывода.

```python
from collections.abc import Sequence
def first[T](values:Sequence[T])->T:
    if not values: raise ValueError('empty')
    return values[0]
print(first([1,2]),first(['a','b']))
```

Не используйте T, если тип переменной ни с чем не связан. Например, def f[T](x:int)->T не может гарантировать любой произвольный T. Типовые аргументы служат статическому контракту, а параметризованный generic не всегда сохраняет пригодную для проверки информацию во время исполнения.

## Variance и изменяемые коллекции

Ковариантность означает, что при `Dog` <: `Animal` можно подставить Container[Dog] туда, где ожидается Container[Animal]. Для read-only Sequence это естественно: из неё читают значения Animal. Контравариантность меняет направление: потребитель Animal подходит, когда требуется потребитель Dog. Инвариантность требует совпадения параметра; изменяемый list[T] обычно инвариантен, иначе можно было бы положить Cat в список Dog.

```python
from collections.abc import Sequence
class Animal: pass
class Dog(Animal): pass
def count_animals(xs:Sequence[Animal])->int:
    return len(xs)
dogs:list[Dog]=[Dog()]
print(count_animals(dogs))
```

При современном объявлении generic-класса анализатор выводит variance из использования параметров (PEP 695). В старом TypeVar можно задать covariant/contravariant явно там, где это допустимо. Функции: типы аргументов контравариантны, тип результата ковариантен в отношении совместимости Callable.

## Protocol и структурный полиморфизм

Protocol описывает требуемые методы/атрибуты, реализация может быть подходящей без явного наследования. ABC выражает номинальный абстрактный контракт и может предоставлять общую реализацию. `@runtime_checkable` позволяет ограниченную проверку isinstance с Protocol — наличие атрибутов, не проверку полной сигнатуры и семантики.

```python
from typing import Protocol
class Repository[T](Protocol):
    def get(self,key:str)->T|None: ...
class MemoryRepo:
    def __init__(self):self.data={'x':7}
    def get(self,key:str)->int|None:return self.data.get(key)
def read(repo:Repository[int],key:str)->int:
    result=repo.get(key)
    if result is None: raise KeyError(key)
    return result
print(read(MemoryRepo(),'x'))
```

Контракт должен описывать достаточно операций для потребителя; не требуйте от интерфейса все возможности конкретного драйвера. Структурный подход удобен для fake/stub в тестах, но контроль инвариантов сохраняется за реализацией и тестами.

## Callable, ParamSpec и Concatenate

`Callable[[int,str],bool]` описывает простую сигнатуру, но Callable со списком параметров не отражает полностью keyword-only, default и overload. Для более сложных вызовов можно описать `Protocol` с `__call__`. `ParamSpec` связывает целую сигнатуру параметров, чтобы wrapper сохранял тип исходной функции. `Concatenate` выражает добавление некоторых позиционных параметров. `functools.wraps` сохраняет метаданные в runtime, а ParamSpec — статическую сигнатуру.

```python
from functools import wraps
from collections.abc import Callable
from typing import ParamSpec,TypeVar
P=ParamSpec('P'); R=TypeVar('R')
def audited(fn:Callable[P,R])->Callable[P,R]:
    @wraps(fn)
    def wrapper(*args:P.args,**kwargs:P.kwargs)->R:
        return fn(*args,**kwargs)
    return wrapper
@audited
def total(x:int,*,n:int=1)->int:return x*n
print(total(2,n=3))
```

В типизированном async wrapper возвращается awaitable или используется async def с результатом R; важно сохранять как статическую, так и runtime-природу вызываемого объекта. Для декоратора, меняющего форму сигнатуры, контракт фиксирует изменение явно.

## Self, TypeVarTuple и прикладной дизайн

`Self` представляет тип текущего экземпляра/подтипа и удобен в fluent API или альтернативном конструкторе. `TypeVarTuple` описывает переменное число параметров типов, например форму типизированного кортежа. Python 3.13 добавил значения по умолчанию для параметров типов (PEP 696), а современный `type` позволяет выражать параметризованные alias. Эти возможности полезны для обобщённых коллекций, пайплайнов и typed API, но ясность основных контрактов важнее сложных типовых вычислений.

```python
from typing import Self
class Query:
    def __init__(self):self.conditions=[]
    def where(self,condition:str)->Self:
        self.conditions.append(condition)
        return self
print(Query().where('status=paid').where('amount>0').conditions)
```

В производственном коде проверяйте реализацию против анализатора и граничных тестов. При аннотации generic repository, обработчика сообщений или фабрики модели сначала установите, какие данные возможны на входе и выходе, затем выбирайте минимальный интерфейс. Не полагайтесь на `Any` в местах, где важно сохранить связь типов.
