# Глава 2 — Advanced Python

Основная среда — CPython 3.14. Учебная глава раскрывает механизм выполнения, типизацию, управление ресурсами, конкурентность, настоящие OS threads и процессы и асинхронную обработку. Python 3.15 рассматривается отдельно с явными отличиями версий. Теория, вопросы, практические задачи и лабораторные связаны с основной картой и зависимостями.

| № | Тема | Содержание |
|---|---|---|
| 1 | Итераторы и ленивость | Iterable/Iterator, протокол, повторный обход, itertools, backpressure, скользящие окна |
| 2 | Генераторы | состояния, yield, send/throw/close, yield from, return value, cleanup, async generator |
| 3 | Функциональные приёмы | higher-order functions, partial, wraps, inspect, singledispatch, cache, ExitStack |
| 4 | Типизация | Object/Any, Union, Literal, Never, narrowing, TypeIs/TypeGuard, TypedDict, overload, аннотации 3.14, mypy/pyright |
| 5 | Generics и Protocol | TypeVar, новый generic syntax, covariance/contravariance/invariance, Protocol, Callable, ParamSpec, Self |
| 6 | Модель CPython | AST, code objects, bytecode, frames, traceback, specialization, GIL, free-threaded-сборки |
| 7 | Память | достижимость, подсчёт ссылок, GC, циклы, weakref, allocator, tracemalloc, RSS |
| 8 | Профилирование | wall/CPU time, median/p95, timeit, cProfile, pstats, sampling, измерение алгоритмических улучшений |
| 9 | Конкурентность | I/O и CPU-bound, race condition, deadlock, атомарность, очереди, backpressure |
| 10 | Потоки | Thread lifecycle, Lock/RLock, Condition, Event, Barrier, Semaphore, Queue, ThreadPoolExecutor |
| 11 | Процессы | spawn/fork/forkserver, Process, IPC, Queue/Pipe/SharedMemory, ProcessPoolExecutor, InterpreterPoolExecutor |
| 12 | asyncio | Coroutine, Awaitable, Task, Future, event loop, gather, TaskGroup, to_thread, сетевые сценарии |
| 13 | Устойчивость async | отмена, timeout/deadline, Semaphore/Lock/Queue, bounded fan-out, retry, ContextVar, shutdown |
| 14 | Python 3.15 | lazy imports, frozendict, sentinel, comprehensions, UTF-8, typing, profiling, ABI, миграция |

## Практические среды

Браузерные задания с чистым Python и coroutine используют Pyodide 3.14. Код асинхронных примеров может содержать top-level await, поддерживаемый учебной средой. Для обычного файла его следует перенести в async main и использовать asyncio.run.

Примеры с пометкой «Локальный Python» скачиваются как `.py`. Для упражнений по потокам/процессам редактор выдаёт Python-файл с решением и тестами. Запусти его обычной командой `python <task>.py` без `-O` в CPython 3.14+. Защита `__main__` оставляет определения импортируемыми для spawn. После прохождения проверок создаётся `<task>-result.json`; интерфейс проверяет соответствие отчёта идентификатору, текущему коду и тестам. Это персональная локальная самопроверка. Для изменения кода в DevPath требуется новый отчёт.

Лабораторные работы включают потоковый агрегатор, ограниченный пул потоков, процессный пакетный расчёт и async-агрегатор внешних запросов с лимитом конкурентности, дедупликацией и retry.

## Источники и проверка

Вся теория снабжена ссылками на документацию соответствующих модулей и PEP. Снимок API дополнен публично доступными именами `typing`, `annotationlib`, `dis`, `gc`, `weakref`, `tracemalloc`, `timeit`, `cProfile`, `pstats`, `threading`, `queue`, `multiprocessing`, `concurrent.futures`, `concurrent.interpreters`, `asyncio`, `contextvars` и связанных модулей. Автоматически собранные карточки содержат русские переводы доступных docstrings и исходные сигнатуры, а ключевые функции дополнены авторскими русскоязычными разборами.

Примеры, отмеченные Python 3.15, требуют отдельного установленного интерпретатора. Базовые упражнения 3.15 посвящены совместимым способам решения на 3.14 и миграционным контрактам. Перед обновлением среды нужно проверить версии зависимостей и поддержку native extensions.

После Advanced Python следующим направлением являются алгоритмы и структуры данных, включая лайвкодинг, оценку сложности и доказательства корректности.
