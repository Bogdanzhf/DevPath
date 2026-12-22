## Высшие функции, частичное применение и композиция

Функцию можно передавать как значение. `map` лениво применяет преобразование, `filter` оставляет элементы с истинным результатом предиката, `sorted` принимает key для получения ключа. `functools.partial` предварительно связывает часть аргументов; `partialmethod` применяется для методов с корректным связыванием descriptor. Для функций с несколькими iterable map останавливается по короткому, в 3.14 поддерживается strict=True для проверки равенства длин.

```python
from functools import partial
from operator import mul, attrgetter
double=partial(mul,2)
print(list(map(double,[1,2,3])))
print(list(filter(lambda x:x>1,[0,1,2,3])))
```

В pipeline полезны небольшие функции с прозрачным контрактом. Композицию `h(x)=f(g(x))` можно представить отдельным callable. Старайтесь не скрывать I/O, мутацию или зависимость от глобальной конфигурации внутри выражения map, если такой эффект должен быть видим и проверяем.

## Wrapper, стек декораторов и introspection

Декоратор выполняется при определении функции. В `@a @b def f...` итог `f=a(b(f))`. Вызов outer wrapper может выполнить логику до/после wrapped function. `functools.wraps` сохраняет метаданные, ставит `__wrapped__`; `inspect.signature` обычно следует этой цепочке, а `inspect.unwrap` её раскрывает. Ошибка в сигнатуре или непроброшенные аргументы ломают публичный API.

```python
import inspect
from functools import wraps
def audited(fn):
    @wraps(fn)
    def wrapper(*args,**kwargs):
        result=fn(*args,**kwargs)
        return result
    return wrapper
@audited
def charge(amount:int,*,currency='RUB')->str:
    return f'{amount} {currency}'
print(charge(5),inspect.signature(charge),inspect.unwrap(charge).__name__)
```

Для async-функций wrapper должен быть `async def` и ждать исходную корутину. Для generator wrapper может делегировать через yield from. Простая синхронная обёртка, возвращающая coroutine, меняет результат `inspect.iscoroutinefunction` и может нарушить поведение фреймворка. Типизацию декораторов с сохранением контракта рассмотрим через ParamSpec.

## Кеширование и его границы

`functools.cache()` — неограниченный memoization. `lru_cache(maxsize,typed)` ограничивает число записей по политике least recently used. Аргументы должны быть хешируемы; порядок keyword-аргументов может создавать разные записи. `cache_info()` показывает hits, misses, maxsize, currsize, `cache_clear()` очищает данные. Словарь кеша согласован при многопоточном использовании, однако одновременные промахи могут выполнить wrapped function несколько раз. Поэтому такой кеш не является exactly-once-механизмом.

```python
from functools import lru_cache
@lru_cache(maxsize=3)
def convert(currency,rate):
    print('compute',currency)
    return f'{currency}:{rate}'
print(convert('RUB',1),convert('RUB',1))
print(convert.cache_info())
```

Проверяйте ключ кеша, срок годности и инвалидирование. Если ключ не включает tenant или права пользователя, результаты могут смешиваться. Если возвращаете mutable результат, caller может испортить значение, которое получат другие callers. Для функций, открывающих ресурс, async-корутин и generator objects кеширование самих возвращаемых объектов обычно неверно. Для async single-flight нужен другой механизм, который хранит результат/контролируемую task и обрабатывает отмену.

## singledispatch, reduced и ключи сортировки

`singledispatch` выбирает реализацию по типу первого аргумента, включая зарегистрированные ABC и MRO. `singledispatchmethod` предназначен для методов. `reduce` сворачивает значения в один результат; пустой iterable без начального значения даёт TypeError. `operator.itemgetter` и `attrgetter` быстрее выражают распространённые ключи. Ключ сортировки вызывает преобразование для каждого элемента; Timsort стабилен и сохраняет исходный порядок при равных ключах.

```python
from functools import singledispatch, reduce
from operator import add,itemgetter
@singledispatch
def normalize(value): return str(value)
@normalize.register
def _(value:int): return f'#{value}'
print(normalize(7),normalize('abc'))
print(reduce(add,[1,2,3],0))
print(sorted([('B',2),('A',1)],key=itemgetter(1)))
```

Dispatch по первому типу подходит для расширяемого форматирования или сериализации, когда входные типы определяют поведение. Для правил домена с разными состояниями и многими признаками часто проще явное условие или таблица обработчиков.

## Управление ресурсами: contextlib

`contextmanager` строит менеджер из генераторной функции: код до yield — enter, после — exit; исключение из тела with передаётся в точку yield. `ExitStack` управляет динамическими ресурсами и выполняет выходы LIFO, `AsyncExitStack` поддерживает async-ресурсы. `suppress` гасит явно выбранные типы исключений; используйте узкий контракт. `nullcontext` полезен для единообразного кода, когда ресурс предоставлен вызывающим.

```python
from contextlib import ExitStack, contextmanager
@contextmanager
def resource(name):
    print('open',name)
    try: yield name
    finally: print('close',name)
with ExitStack() as stack:
    handles=[stack.enter_context(resource(n)) for n in ('A','B')]
    print(handles)
```

Если приобретение второго ресурса завершилось ошибкой после успешного первого, stack вызывает cleanup первого. Это делает ExitStack удобным для пакета файлов/сессий. При транзакциях выбирайте commit только после успешной работы и rollback при ошибке; cleanup не должен замаскировать исходную ошибку без осознанного решения.
