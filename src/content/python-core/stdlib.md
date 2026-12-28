## Карта стандартной библиотеки

Стандартная библиотека распределена по функциональным областям. Выбирайте модуль из нужной области и сверяйте точную сигнатуру в документации используемой версии Python. Часть платформенных модулей недоступна на отдельных ОС или WebAssembly. DevPath каталогизирует публично доступные имена с указанием версии и источника, а основные модули разбираются по отдельности.

| Задача | Модули |
|---|---|
| Коллекции и очереди | collections, heapq, bisect, array, queue |
| Обработка последовательностей | itertools, functools, operator |
| Математика и вероятности | math, statistics, random, decimal, fractions |
| Время и даты | datetime, zoneinfo, time, calendar |
| Текст | re, string, textwrap, unicodedata, difflib |
| Данные и сериализация | json, csv, tomllib, configparser, pickle, struct |
| Файлы и пути | pathlib, io, os, shutil, tempfile, glob |
| Тесты, отладка и диагностика | unittest, unittest.mock, logging, warnings, traceback, timeit, cProfile |
| Сеть и взаимодействие | socket, ssl, urllib, http, asyncio, subprocess |
| Конкурентность | threading, multiprocessing, concurrent.futures, contextvars |
| Объектная модель | dataclasses, enum, abc, typing, inspect, copy, weakref, gc |
| Безопасность | secrets, hashlib, hmac, ssl |

## itertools — ленивые последовательности

`chain(*iterables)` объединяет несколько потоков; `islice(iterable, start, stop, step)` извлекает часть без материализации всех значений; `count(start, step)` бесконечный счётчик; `product`, `permutations`, `combinations` перечисляют комбинаторные варианты. `groupby` группирует последовательные одинаковые ключи и требует предварительной сортировки для общего группирования несмежных совпадений; его подитераторы разделяют исходный поток. `batched(iterable, n, strict=False)` строит кортежи по n элементов, последний может быть короче при strict=False.

```python
from itertools import chain, islice, groupby, batched, accumulate

print(list(chain(['a'], ['b', 'c'])))
print(list(islice(range(10_000_000), 3)))
data = sorted(['a', 'b', 'a', 'c'])
print([(key, list(group)) for key, group in groupby(data)])
print(list(batched(range(7), 3)), list(accumulate([1, 2, 3])))
```

При проектировании пайплайна помните об одноразовых итераторах, ленивости и потенциально бесконечных источниках. `tee` может потреблять заметную дополнительную память, когда копии движутся с разной скоростью.

## functools и operator

`partial(fn, *args, **kwargs)` связывает часть вызова; `reduce(fn, iterable, initial)` последовательно сворачивает элементы; `lru_cache` кеширует результаты по хешируемым аргументам, `cache` — неограниченный вариант; `singledispatch` выбирает реализацию по типу первого аргумента. `operator.itemgetter` и `attrgetter` удобны как key-функции сортировки.

```python
from functools import partial, lru_cache, reduce
from operator import mul, itemgetter

double = partial(mul, 2)
print(double(5), reduce(mul, [2,3,4], 1))
rows = [{'price': 9}, {'price': 2}]
print(sorted(rows, key=itemgetter('price')))

@lru_cache(maxsize=32)
def square(n): return n*n

print(square(5), square(5), square.cache_info())
```

Кеш увеличивает память и может хранить устаревшие результаты. Точки инвалидирования (`cache_clear`) и предел размера определяются данными. Для запросов к БД учитывайте срок жизни результата, ключи пользователя и транзакционные границы.

## math, statistics, random и secrets

`math` содержит математические функции, включая sqrt, exp, log, log1p, expm1, isclose, fsum, comb, perm, gcd. `statistics` — операции над небольшими выборками: mean, median, variance, pvariance, stdev, pstdev, quantiles, correlation, covariance. Выборочная variance использует n−1; pvariance использует n. Для больших массивов переходите к NumPy/SciPy с учётом dtype и параметров.

```python
import math
import statistics as stats
import random

values = [1, 2, 3, 5]
print(stats.mean(values), stats.variance(values), stats.pvariance(values))
print(math.comb(10, 2), math.log1p(1e-10))
rng = random.Random(42)
print(rng.sample(range(20), 4))
```

`random` подходит для моделирования и воспроизводимых экспериментов, `secrets` — для криптографически стойких случайных токенов. Не используйте постоянный seed для генерации секретов. При ML-экспериментах фиксировать random_state полезно для воспроизводимости, но одной фиксации недостаточно при параллельных и аппаратно-зависимых вычислениях.

## datetime, zoneinfo и time

