## Префиксные суммы и полуинтервалы

Определим pref[0]=0, pref[i+1]=pref[i]+a[i]. Сумма полуинтервала [l,r) = pref[r]−pref[l], построение O(n), запрос O(1), память O(n). Пустой диапазон даёт 0. Для inclusive [l,r] используйте pref[r+1]−pref[l]. Явно фиксируйте индексацию.

```python
from itertools import accumulate

a = [3, -1, 5, 2]
pref = list(accumulate(a, initial=0))
print(pref, pref[3] - pref[1])  # a[1:3]
```

Если нужны частые изменения значений, обычный prefix нужно перестраивать или менять O(n) позиций. Fenwick и segment tree поддерживают подходящий динамический контракт за O(log n). Для offline статичных запросов простой prefix обычно предпочтителен.

## Подмассивы с заданной суммой

Для точной суммы target ищите пары префиксов pref[j]−pref[i]=target, i<j. Во время обхода поддерживайте словарь частот предыдущих pref[i]. Для текущего prefix добавьте `counts[prefix-target]`, затем увеличьте частоту prefix. Начальная запись counts[0]=1 учитывает диапазоны, начинающиеся с нуля. Это работает и при отрицательных значениях, в отличие от простого variable window.

```python
from collections import defaultdict


def count_sum(xs, target):
    count = defaultdict(int)
    count[0] = 1
    total = prefix = 0
    for x in xs:
        prefix += x
        total += count[prefix - target]
        count[prefix] += 1
    return total


print(count_sum([1, -1, 0, 1], 1))
```

Hash gives expected O(n) времени и O(n) памяти по числу префиксов; порядок регистрации предотвращает подсчёт пустого подмассива при target=0. В задачах на остатки можно хранить precomputed остаток по модулю p; равные остатки обеспечивают кратность p разности.

## Разностный массив и пакетные изменения

Для offline диапазонных добавлений на [l,r) поддерживайте diff длины n+1: diff[l]+=delta, diff[r]-=delta. Префиксная сумма diff даёт итоговые добавления. Каждый update O(1), восстановление O(n). Подходит при множестве interval updates и чтении после всех обновлений. Если требуется online query вперемешку с update, нужно дерево или другая структура.

```python
def apply(n, updates):
    diff = [0] * (n + 1)
    for l, r, x in updates:
        diff[l] += x
        diff[r] -= x
    value = 0
    out = []
    for x in diff[:n]:
        value += x
        out.append(value)
    return out


print(apply(5, [(1, 4, 3), (2, 5, -1)]))
```

## Двумерные префиксные суммы

Для матрицы m×n создайте (m+1)×(n+1) prefix с нулевой строкой/столбцом. P[i+1][j+1]=A[i][j]+P[i][j+1]+P[i+1][j]−P[i][j]. Сумма прямоугольника [r1,r2)×[c1,c2) = P[r2][c2]−P[r1][c2]−P[r2][c1]+P[r1][c1]. Последняя часть добавляется обратно, поскольку была вычтена дважды. Построение Θ(mn), запрос O(1).

```python
a = [[1, 2], [3, 4]]
p = [[0] * 3 for _ in range(3)]
for i, row in enumerate(a):
    for j, x in enumerate(row):
        p[i + 1][j + 1] = x + p[i][j + 1] + p[i + 1][j] - p[i][j]
print(p[2][2] - p[0][2] - p[2][1] + p[0][1])
```

Применение: быстрый подсчёт числа событий внутри географической сетки или суммы пикселей. При больших матрицах учитывайте размер memory footprint, переполнение фиксированного dtype в NumPy и формат границ координат.

## Интервалы, sweep line и порядок событий

Для слияния интервалов отсортируйте по началу и поддерживайте последний merged interval; пересекающийся интервал продлевает правую границу. Полуинтервалы [start,end) могут соприкасаться без пересечения; объединение соприкасающихся интервалов допустимо, если нужны непрерывные участки покрытия. Уточните контракт.

```python
def merge_intervals(intervals):
    result = []
    for l, r in sorted(intervals):
        if not result or l > result[-1][1]:
            result.append([l, r])
        else:
            result[-1][1] = max(result[-1][1], r)
    return result


print(merge_intervals([(5, 7), (1, 3), (2, 5)]))
```

Sweep line превращает интервал [start,end) в +1 в start и −1 в end. Отсортируйте события, при одинаковой координате обработайте завершение перед началом или агрегируйте дельты; для полуинтервалов [1,3) и [3,5) одновременности нет. Для закрытых интервалов `[start,end]` одинаковые координаты могут пересекаться, меняется порядок tie. Max active после событий — нагрузка, area under active — суммарное время покрытия с кратностью. Complexity O(n log n).
