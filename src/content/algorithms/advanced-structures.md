## Union-Find (Disjoint Set Union)

DSU поддерживает разбиение множества на непересекающиеся компоненты. parent задаёт дерево представителей; find возвращает корень, union объединяет разные корни. Path compression сокращает путь при поиске, union by rank/size присоединяет меньшую компоненту к большей. Вместе они дают амортизированную O(α(n)) стоимость операции (inverse Ackermann), которая растёт чрезвычайно медленно; отдельная операция не обязана быть строго O(1). Память O(n).

```python
class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n

    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]
            x = self.parent[x]
        return x

    def union(self, a, b):
        a, b = self.find(a), self.find(b)
        if a == b:
            return False
        if self.size[a] < self.size[b]:
            a, b = b, a
        self.parent[b] = a
        self.size[a] += self.size[b]
        return True


d = DSU(4)
d.union(0, 1)
d.union(1, 2)
print(d.find(0) == d.find(2), d.union(0, 2))
```

Применяется для Kruskal, online connectivity при добавлении рёбер, объединения кластеров и обнаружения циклов в неориентированном графе. Обычный DSU не поддерживает произвольное удаление рёбер; для динамической связности подходят другие структуры, offline rollback DSU и специальные алгоритмы.

## Fenwick Tree — бинарное индексированное дерево

Fenwick хранит суммы блоков, размер блока для 1-based i равен lowbit(i)=i&−i. Point update добавляет delta к индексам i+=lowbit(i), prefix sum идёт i−=lowbit(i) до нуля. Обе операции O(log n), память O(n). Для полуинтервала [l,r) используйте prefix(r)−prefix(l), если prefix(k) означает сумму первых k элементов. Важно, чтобы внутренние индексы начинались с 1; i=0 при update вызывает зацикливание, поэтому валидируйте внешний индекс.

```python
class Fenwick:
    def __init__(self, n):
        self.n = n
        self.bit = [0] * (n + 1)

    def add(self, i, delta):
        if not 0 <= i < self.n:
            raise IndexError(i)
        i += 1
        while i <= self.n:
            self.bit[i] += delta
            i += i & -i

    def prefix(self, r):
        if not 0 <= r <= self.n:
            raise IndexError(r)
        total = 0
        while r:
            total += self.bit[r]
            r -= r & -r
        return total


f = Fenwick(5)
f.add(1, 4)
f.add(3, 2)
print(f.prefix(4) - f.prefix(1))
```

Обычная схема хорошо подходит для cancellable operation sum, при вычислении range из двух prefix нужен inverse. Для minimum с произвольными update нельзя просто вычесть два prefix minima. Fenwick может поддерживать range updates/point queries через difference representation, а prefix sums после range updates — через две Fenwick при корректной формуле.

## Segment Tree и ассоциативный агрегат

Дерево отрезков хранит агрегат каждого сегмента. Для операции associative `op` с identity e (sum 0, min inf, gcd 0) можно объединять непересекающиеся части. Iterative layout берёт base — степень 2≥n, leaves base+i. Parent объединяет двух детей, point set обновляет предков. Range query [l,r) поднимается по границам, собирая непересекающиеся сегменты. O(n) build (если base=O(n)), O(log n) update/query, O(n) memory. Для некоммутативной op сохраняйте порядок, используя отдельные left/right accumulators.

```python
class SumTree:
    def __init__(self, a):
        self.n = len(a)
        self.base = 1
        while self.base < self.n:
            self.base *= 2
        self.t = [0] * (2 * self.base)
        self.t[self.base : self.base + self.n] = a
        for i in range(self.base - 1, 0, -1):
            self.t[i] = self.t[2 * i] + self.t[2 * i + 1]

    def set(self, i, x):
        if not 0 <= i < self.n:
            raise IndexError(i)
        i += self.base
        self.t[i] = x
        i //= 2
        while i:
            self.t[i] = self.t[2 * i] + self.t[2 * i + 1]
            i //= 2

    def query(self, l, r):
        if not 0 <= l <= r <= self.n:
            raise IndexError((l, r))
        l += self.base
        r += self.base
        total = 0
        while l < r:
            if l & 1:
                total += self.t[l]
                l += 1
            if r & 1:
                r -= 1
                total += self.t[r]
            l //= 2
            r //= 2
        return total


t = SumTree([1, 2, 3, 4])
print(t.query(1, 4))
t.set(2, 10)
print(t.query(1, 4))
```

Lazy propagation хранит отложенную операцию обновления на целом сегменте и распространяет перед частичным спуском. Для range add/range sum к сумме узла прибавляют delta×length, а lazy tag складывают. Для range assignment и add порядок композиции отличается. Не реализуйте lazy tag без чёткого контракта применения и композиции.

## Sparse table, RMQ и static vs dynamic

Sparse table заранее хранит агрегаты диапазонов длины 2^k. Build O(n log n), память O(n log n). Для идемпотентной операции (min,max,gcd) диапазон [l,r) можно покрыть двумя перекрывающимися блоками размера 2^floor(log₂(r−l)), запрос O(1) с логарифмом bit_length. Для sum перекрытие недопустимо; нужен другой запрос/структура. Изменяемые данные требуют дорогого перестроения sparse table; для динамики segment tree практичнее.

```python
a = [4, 2, 9, 1, 7]
st = [a]
while 2 ** len(st) <= len(a):
    prev = st[-1]
    half = 2 ** (len(st) - 1)
    st.append([min(prev[i], prev[i + half]) for i in range(len(a) - 2 * half + 1)])
l, r = 1, 5
k = (r - l).bit_length() - 1
print(min(st[k][l], st[k][r - 2**k]))
```

Sqrt decomposition делит массив на блоки около √n, поддерживает агрегаты блоков; запрос O(√n) при подходящем update O(1) или O(√n), часто проще для обучения. При выборе структуры уточняйте число update/query, возможность offline обработки и память.

## Order statistics, индекс и дизайн

Balanced BST с сохранением subtree size позволяет kth element и rank за O(log n). Для известных дискретных ключей можно выполнить coordinate compression (sorted unique values), затем Fenwick частот и бинарный поиск по prefix count либо специальный Fenwick binary lifting. Dynamic keys требуют расширяемого подхода и корректных дубликатов. В Python встроенный dict не поддерживает rank, а list+bisect поддерживает поиск позиции, но вставка O(n).

В реальной аналитике prefix/Fenwick/segment tree пригодны для расчёта изменяемых агрегатов по временным интервалам, DSU для кластеров и групп связей, а базы данных используют индексированные деревья и внешнюю память. Не смешивайте online requirements с offline: простая сортировка или prefix может выиграть при статических данных.
