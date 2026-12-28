## Язык, реализация и байткод

Python определяет семантику языка, CPython — конкретный интерпретатор. Выполнение начинается с токенизации, AST, компиляции code object и исполнения байткода. `compile()` принимает исходный текст/AST, mode exec/eval/single; `eval` вычисляет выражение, `exec` исполняет набор инструкций. Не выполняйте недоверенный исходный код внутри сервера — это произвольное исполнение.

```python
import ast,dis
def compute(a,b):return a+b*2
print(ast.dump(ast.parse('a+b*2',mode='eval'),indent=2))
dis.dis(compute)
print(compute.__code__.co_varnames,compute.__code__.co_consts)
```

Code object хранит инструкции, константы, имена и сведения о локальных переменных. Функция связывает code object с globals, closure, default arguments и другими данными. Каждый вызов имеет frame. Конкретный байткод, кэширование и последовательность инструкций зависят от версии CPython.

## Frame, traceback и стек

Frame описывает выполнение кода: текущий code object, локальные и глобальные пространства, состояние интерпретатора. Стек вызовов связывает frames. Traceback хранит сведения о кадрах при исключении. `inspect.currentframe` и `sys._getframe` — диагностические инструменты; удержание frame/traceback может продлить жизнь объектов, потому что локальные переменные остаются достижимыми. В Python 3.14 детали `frame.f_locals` отличаются для оптимизированных областей (write-through proxy после PEP 667 в 3.13).

```python
import inspect
def demo(x):
    frame=inspect.currentframe()
    try:
        print(frame.f_code.co_name,frame.f_locals.get('x'))
    finally:
        del frame
demo(42)
```

`sys.getrecursionlimit` задаёт предел глубины рекурсии интерпретатора; изменение небезопасно при экстремальном значении. Глубокий линейный обход лучше делать циклом, явным стеком или очередью.

## Специализация, функции и dispatch

Начиная с CPython 3.11 адаптивный интерпретатор может специализировать часто выполняемые инструкции под наблюдавшиеся типы/ситуации. При несоответствии assumptions специализация может быть снята. `dis.dis(..., adaptive=True, show_caches=True)` позволяет посмотреть текущие детали; точное число и названия инструкций не являются контрактом.

```python
import dis
def add(a,b):return a+b
for _ in range(500): add(1,2)
dis.dis(add,adaptive=True,show_caches=True)
```

Оптимизация реализации не освобождает от оценки сложности. Python-цикл над миллионами записей может быть медленным из-за overhead; встроенные функции, native kernels NumPy или алгоритмическое улучшение часто дают больше эффекта. Изменения в JIT и tail-calling interpreter следует оценивать в выбранной сборке и на фактической нагрузке.

## GIL, native code и free-threaded Python

В обычной GIL-enabled сборке Global Interpreter Lock ограничивает одновременное исполнение Python-байткода в одном интерпретаторе. Потоки всё равно полезны для I/O, где ожидание и часть native операций освобождают GIL. NumPy и другие C/C++ библиотеки могут выполнять параллельную работу вне GIL, если конкретная операция/расширение это поддерживает. GIL не делает логику из нескольких операций атомарной: read-modify-write требует синхронизации, особенно в free-threaded build.

```python
import sys,sysconfig
print(sys.implementation.name,sys.version.split()[0])
print('free-threaded build:',bool(sysconfig.get_config_var('Py_GIL_DISABLED')))
if hasattr(sys,'_is_gil_enabled'):
    print('GIL enabled:',sys._is_gil_enabled())
```

Free-threaded CPython появился в 3.13 и имеет официальную поддержку в 3.14. Сборка без GIL поддерживает настоящее параллельное исполнение Python-потоков на ядрах, но runtime может включить GIL из-за несовместимого C-расширения или конфигурации. Встроенные контейнеры используют внутреннюю синхронизацию, однако не подменяют блокировки составных операций. Для free-threading проверяйте все бинарные зависимости, гонки, стоимость синхронизации и изменения потребления памяти.

## Реализации и окружения выполнения

Сравнивайте `sys.implementation`, `sys.version`, платформу и окружение. PyPy использует другую runtime-модель и может отличаться в сборке мусора/JIT. Pyodide — CPython для WebAssembly с ограничениями на OS-процессы, native threads, сокеты, расширения и файловую систему. Поэтому упражнения по потокам/процессам будут выполняться в локальном CPython; браузер подходит для чистого Python, моделирования и доступных async-примитивов.

`sys.getsizeof()` оценивает прямой размер объекта, а не весь достижимый граф и не RSS процесса. GC, память и профилирование изучаются отдельно. Сопоставляйте наблюдаемые свойства вашей версии с публичным контрактом языка, фиксируйте сборку при сравнении результатов бенчмарка.


## Интроспекция вызова через inspect.signature

Диспетчер заданий получает имя обработчика, позиционные параметры и словарь опций. Нужно заранее отделить ошибку формы запроса от TypeError внутри обработчика. Signature.bind применяет правила вызова Python без выполнения тела. Метод bind_partial допускает недостающие обязательные параметры и подходит для поэтапного связывания.

~~~python
from inspect import signature

def export(table, /, limit=100, *, format):
    return table, limit, format

sig = signature(export)
bound = sig.bind("orders", format="csv")
bound.apply_defaults()
print(bound.arguments)
print(export(*bound.args, **bound.kwargs))
~~~

Попробуй передать table по имени или удалить format. Аннотация limit: int сама по себе не проверила бы тип. Для бизнес-ограничений нужен отдельный валидатор. У части функций расширений сигнатура недоступна, а у обёрток результат зависит от сохранения метаданных. [Справочник inspect](https://docs.python.org/3.14/library/inspect.html)
