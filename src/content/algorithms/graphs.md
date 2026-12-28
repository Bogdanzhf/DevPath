## Модель графа и представления

Граф G=(V,E) состоит из вершин и рёбер. Рёбра могут быть ориентированными/неориентированными, взвешенными, допускающими петли и параллельные связи. Для графа зависимости a→b означает выбранное направление, например a должно быть выполнено раньше b. Контракт направления важен для топологической сортировки и incoming/outgoing degrees.

Список смежности хранит соседей каждой вершины: память O(V+E), перебор соседей O(deg(v)); для неориентированного графа каждое ребро представлено дважды. Матрица смежности — память O(V²), проверка конкретной связи O(1), перебор строки O(V). Edge list удобен для Kruskal/Bellman–Ford. Если ключи произвольные (строки/ID), dict adjacency обеспечивает ожидаемые O(1) lookup.

```python
from collections import defaultdict

edges = [("A", "B"), ("A", "C"), ("B", "D")]
adj = defaultdict(list)
for u, v in edges:
    adj[u].append(v)
    adj[v].append(u)
print(dict(adj))
```

## BFS: расстояния в невзвешенном графе

BFS использует FIFO. Начальная вершина имеет расстояние 0, соседние непосещённые вершины получают dist+1, затем становятся в очередь. Инвариант: при извлечении расстояния не убывают; первая постановка вершины даёт кратчайший путь по числу рёбер. Помечайте вершину visited при enqueue, иначе возможны повторные постановки. `parent` позволяет восстановить путь. Списки смежности → O(V+E), память O(V).

```python
from collections import deque


def bfs(adj, start):
    q = deque([start])
    dist = {start: 0}
    parent = {start: None}
    while q:
        u = q.popleft()
        for v in adj.get(u, []):
            if v not in dist:
                dist[v] = dist[u] + 1
                parent[v] = u
                q.append(v)
    return dist, parent


print(bfs({"A": ["B", "C"], "B": ["D"], "C": ["D"]}, "A"))
```

Для сетки соседями являются допустимые координаты, для operational dependency graph это связи объектов. Multi-source BFS начинает из всех sources с dist=0 и находит расстояние до ближайшего источника. Для произвольных весов BFS не гарантирует минимум стоимости.

## DFS: глубина, итеративный стек, времена

DFS углубляется по одному пути, затем возвращается. Рекурсивный вариант хранит stack frames, итеративный — явный стек. Для графа необходимо visited; используйте stack of (vertex,iterator_of_neighbors) если нужны точные enter/exit события. Для ориентированных графов трёхцветная схема white/gray/black позволяет различить вершину не начатую, активную в стеке DFS и полностью обработанную. Ребро в gray вершину означает направленный цикл.

```python
def dfs(adj, start):
    seen = set()
    order = []
    stack = [start]
    while stack:
        u = stack.pop()
        if u in seen:
            continue
        seen.add(u)
        order.append(u)
        stack.extend(reversed(adj.get(u, [])))
    return order


print(dfs({0: [1, 2], 1: [3], 2: [3], 3: [0]}, 0))
```

Этот простой iterative DFS может иметь повторные кандидаты в stack, visited устраняет повторное посещение. При анализе пространства учтите возможные O(E) записи стека; mark on push снижает повторы, но может изменить порядок DFS. Для topological ordering нужны времена выхода или другой корректный алгоритм.

## Компоненты, циклы и двудольность

Компоненты связности неориентированного графа находятся запуском BFS/DFS от каждой непосещённой вершины. Для oriented graph weak connectivity игнорирует направления; strongly connected components — взаимная достижимость, алгоритмы Kosaraju/Tarjan работают за O(V+E). Косарайю: DFS original graph с порядком выхода, затем обход transpose graph в порядке убывания finish time. SCC contraction образует DAG.

Граф двудольный, если вершины можно окрасить в два цвета так, что ребро соединяет разные; это эквивалент отсутствию нечётных циклов в неориентированном графе. BFS присваивает противоположный цвет соседу, при конфликте получаем контрпример. В неориентированном графе обнаружение цикла через DFS должно учитывать parent; при параллельных рёбрах требуется идентификатор ребра, а не только родителя.

```python
from collections import deque


def bipartite(adj):
    colors = {}
    for start in adj:
        if start in colors:
            continue
        colors[start] = 0
        q = deque([start])
        while q:
            u = q.popleft()
            for v in adj[u]:
                if v not in colors:
                    colors[v] = 1 - colors[u]
                    q.append(v)
                elif colors[v] == colors[u]:
                    return False
    return True


print(bipartite({0: [1, 2], 1: [0, 2], 2: [0, 1]}))
```

## DAG и топологическая сортировка

Topological order существует для directed acyclic graph: каждое ребро u→v требует u раньше v. Алгоритм Kahn поддерживает indegree оставшегося графа; вершины с нулевой входной степенью помещаются в очередь. Удалите выбранную вершину и уменьшите indegree соседей. Если обработано меньше V, есть цикл. O(V+E). Несколько нулевых indegree дают несколько допустимых порядков; для лексикографически минимального порядка используйте min-heap с совместимыми ключами, O((V+E)log V).

```python
from collections import deque


def topo(n, edges):
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v in edges:
        adj[u].append(v)
        indeg[v] += 1
    q = deque(i for i, d in enumerate(indeg) if d == 0)
    out = []
    while q:
        u = q.popleft()
        out.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return out if len(out) == n else None


print(topo(4, [(0, 1), (0, 2), (1, 3), (2, 3)]))
```

Применение в DevPath: темы и prerequisite edges образуют DAG, поэтому маршрут можно строить по доступным темам. В backend — build/runtime dependencies; в ML — DAG задач обработки данных. Изолированные вершины нужно включать в исходный набор, даже без рёбер.


## Компоненты сильной связности и алгоритм Косарайю

В графе импортов A → B → A, B → C и C → D → C существуют две взаимно достижимые группы. Из A можно попасть в D, но обратного пути нет. Сжатие каждой такой группы в одну вершину даёт ациклический граф. Если бы между сжатыми вершинами существовал цикл, все они входили бы в одну компоненту.

Первый DFS на исходном графе записывает вершину после обхода всех её потомков. Затем разверни рёбра и запускай DFS в порядке убывания времени выхода. У исходной компоненты-источника максимальное время выхода больше, чем у доступной из неё компоненты. В обратном графе первый обход не сможет выйти из источника к ещё не размеченным соседям. Повтори рассуждение для остатка.

~~~python
graph = [[1], [0, 2], [3], [2], []]
reverse = [[] for _ in graph]
for u, edges in enumerate(graph):
    for v in edges:
        reverse[v].append(u)

def visit(u, edges, seen, order):
    if u in seen:
        return
    seen.add(u)
    for v in edges[u]:
        visit(v, edges, seen, order)
    order.append(u)

seen, order = set(), []
for u in range(len(graph)):
    visit(u, graph, seen, order)
seen.clear()
for u in reversed(order):
    if u not in seen:
        component = []
        visit(u, reverse, seen, component)
        print(sorted(component))
~~~

Время и память со списками смежности O(V+E). Для длинной цепочки замени рекурсию стеком с отдельным событием выхода. Вершина без рёбер тоже компонента. Для поиска циклов среди одиночных компонент дополнительно проверь петли.
