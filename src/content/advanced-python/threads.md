## Thread и жизненный цикл

Потоки одного процесса используют общую память. `threading.Thread(target=...,args=...)` создаёт объект, `start()` запускает выполнение run в новом потоке, `join(timeout)` ждёт завершения и возвращает None; `is_alive()` показывает, закончился ли поток. Повторный start запрещён. `daemon=True` означает, что такой поток не удерживает процесс от завершения; daemon может быть остановлен без гарантии cleanup, поэтому рабочие задачи обычно завершают явно.

```python-local
from threading import Thread
def work(name): print('worker', name)
threads=[Thread(target=work,args=(i,)) for i in range(3)]
for t in threads:t.start()
for t in threads:t.join()
print('finished')
```

Этот пример запускается в локальном CPython. В браузерном Pyodide реальные OS threads в таком режиме недоступны. `threading.current_thread()` помогает диагностировать исполнителя. Исключения из target обычно обрабатывает threading.excepthook, а join сам по себе их не переносит в вызывающий поток. Для получения результата и исключения удобнее Future.

## Lock, RLock и инварианты

`Lock` защищает критическую секцию. `acquire` может ждать или работать non-blocking, `release` освобождает lock. `with lock:` обеспечивает освобождение при исключении. `RLock` позволяет одному потоку повторное захватывание; освободить нужно столько раз, сколько захватили. Выбирайте минимальный объект синхронизации, защищающий весь инвариант.

```python-local
from threading import Lock,Thread
class Counter:
    def __init__(self):self.value=0;self.lock=Lock()
    def increment(self):
        with self.lock:
            self.value+=1
c=Counter()
def worker():
    for _ in range(1000):c.increment()
threads=[Thread(target=worker) for _ in range(4)]
for t in threads:t.start()
for t in threads:t.join()
print(c.value)
```

Lock должен защищать чтение и запись, если требуется согласованный снимок. В инварианте нескольких объектов используйте фиксированный порядок захвата или один агрегат, владеющий состоянием. Не держите lock во время долгого I/O, если это нарушает доступность остальных операций.

## Event, Condition, Semaphore и Barrier

`Event` хранит булевый флаг, set пробуждает ожидающих, clear сбрасывает, wait ждёт флага/timeout. Это удобно для кооперативного stop signal. `Condition` связывает lock и ожидание изменения предиката; `wait()` освобождает lock на время ожидания и возвращает его при пробуждении. `wait_for(predicate,timeout)` повторно проверяет условие, так как пробуждение само по себе не доказывает истинность предиката. `notify()` не освобождает lock автоматически.

`Semaphore(n)` ограничивает число одновременно удерживаемых разрешений; `BoundedSemaphore` обнаруживает лишний release. `Barrier(parties)` синхронизирует фиксированное количество участников на этапе; timeout или abort могут перевести её в broken state. Не используйте sleep как гарантию правильного порядка потоков: применяйте сигналы и барьеры.

```python-local
from threading import Event,Thread
stop=Event()
def worker():
    while not stop.wait(.01):
        pass
t=Thread(target=worker);t.start()
stop.set();t.join()
print('stopped',not t.is_alive())
```

## Queue и producer-consumer

`queue.Queue(maxsize=n)` предоставляет thread-safe bounded queue. `put` ждёт свободное место или поднимает Full в non-blocking/timeout вариантах; `get` ждёт элемента или поднимает Empty. `task_done()` отмечает завершение взятой задачи, `join()` ждёт нулевого unfinished count. Для каждого успешного get нужно ровно одно task_done, обычно в finally. `qsize`, `empty`, `full` являются снимками, на которые нельзя полагаться для гонкоустойчивого решения «следующий get не блокируется».

```python-local
from queue import Queue
from threading import Thread
q=Queue(maxsize=2);result=[]
def worker():
    while True:
        x=q.get()
        try:
            if x is None:return
            result.append(x*x)
        finally:q.task_done()
t=Thread(target=worker);t.start()
for x in [1,2,3,None]:q.put(x)
q.join();t.join();print(result)
```

Для нескольких consumers используйте отдельное сообщение завершения каждому, если chosen protocol именно sentinel, либо современный `Queue.shutdown` с проверенным поведением и обработкой ShutDown. Не забывайте об обработке исключений worker: потерянная задача или ожидающий producer могут повесить систему.

## ThreadPoolExecutor и Future

`submit(fn,*args,**kwargs)` планирует работу и выдаёт Future. `result(timeout)` ждёт результат или пробрасывает исключение задачи; timeout ожидания не останавливает выполняющийся поток. `cancel()` успешно отменяет только работу, ещё не начавшую исполнение. `as_completed` выдаёт завершённые future, `map` сохраняет порядок входов. В Python 3.14 `map(...,buffersize=...)` ограничивает число отправленных, но не выданных результатов. `with Executor` завершает пул с ожиданием.

```python-local
from concurrent.futures import ThreadPoolExecutor,as_completed
def fetch(x):return x*x
with ThreadPoolExecutor(max_workers=3) as pool:
    futures={pool.submit(fetch,x):x for x in range(5)}
    print({futures[f]:f.result() for f in as_completed(futures)})
```

Не ждите внутри worker другой Future того же исчерпанного пула: это распространённый deadlock. Подбирайте max_workers в соответствии с лимитом внешних connections и типом задач. Для shutdown определите, отменяются ли незапущенные задания, как cooperative stop работает у уже запущенных, как возвращаются ошибки. Режим native CPython необходим для лабораторных этой главы.
