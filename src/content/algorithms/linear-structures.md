## Связные списки: указатели, стоимость, узлы

Singly linked list хранит значения и ссылку next; doubly linked list также prev. При наличии ссылки на нужный узел вставка после него O(1) для singly list, но поиск i-го узла O(n). Удаление в singly list требует ссылки на предыдущий узел или специального контракта; двусвязный список с известным узлом поддерживает unlink O(1). Перенос head/tail и пустого случая требует внимательного обновления.

```python
class Node:
    def __init__(self, v, next=None):
        self.v = v
        self.next = next


def reverse(head):
    prev = None
    while head is not None:
        following = head.next
        head.next = prev
        prev, head = head, following
    return prev


head = reverse(Node(1, Node(2, Node(3))))
print(head.v, head.next.v)
```

Инвариант reverse: prev указывает на уже развёрнутую часть, head — на необработанный хвост, остальные узлы сохранены через following. В Python для общего списка list чаще практичнее из-за локальности данных; собственные узлы полезны для обучения, LRU и специальных алгоритмов с известными позициями.

## Стек и очередь

Stack — LIFO, queue — FIFO. Python list подходит для stack через append/pop с конца; list.pop(0) для очереди сдвигает элементы O(n). `collections.deque` даёт O(1) добавление/удаление обоих концов, случайный доступ в середине медленнее списка. Thread-safe queue.Queue и asyncio.Queue нужны для соответствующих конкурентных сред; здесь анализируем обычные синхронные структуры.

```python
from collections import deque

stack = []
stack.append("A")
stack.append("B")
print(stack.pop())
queue = deque(["A", "B"])
print(queue.popleft())
```

Для задачи корректных скобок stack хранит ещё не закрытые открывающие символы. При закрывающей проверяем top: если нет соответствия, строка ошибочна. Завершение требует пустого стека. Время O(n), память O(n) в худшем случае.

## Очередь из двух стеков и амортизация

Один stack in принимает новые элементы, другой out предоставляет старые. Если out пуст, перенесите все элементы из in в out, обратный порядок делает самый ранний элемент верхушкой out. Каждый элемент добавляется и переносится ограниченное число раз. Худший dequeue при переносе O(n), последовательность операций амортизированно O(1) на операцию.

```python
class TwoStackQueue:
    def __init__(self):
        self.inbox = []
        self.outbox = []

    def put(self, x):
        self.inbox.append(x)

    def get(self):
        if not self.outbox:
            while self.inbox:
                self.outbox.append(self.inbox.pop())
        return self.outbox.pop()


q = TwoStackQueue()
q.put(1)
q.put(2)
print(q.get())
q.put(3)
print(q.get(), q.get())
```

Инвариант очереди: логический порядок равен перевёрнутому out плюс in в порядке вставок. Python deque уже решает эту задачу; алгоритм важен как пример агрегированного анализа и переноса работы между операциями.

## Монотонный стек

Для «ближайшего большего элемента справа» обходите массив, сохраняя стек индексов ещё не решённых элементов с невозрастающими значениями. При новом x снимайте indices с меньшими значениями, присваивайте ответ x (или его index), затем добавляйте текущий. Каждый индекс помещается и извлекается не более одного раза → O(n). При требовании «строго больше» равные элементы остаются в стеке; при «больше или равно» условие меняется.

```python
def next_greater(xs):
    answer = [None] * len(xs)
    stack = []
    for i, x in enumerate(xs):
        while stack and xs[stack[-1]] < x:
            answer[stack.pop()] = x
        stack.append(i)
    return answer


print(next_greater([2, 1, 2, 4, 3]))
```

Монотонный стек нужен также для ближайшей меньшей границы и largest rectangle in histogram. Для суммы минимумов подмассивов аккуратно распределяют равные элементы между левой и правой строгими/нестрогими границами, иначе возникают двойные подсчёты.

## Монотонная очередь и LRU

Для максимума каждого окна храните deque индексов с невозрастающими значениями, удаляйте вышедшие индексы с начала, доминируемые значения с конца. Front содержит максимальный элемент окна. Каждый индекс добавляется/удаляется ограниченно → O(n), память O(k).

```python
from collections import deque


def window_max(xs, k):
    if not 1 <= k <= len(xs):
        return []
    q = deque()
    out = []
    for i, x in enumerate(xs):
        while q and q[0] <= i - k:
            q.popleft()
        while q and xs[q[-1]] <= x:
            q.pop()
        q.append(i)
        if i >= k - 1:
            out.append(xs[q[0]])
    return out


print(window_max([1, 3, -1, -3, 5, 3], 3))
```

LRU-кеш комбинирует hash lookup с двусвязным списком порядка обращения: hit и put перемещают запись к MRU, при переполнении удаляется LRU. В Python `OrderedDict.move_to_end` и `popitem(last=False)` выражают такой алгоритм. Для реального cache дополнительно нужны TTL, конкурентность, изоляция ключей и политика инвалидирования.