`date` представляет календарную дату, `datetime` — дату/время, `timedelta` — длительность. Naive datetime не имеет определённого часового пояса, aware datetime имеет tzinfo с ненулевой информацией о смещении. Для API удобно хранить timezone-aware UTC и преобразовывать только отображение. `datetime.fromisoformat` разбирает поддерживаемые ISO-представления, `isoformat` формирует строку.

```python
from datetime import datetime, timedelta, timezone

created = datetime(2026, 1, 1, 12, 0, tzinfo=timezone.utc)
expires = created + timedelta(minutes=30)
print(created.isoformat(), expires.isoformat())
```

`zoneinfo.ZoneInfo` использует базу часовых поясов IANA, доступность данных зависит от платформы; на Windows может требоваться tzdata. `time.monotonic` и `perf_counter` подходят для длительностей, поскольку их значение не привязано к wall clock. Для дат с переходом DST учитывайте неоднозначность и fold; прибавление календарного времени и длительности в UTC может давать разные результаты.

## re и обработка текста

Регулярные выражения задают шаблон. `re.search` ищет первое совпадение, `match` проверяет начало, `fullmatch` требует полный охват, `findall` возвращает список, `finditer` — итератор Match, `sub` — замену. `re.compile` создаёт Pattern с повторно используемыми параметрами. raw-строки уменьшают конфликт экранирования Python и regex.

```python
import re

text = 'order=ABC-123, status=paid'
pattern = re.compile(r'order=(?P<order_id>[A-Z]+-\d+)')
if match := pattern.search(text):
    print(match.group('order_id'))
print(re.fullmatch(r'\d{6}', '123456') is not None)
```

Некоторые регулярные выражения имеют очень плохую сложность на определённом вводе из-за backtracking. Избегайте вложенных неоднозначных повторов при работе с непроверенными строками. `fullmatch` применяют для валидации формата, но сложную вложенную структуру (HTML, JSON) разбирают подходящим парсером.

## logging, traceback, warnings и тестирование

`logging.getLogger(__name__)` создаёт логгер с иерархическим именем модуля. Уровни DEBUG, INFO, WARNING, ERROR, CRITICAL фильтруют поток через конфигурацию логгера и handlers. `logger.exception()` в обработчике добавляет traceback. `logging` не должен раскрывать секреты, пароли и токены; параметры запроса логируют по политике и минимально необходимому набору.

```python
import logging
logging.basicConfig(level=logging.INFO, format='%(levelname)s %(message)s', force=True)
logger = logging.getLogger('orders')
logger.info('accepted order_id=%s', 42)
try:
    int('bad')
except ValueError:
    logger.exception('failed to parse order')
```

`warnings.warn` сообщает о предупреждениях и их можно фильтровать. `unittest` даёт TestCase, assertions, setup/teardown; `unittest.mock` помогает подменять зависимость на месте её использования. `timeit` измеряет короткие фрагменты с повторениями, `cProfile` показывает распределение времени по вызовам, `tracemalloc` отслеживает выделения памяти Python. Профилирование проводят на репрезентативной нагрузке.

## Безопасность и технические ограничения

`hashlib` создаёт цифровые дайджесты, `hmac` строит MAC с секретным ключом, `secrets` генерирует случайные токены. Обычный SHA-256 без соли и подходящего KDF не является способом хранения пароля. Для выбора KDF и управления секретами используете специализированные инструменты и актуальные рекомендации.

В браузерной среде ограничения WebAssembly влияют на сеть, процессы и платформенные функции. Эксперименты с чистым Python обычно выполняются в песочнице, а серверы, subprocess, threading и внешние файловые операции требуют предназначенного окружения. Проверяйте список модулей, доступных в выбранной версии и сборке.


## Модульные тесты, unittest.mock и границы подмены

Функция подтверждения должна отправлять ровно одно сообщение для оплаченного заказа и ни одного для отменённого. Возвращаемое значение здесь мало что говорит о результате. Передай функцию доставки как зависимость и проверь её вызовы. Подмена через create_autospec также обнаруживает несовместимые аргументы.

~~~python
from unittest.mock import create_autospec

def deliver(order_id, *, channel):
    raise RuntimeError("В тесте реальная доставка запрещена")

def confirm(order, send):
    if order["paid"]:
        send(order["id"], channel="email")

send = create_autospec(deliver)
confirm({"id": 8, "paid": False}, send)
send.assert_not_called()
confirm({"id": 9, "paid": True}, send)
send.assert_called_once_with(9, channel="email")
print(send.call_args_list)
~~~

Если модуль orders уже выполнил from mail import deliver, подменяй orders.deliver в месте поиска имени. Изменение mail.deliver не заменит локальную ссылку. Настрой side_effect для имитации тайм-аута и проверь, что заказ остаётся пригодным для повтора. Отдельный интеграционный тест должен проверить настоящий формат сообщения. [Документация unittest.mock](https://docs.python.org/3.14/library/unittest.mock.html)
