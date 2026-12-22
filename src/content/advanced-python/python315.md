## Версии и политика совместимости

DevPath использует Python 3.14 как базовую версию исполнения. Материал о 3.15 основан на официальном What's New 3.15 и связанных PEP. Новые синтаксические возможности нельзя безусловно включать в исходник, импортируемый 3.14, даже если он находится внутри недостижимой ветви `if sys.version_info...`: парсер читает весь модуль. Для dual-version пакета используйте отдельные модули, общий совместимый синтаксис или корректно ограничьте requires-python.

```python
import sys,sysconfig
print(sys.version_info[:3],sys.implementation.name)
print(bool(sysconfig.get_config_var('Py_GIL_DISABLED')))
```

Для проверки 3.15 нужна целевая среда с её интерпретатором и совместимыми зависимостями. Браузер остаётся на 3.14. Специфичные примеры 3.15 обозначены локальным исполнением, а задачи на совместимость работают на 3.14. Измеряйте результаты на конкретном patch release, особенно изменения GC, JIT, расширений и нестабильных интерфейсов.

## Явные ленивые импорты (PEP 810)

3.15 добавляет мягкое ключевое слово lazy для импортов на уровне модуля. Module loading откладывается до первого использования импортированного имени. Это позволяет снизить стартовое время приложения, когда часть функций редко используется. Ошибка загрузки возникает в точке первого обращения, а не обязательно на старте приложения. Lazy нельзя применять к import внутри function/class/try, к star-import и future-import.

```python315
lazy import json
lazy from pathlib import Path
print('start')
print(json.dumps({'ready':True}))
print(Path('.'))
```

Также описаны `-X lazy_imports`, `PYTHON_LAZY_IMPORTS`, `sys.set_lazy_imports`, `sys.set_lazy_imports_filter`, `__lazy_modules__` и `types.LazyImportType`. Не откладывайте импорты, которые регистрируют необходимый side effect или должны fail fast при старте. При миграции измеряйте startup, first-use latency и обработку ImportError. В 3.14 альтернативы — локальный импорт в нужной функции или явно управляемый loader; их семантика не полностью эквивалентна механизму 3.15.

## frozendict и sentinel (PEP 814/661)

Встроенный `frozendict` — immutable mapping, сохраняющий порядок вставки, но сравнение не зависит от порядка. Это не подкласс dict. Хеширование доступно при хешируемых ключах и значениях. Вложенная мутабельность отличается от неизменяемости внешнего mapping. Для интерфейсов чтения удобен `collections.abc.Mapping`; для 3.14 `types.MappingProxyType` обеспечивает read-only view поверх mapping, но изменения оригинала остаются видны.

```python315
f=frozendict({'a':1,'b':2})
g=frozendict({'b':2,'a':1})
print(f==g,hash(f)==hash(g))
MISSING=sentinel('MISSING')
print(MISSING is MISSING,repr(MISSING))
```

`sentinel` создаёт уникальные маркеры с понятным repr, сохраняет идентичность при копировании и может участвовать в type expressions; pickle работает в случаях импортируемости по модулю и имени. Это удобно для значений «аргумент не передан», отличимых от None. На 3.14 распространён `MISSING=object()` с `is`; он удовлетворяет базовому контракту уникальности, но не всем возможностям sentinel 3.15.

## Распаковка comprehensions, кодировки

PEP 798 расширяет list/set/dict comprehensions и generator expressions посредством `*`/`**` для flattening. В 3.14 аналогичный результат достигается вложенным for, chain.from_iterable или обновлением mapping. При повторном ключе в dict result значение позднего источника замещает предыдущее согласно обычной семантике dict.

```python315
lists=[[1,2],[3,4],[]]
print([*values for values in lists])
dicts=[{'a':1},{'b':2,'a':3}]
print({**d for d in dicts})
```

PEP 686 включает UTF-8 mode по умолчанию в Python 3.15. Это улучшает согласованность, но проекты со старой platform locale encoding могут изменить поведение. Указывайте явный encoding при работе с файлами внешнего формата, тестируйте CSV и legacy code pages. `PYTHONUTF8=0` и `-X utf8=0` используются для отключения режима там, где это действительно требуется.

## Типизация и профилирование в 3.15

В числе изменений 3.15: TypedDict с типизированными extra items (PEP 728), `typing.TypeForm` (PEP 747) для типов значений, представляющих type forms, и disjoint bases (PEP 800). Проверяйте поддержку конкретного анализатора наравне с interpreter. Эти функции не превращают статический typing в runtime-валидацию JSON.

Пакет `profiling` по PEP 799 организует детерминированное профилирование в `profiling.tracing` и statistical sampling в `profiling.sampling` (Tachyon). `cProfile` сохраняется для совместимости; `profile` объявлен deprecated с планом удаления в 3.17 по What's New. Sampling может исследовать работающий процесс с небольшим overhead, но его доступность и права зависят от ОС и режима запуска. Не прикрепляйтесь к чужим process без соответствующей авторизации. На 3.14 доступны cProfile/pstats/timeit/tracemalloc.

## Free-threaded ABI, JIT и миграция пакетов

3.15 включает стабильный ABI для free-threaded builds и обновления C API, которые облегчают выпуск совместимых бинарных расширений. Это не гарантирует, что любое существующее wheel уже совместимо. Экспериментальный JIT получил улучшения, frame pointers включены по умолчанию для системной наблюдаемости, а официальные Windows 64-bit binaries по What's New используют tail-calling interpreter. Проверяйте фактическую сборку и настройки, прежде чем сравнивать скорость.

Практический порядок миграции: закрепить текущую среду и baseline; изучить What's New/Porting; проверить requires-python и наличие wheels; создать отдельную среду 3.15; прогнать unit/integration/static checks и нагрузочные сценарии; проверить I/O encodings, async lifecycle, native extensions и telemetry; обновлять lock только после проверки. Отдельно оставляйте CI под 3.14, если поддерживается dual-version API.
