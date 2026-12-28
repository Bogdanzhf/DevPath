## Coroutine, Awaitable, Task и Future

Вызов `async def` без yield создаёт coroutine, выполнение начнётся при await или планировании. Awaitable — объект ожидаемого протокола, coroutine — частный случай. `asyncio.Future` представляет будущий результат event loop и может завершиться значением, исключением либо отменой. Task управляет выполнением coroutine, связывает её с loop и является Future-подобным объектом. Await task получает результат/исключение или отмену.

```python
import asyncio
async def compute(value):
    await asyncio.sleep(0)
    return value * 2
coroutine=compute(3)
print(type(coroutine).__name__)
print(await coroutine)
```

Этот код использует поддерживаемый DevPath top-level await. В обычном файле поместите await в async main и вызовите `asyncio.run(main())`. Coroutine после завершения повторно await-ить нельзя; завершённый Task можно ожидать повторно для того же результата. Незапланированная coroutine, оставленная без await/close, может дать RuntimeWarning.

## Event loop и cooperative scheduling

Loop обрабатывает callbacks, ready tasks, timers и I/O readiness. В одном event loop обычно один поток последовательно выполняет Python-код задачи до того, как она приостановится, завершится или передаст управление. `await` не гарантирует переключение, если awaited объект готов; `asyncio.sleep(0)` явно уступает управление. Блокирующий `time.sleep` в async def блокирует тот же loop, как и длительный CPU loop без yield.

```python
import asyncio
async def worker(name):
    for i in range(2):
        print(name,i)
        await asyncio.sleep(0)
await asyncio.gather(worker('A'),worker('B'))
```

Для high-level API используйте `get_running_loop()` внутри async кода; `asyncio.run()` создаёт и закрывает loop и не вызывается в потоке, где уже работает loop. Python 3.14 усиливает явность управления loop: behavior get_event_loop изменилось, а policy API deprecated. Обычные FastAPI endpoints вызываются сервером внутри существующего event loop.

## Создание задач и gather

`await a(); await b()` запускает операции последовательно, `create_task` планирует независимые корутины. `gather` возвращает результаты в порядке входных awaitables, задачи могут завершаться в произвольном порядке. При return_exceptions=False первое исключение передаётся ожидающему gather, а остальные awaitables не автоматически отменяются. `return_exceptions=True` включает исключения в список результатов и требует их осознанной обработки. При отмене самого gather ещё незавершённые задачи отменяются.

```python
import asyncio
async def fetch(i):
    await asyncio.sleep(0)
    return f'result:{i}'
tasks=[asyncio.create_task(fetch(i)) for i in range(3)]
print(await asyncio.gather(*tasks))
```

Нельзя просто запускать `create_task` много раз и терять сильные ссылки: event loop хранит слабые ссылки на tasks в некоторых сценариях. Для фоновых задач предусматривайте supervision, callbacks/сбор завершённых результатов, обработку исключений и shutdown.

## Structured concurrency и TaskGroup

`asyncio.TaskGroup` гарантирует, что созданные в группе задачи закончатся перед выходом из async with. При первом несовпадающем с CancelledError исключении оставшиеся задачи отменяются, затем group ожидает их cleanup и поднимает ExceptionGroup/BaseExceptionGroup (с особыми правилами для KeyboardInterrupt/SystemExit). Это помогает локализовать жизненный цикл конкурентной операции.

```python
import asyncio
async def job(i):
    await asyncio.sleep(0)
    return i*i
async with asyncio.TaskGroup() as group:
    tasks=[group.create_task(job(i)) for i in range(4)]
print([task.result() for task in tasks])
```

Группировка подходит для fail-fast независимых частей одного запроса. Для частичного результата по контракту иногда уместно ловить ожидаемые ошибки внутри каждой задачи и возвращать структуру результата, а не превращать их в аварийное завершение всей группы. Внешняя отмена должна по-прежнему распространяться.

## Синхронный код в асинхронном приложении

`asyncio.to_thread(fn,*args,**kwargs)` выполняет блокирующую функцию в thread pool и переносит текущий contextvars context. Обычно подходит I/O-bound; для чистых CPU-bound Python вычислений на GIL-enabled сборке предпочтительна изоляция в process/interpreter pool либо специализированная native библиотека. `loop.run_in_executor()` даёт явный выбор executor. Отмена ожидающей coroutine не обязана остановить выполняющийся синхронный вызов.

```python-local
import asyncio,time
def blocking():time.sleep(.02);return 'finished'
async def main():
    print(await asyncio.to_thread(blocking))
asyncio.run(main())
```

Пример to_thread запускается локально. В backend используйте async драйверы там, где они поддерживают полноценное неблокирующее I/O. При работе с синхронной библиотекой учитывайте max_workers, pool соединений, таймаут внешнего запроса и отсутствие гарантии остановки работающего thread при отмене.

## Практические сценарии HTTP и базы данных

В сервисе агрегации нескольких внешних результатов оцените независимость запросов, лимиты API, соединения, timeout и нужный порядок. Для одного клиента HTTPX/aiohttp обычно используется повторно применимый session/client с lifecycle, а не новый client на каждый request. Для БД транзакция и AsyncSession имеют собственное состояние; не делитесь одной session между независимыми concurrent tasks без разрешённого контракта драйвера/ORM. Ограничивайте конкурентность, чтобы избежать saturation connection pool. Реальные сетевые примеры будут в Backend, здесь мы проверяем механизмы на детерминированных fake-coroutines.


## ExceptionGroup и частичная обработка ошибок через except*

Две независимые операции могут завершиться ошибками до того, как отмена соседних задач вступит в силу. При выходе из TaskGroup обычные исключения объединяются в группу. Обычный except ValueError не разбирает вложенные исключения. Ветки except* получают подгруппы и могут сработать обе.

~~~python
errors = [ValueError("строка 4"), TimeoutError("источник B")]
try:
    raise ExceptionGroup("загрузка", errors)
except* ValueError as invalid:
    print("Карантин", invalid.exceptions)
except* TimeoutError as transient:
    print("Повторить", transient.exceptions)
~~~

Удали вторую ветку и предскажи, что уйдёт вызывающему коду. Необработанная часть распространяется дальше. При вложенных группах exceptions может содержать целые подгруппы. Для повторной обработки храни идентификатор операции у каждой ошибки. Отмена задачи должна освобождать ресурс в finally и обычно распространяться дальше.
