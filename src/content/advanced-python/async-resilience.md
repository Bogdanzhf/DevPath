## Отмена как часть протокола

`Task.cancel()` запрашивает отмену: в очередной подходящей точке выполнения coroutine получает `CancelledError`. Это кооперативный механизм, а не мгновенная остановка кода. Task может выполнить finally и очистить ресурсы. `CancelledError` наследуется от BaseException; обычный except Exception её не поглощает. Если обрабатываете отмену для cleanup, обычно нужно повторно выбросить её. Подавление отмены нарушает ожидания TaskGroup и timeout; в редких случаях когда suppression намерен, нужно понимать состояние `uncancel()`.

```python
import asyncio
closed=[]
async def worker():
    try: await asyncio.sleep(10)
    finally: closed.append('closed')
t=asyncio.create_task(worker())
await asyncio.sleep(0)
t.cancel()
try: await t
except asyncio.CancelledError: print('cancelled')
print(closed)
```

Отмена до начала выполнения может не запустить тело и cleanup внутренней coroutine. Ресурс, созданный до планирования, должен иметь владельца вне этой задачи. Нельзя считать cancel() гарантийным shutdown внешнего I/O или sync thread; их собственные timeout и lifecycle необходимы.

## Deadline, timeout, wait_for и shield

`asyncio.timeout(delay)` — async context manager, отменяет текущую task по истечении времени и при своём выходе преобразует связанную отмену в TimeoutError. Ловите TimeoutError снаружи контекста. `timeout_at` принимает срок по часам loop. `wait_for(aw,timeout)` ожидает один awaitable и при timeout отменяет его; фактическое общее время может превысить deadline из-за ожидания cleanup. `wait` с timeout возвращает done и pending, не отменяя pending автоматически. `shield` защищает внутреннюю task от отмены через конкретного ожидающего, но отменённый caller всё равно получает CancelledError; нужен владелец, который дождётся внутренней задачи.

```python
import asyncio
try:
    async with asyncio.timeout(.01):
        await asyncio.sleep(.2)
except TimeoutError:
    print('deadline')
```

Различайте общий deadline запроса и per-attempt timeout. Если retries совокупно могут превысить бюджет, вычисляйте оставшееся время по монотонным часам. Сетевой клиент может дополнительно ограничивать connect/read/write/pool timeout; один общий timeout не заменяет понимание всех этапов.

## Semaphore, Lock и fairness

`asyncio.Semaphore(n)` ограничивает число concurrent holders, `async with semaphore` гарантирует release после приобретения. `asyncio.Lock` защищает составную операцию от пересечения задач в одном loop. Эти примитивы не thread-safe и не предназначены для обмена между OS threads. Будьте осторожны: lock, который удерживают во время долгого await, может блокировать полезный прогресс остальных задач.

```python
import asyncio
limit=asyncio.Semaphore(2)
active=peak=0
async def fetch(i):
    global active,peak
    async with limit:
        active+=1;peak=max(peak,active)
        try:
            await asyncio.sleep(0)
            return i
        finally:active-=1
print(await asyncio.gather(*(fetch(i) for i in range(10))),peak)
```

Semaphore ограничивает число одновременных операций в процессе, но не гарантирует rate per second. Для частотного лимита применяют token/leaky bucket с часовым источником и нужным распределённым контрактом. Даже с semaphore не стоит создавать миллионы tasks, если вход можно обрабатывать bounded queue или порциями.

## Async Queue и backpressure

`asyncio.Queue(maxsize=n)` предоставляет очередь одного event loop. await put ждёт место, await get — элемент, task_done уменьшает unfinished counter, await join ждёт его нулевого значения. Для timeout используйте внешние asyncio.timeout/wait_for. В Python 3.13+ предусмотрен shutdown с QueueShutDown; режим immediate меняет гарантии join. При sentinel protocol выдайте по sentinel на каждого consumer; при ошибке worker предусмотрите supervision, чтобы producer не остался ожидать напрасно.

```python
import asyncio
q=asyncio.Queue(maxsize=2);values=[]
async def worker():
    while True:
        item=await q.get()
        try:
            if item is None:return
            values.append(item*2)
        finally:q.task_done()
async with asyncio.TaskGroup() as group:
    group.create_task(worker())
    for item in [1,2,3,None]:await q.put(item)
    await q.join()
print(values)
```

У ограниченной очереди максимум ожидающих данных — maxsize, а одновременно обрабатываемых определяется количеством consumers. Для крупного потока можно получать результаты постепенно, не сохраняя их все. Producer должен читать источник не быстрее, чем очередь способна принять элементы.

## Retry, backoff и идемпотентность

Повторять стоит временные ошибки в соответствии с контрактом сервиса (например timeout или определённые 5xx/429), ограничивая попытки и общий deadline. Экспоненциальная задержка и jitter уменьшают синхронные волны запросов; Retry-After учитывается согласно протоколу. Не повторяйте ошибки валидации, отмену или операцию, не допускающую повторение. При неопределённом исходе внешнего вызова повтор payment/create без idempotency key может задвоить эффект.

```python
import asyncio
async def retry(operation,attempts=3):
    for i in range(attempts):
        try:return await operation()
        except TimeoutError:
            if i+1==attempts:raise
            await asyncio.sleep(.001*(2**i))
calls=0
async def flaky():
    global calls
    calls+=1
    if calls<2:raise TimeoutError()
    return 'ok'
print(await retry(flaky),calls)
```

Это демонстрация ограниченных повторов, а не полный HTTP-клиент; для production добавляют абсолютный deadline, jitter, метрики, обработку отмены и классификацию ошибок. При работе с транзакциями повторяйте надлежащую единицу работы, а после необратимого эффекта не повторяйте без подтверждения идемпотентности.

## ContextVar и область запроса

`ContextVar` хранит контекстно-локальное значение. Asyncio Task копирует текущий Context при создании, поэтому идентификатор запроса удобно передавать в logging без глобального shared variable. `set` возвращает token, `reset(token)` восстанавливает значение предыдущего контекста; в Python 3.14 token поддерживает context manager. Новые задачи наследуют снимок привязок, при этом mutable значение может остаться общей ссылкой.

```python
import asyncio
from contextvars import ContextVar
request_id=ContextVar('request_id',default='-')
async def handle(value):
    token=request_id.set(value)
    try:
        await asyncio.sleep(0)
        return request_id.get()
    finally: request_id.reset(token)
print(await asyncio.gather(handle('A'),handle('B')),request_id.get())
```

Для события в другом процессе contextvars автоматически не передаются. Передайте correlation ID явно в сообщении. Для thread-bound context отдельно проверьте API копирования контекста; `asyncio.to_thread` распространяет контекст, произвольный executor не обязан делать это автоматически.

## Сигналы, завершение и наблюдаемость

При shutdown запрещайте приём новых задач, завершайте/отменяйте существующие по дедлайну, закрывайте sessions и очереди. Не создавайте «fire-and-forget» задачи без владельца. Сохраняйте stack trace unexpected errors и учитывайте ExceptionGroup. В метрики входят active tasks, очередь, p95/p99 duration, timeout rate, retries, pool utilization и rejected work. При тестировании используйте Event/Semaphore и fake operation вместо зависимости от точных задержек планировщика.
