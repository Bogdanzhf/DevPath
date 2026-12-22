## Heap invariant и представление в массиве

Двоичная min-heap — почти полное бинарное дерево, где ключ родителя ≤ ключей детей. Дерево хранится в массиве: children индекса i — 2i+1, 2i+2, parent=(i−1)//2. Минимум в root, но остальные элементы не отсортированы. Высота O(log n). Для max-heap порядок обратный. Python 3.14 добавляет публичные функции heapq с суффиксом _max.

```python
import heapq

h = [7, 1, 5, 3]
heapq.heapify(h)
print(h, h[0])
heapq.heappush(h, 0)
print(heapq.heappop(h), h)
```

Не ищите произвольный элемент heap бинарным поиском. Invariant распространяется только на потомков каждого узла. Поиск конкретного несортированного ключа в worst case O(n).

## Sift up, sift down и heapify

При добавлении элемент помещается в конец и поднимается, пока он меньше родителя. При pop root заменяется последним элементом, затем опускается к меньшему из детей. Оба обходят не более высоты дерева, O(log n). Bottom-up heapify вызывает sift down от последних внутренних узлов к root. Большинство узлов имеют малую высоту; сумма работ Σ floor(n/2^(h+1))·h = O(n). Поэтому `heapify` линейна, хотя отдельный sift down O(log n).

```python
def push(heap, x):
    heap.append(x)
    i = len(heap) - 1
    while i:
        p = (i - 1) // 2
        if heap[p] <= heap[i]:
            break
        heap[p], heap[i] = heap[i], heap[p]
        i = p


h = []
for x in [5, 2, 7, 1]:
    push(h, x)
print(h)
```

## Python heapq и стабильный приоритет

`heappush`, `heappop`, `heapreplace` (удаляет root, затем добавляет новый; требует непустой heap), `heappushpop` (добавляет, затем удаляет min, эффективнее двух вызовов) имеют различные контракты. Для max-heap в 3.14: `heapify_max`, `heappush_max`, `heappop_max`, `heapreplace_max`, `heappushpop_max`. Для совместимости с более ранними версиями часто инвертируют числовой приоритет.

```python
import heapq, itertools

counter = itertools.count()
q = []
for p, payload in [(2, {"name": "B"}), (1, {"name": "A"}), (1, {"name": "C"})]:
    heapq.heappush(q, (p, next(counter), payload))
while q:
    print(heapq.heappop(q)[2])
```

При одинаковом priority кортеж сравнит следующие компоненты. Добавление возрастающего sequence number гарантирует FIFO among ties и предотвращает сравнение несравнимых payload. Для изменения приоритета используют indexed heap или lazy deletion: добавляют новую запись, при извлечении пропускают устаревшие; отслеживайте рост heap и при необходимости rebuild.

## Top-K и k-way merge

Чтобы выбрать k наибольших из потока, храните min-heap размера k. Пока heap не полна, heappush; затем заменяйте root только большим элементом. После n элементов heap содержит k лучших. O(n log k) worst, O(k) память; сортировка результата O(k log k) если нужен убывающий порядок. При k=0 результат пустой, при k≥n можно возвращать все элементы.

```python
import heapq


def top_k(xs, k):
    if k <= 0:
        return []
    h = []
    for x in xs:
        if len(h) < k:
            heapq.heappush(h, x)
        elif x > h[0]:
            heapq.heapreplace(h, x)
    return sorted(h, reverse=True)


print(top_k(iter([3, 5, 1, 5, 2]), 3))
```

`heapq.nlargest/nsmallest` предоставляют готовые варианты с key; для больших k относительно n полная сортировка может оказаться быстрее. `heapq.merge(*sorted_iterables)` лениво сливает отсортированные источники, держа текущий кандидат каждого. O(N log k) время для N выданных элементов и k потоков, дополнительная структура O(k).

## Медиана потока и задачи на очереди с приоритетом

Поддерживайте две heap: lower max-heap для нижней половины, upper min-heap для верхней. Инварианты: max(lower) ≤ min(upper), размеры различаются не более чем на один (lower можно сделать больше). После insert перемещайте root между половинами, чтобы восстановить баланс. Odd median = root большей heap; even median = среднее roots. Insertion O(log n), запрос O(1), память O(n).

```python
import heapq

low = []
high = []
for x in [5, 1, 4, 2]:
    heapq.heappush_max(low, x)
    heapq.heappush(high, heapq.heappop_max(low))
    if len(high) > len(low):
        heapq.heappush_max(low, heapq.heappop(high))
    median = low[0] if len(low) > len(high) else (low[0] + high[0]) / 2
    print(x, median)
```

Для sliding median необходимо дополнительно удалять просроченные значения (lazy deletion с подсчётами и rebalance). Приоритетная очередь полезна в планировщиках, Dijkstra, k-way merge, обработке событий. Уточняйте критерии равенства, динамику изменения приоритета и память.
