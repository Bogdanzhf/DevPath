## Состояния генератора и yield

Функция с yield является generator function, вызов создаёт generator object, тело ещё не исполняется. `next()` выполняет код до ближайшего yield, исключения либо return. Frame сохраняет локальные переменные и позицию. `inspect.getgeneratorstate()` показывает GEN_CREATED, GEN_RUNNING, GEN_SUSPENDED или GEN_CLOSED.

```python
import inspect
def stream():
    print('start')
    yield 1
    print('resume')
    yield 2
g=stream()
print(inspect.getgeneratorstate(g))
print(next(g),inspect.getgeneratorstate(g))
print(list(g),inspect.getgeneratorstate(g))
```

`return value` внутри генератора завершает итерацию с `StopIteration.value`; обычный for игнорирует это возвращаемое значение. Начиная с современных Python неожиданный `StopIteration`, выходящий из тела самого генератора, преобразуется в RuntimeError (PEP 479). Для нормального завершения используйте `return`. Для пустого источника применяйте `next(it, default)` или явную проверку.

## Выражения-генераторы и области видимости

Выражение `(transform(x) for x in values if predicate(x))` создаёт ленивый генератор. Выражение самого левого iterable вычисляется сразу, а последующие выражения — по мере вычисления. Захваченные внешние имена могут иметь новые значения к моменту потребления.

```python
factor=2
g=(factor*x for x in [1,2,3])
factor=5
print(list(g))
```

Параметр `sum(x*x for x in data)` не требует промежуточного списка. Если результат потребуется индексировать, многократно использовать или передать библиотеке, которая ожидает последовательность, материализация может быть подходящим решением. Измеряйте полное потребление, а не только время создания generator expression.

## send, throw, close

`yield` — выражение. `send(value)` возвращает управление в место приостановки и передаёт value в yield; у только что созданного генератора разрешено начинать с `next(g)` или `send(None)`. `throw()` внедряет исключение в место приостановки, `close()` посылает GeneratorExit. При close нужен выход без следующего yield, иначе будет RuntimeError. Для нового генератора закрытие может завершиться без выполнения его тела.

```python
def running_average():
    total=count=0
    value=yield None
    while True:
        total+=value; count+=1
        value=yield total/count
g=running_average()
print(next(g))
print(g.send(10),g.send(20),g.send(30))
g.close()
```

Паттерн send используется для простого stateful-протокола синхронного исполнения. Native coroutine (`async def` без yield) и async generator отличаются API и правилами планирования. Их не стоит смешивать с ручным drive синхронного генератора в обычной бизнес-логике.

## yield from и делегирование

`yield from subiterator` передаёт значения наружу и в случае генератора делегирует предусмотренные операции send/throw/close. `result = yield from child()` получает значение, возвращённое через return дочернего генератора. Обычная передача элементов через for не передаёт полноценный двусторонний протокол автоматически.

```python
def child():
    yield 'A'
    yield 'B'
    return 42

def parent():
    result=yield from child()
    yield ('return', result)
print(list(parent()))
```

Для обхода дерева generator с `yield from` делает код читаемым, но рекурсивный обход ограничен глубиной вызовов. При произвольной глубине можно заменить рекурсию явным стеком и контролировать посещённые вершины.

## Cleanup и владение ресурсами

Генератор может владеть файлом, курсором, блокировкой. Если consumer завершает обход досрочно, cleanup должен иметь понятного владельца. `try/finally` в генераторе реагирует на корректное закрытие. `contextlib.closing` помогает явно закрыть ресурс, реализующий close. Простое прерывание for не является общим контрактом немедленного закрытия чужого генератора, особенно если остаются ссылки.

```python
from contextlib import closing
def connection_rows():
    print('open')
    try:
        yield 'row1'
        yield 'row2'
    finally:
        print('close')
with closing(connection_rows()) as rows:
    print(next(rows))
```

При потоковом чтении БД важно определить срок жизни транзакции и курсора. Для async generator аналогичную задачу решают `aclose()` и `contextlib.aclosing`; cleanup асинхронного ресурса следует выполнять в правильном контексте event loop.

## Асинхронные генераторы

`async def` с yield создаёт async generator. Он используется для асинхронного получения данных (условный, совместимый с backpressure источник): `async for` ожидает `__anext__`. `anext(g)` возвращает awaitable, а `yield from` внутри async generator запрещён. У async generator предусмотрены asend, athrow и aclose. В async generator `return` с ненулевым выражением синтаксически не допускается.

```python
import asyncio
async def records():
    for value in [1,2,3]:
        await asyncio.sleep(0)
        yield value

print([value async for value in records()])
```

Пример использует top-level await/comprehension в среде DevPath. В обычном файле поместите потребление в async main и вызовите asyncio.run(main()). В production проверьте отмену consumer, гарантированное aclose и ограничение количества элементов в очереди.
