## Изоляция процессов и способы запуска

Процесс обычно имеет своё адресное пространство и независимый интерпретатор. `multiprocessing.Process` запускает target, `start` активирует, `join` ждёт, `exitcode` описывает исход. `spawn` запускает новый интерпретатор и импортирует main module; `fork` копирует состояние процесса по правилам POSIX; `forkserver` использует отдельный server для создания процессов. На Windows используется spawn, с Python 3.14 на POSIX default изменился в пользу forkserver там, где он поддерживается; не предполагайте fork платформенно.

```python-local
import multiprocessing as mp
def worker(value): print(value*value)
if __name__=='__main__':
    ctx=mp.get_context('spawn')
    p=ctx.Process(target=worker,args=(7,))
    p.start();p.join()
    print('exitcode',p.exitcode)
```

Исполняйте этот код как файл в локальном CPython. Для spawn target должен находиться на импортируемом уровне модуля; lambda, локальная функция и интерактивный REPL обычно не удовлетворяют pickle-требованиям. Входная точка с `if __name__ == '__main__':` предотвращает рекурсивный запуск при импорте дочернего процесса.

## IPC и коммуникация

`multiprocessing.Queue` пересылает сериализуемые объекты между процессами, `Pipe` предоставляет endpoints с send/recv, `Manager` предоставляет proxy к объектам server process. Переданные значения обычно копируются после сериализации, изменение оригинала не меняет автоматически чужую копию. У Queue есть feeder thread, поэтому после put данные могут не сразу стать доступны другому процессу; учитывайте порядок drain/join и не убивайте процесс в середине работы с IPC.

```python-local
import multiprocessing as mp
def producer(q):q.put({'count':3})
if __name__=='__main__':
    ctx=mp.get_context('spawn');q=ctx.Queue()
    p=ctx.Process(target=producer,args=(q,));p.start()
    print(q.get(timeout=5))
    p.join();q.close();q.join_thread()
```

Проверяйте timeout, обработку EOF, сериализуемость и объём сообщения. Долгие native задачи и большие ML-модели разумно передавать через согласованный shared state, файлы или специализированное хранилище, вместо отправки модели с каждым job.

## Shared memory и синхронизация

`Value`, `Array`, `multiprocessing.shared_memory.SharedMemory` допускают общий участок памяти. Это требует отдельного контракта синхронизации. Даже у Value с lock выражение `counter.value += 1` состоит из чтения и записи, поэтому для составной операции захватывайте `counter.get_lock()` явно. SharedMemory требует корректного close у участников и управления unlink согласно платформе.

```python-local
import multiprocessing as mp
def increment(value):
    for _ in range(100):
        with value.get_lock():value.value+=1
if __name__=='__main__':
    ctx=mp.get_context('spawn');counter=ctx.Value('i',0)
    workers=[ctx.Process(target=increment,args=(counter,)) for _ in range(3)]
    for p in workers:p.start()
    for p in workers:p.join()
    print(counter.value)
```

Для конкурентного доступа к общим байтам определите layout, dtype/форму, право на запись и момент освобождения. Синхронизация между процессами отличается от распределённых систем: отдельный worker на другом сервере не видит локальную shared memory.

## ProcessPoolExecutor, chunksize и buffersize

Пул процессов предоставляет интерфейс Executor/Future. `submit` отправляет сериализуемую callable/аргументы, `map` сохраняет порядок результатов. `chunksize` батчирует элементы для process pool; большой chunk снижает IPC overhead, но может ухудшить load balancing. `buffersize` в Python 3.14 ограничивает незавершённые/невыданные результаты, помогая потоковой подаче. `max_tasks_per_child` ограничивает число обработанных работ каждым процессом при поддерживаемом контексте — полезно для долгоживущих процессов с побочными эффектами.

```python-local
from concurrent.futures import ProcessPoolExecutor
import multiprocessing as mp
def square(n): return n*n
if __name__=='__main__':
    with ProcessPoolExecutor(max_workers=2,mp_context=mp.get_context('spawn')) as pool:
        print(list(pool.map(square,range(8),chunksize=2,buffersize=4)))
```

При ошибке target Future пробрасывает исключение в result. Если процесс аварийно завершился, пул может получить BrokenProcessPool. Python 3.14 добавляет terminate_workers и kill_workers для остановки пула; это аварийное завершение, cleanup пользовательских ресурсов не гарантирован. Для корректного завершения определите cooperative protocol, идемпотентность и повторную обработку задач.

## InterpreterPoolExecutor и выбор платформы

Python 3.14 добавил `InterpreterPoolExecutor` с отдельными интерпретаторами в потоках, каждый со своим GIL. Это допускает параллельность Python-кода при изоляции runtime state. Callable и аргументы/результаты передаются с сериализацией; несовместимые native extensions могут быть недоступны, а изменение обычного mutable объекта в одном интерпретаторе не отражается в другом. Проверяйте поддержку и ограничения `concurrent.interpreters`.

Для CPU-heavy задач процессы дают сильную изоляцию, но существенную цену запуска/передачи данных; interpreter pool может быть уместен для поддерживающих изолированное выполнение модулей; free-threaded-сборка допускает более простое shared-state взаимодействие, но требует thread-safety и совместимости. На сервере выбирайте по реальным измерениям. При использовании NumPy/BLAS следите за oversubscription: несколько процессов, каждый запускающий много native threads, могут ухудшить скорость.
