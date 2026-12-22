## Основные понятия дерева

Дерево — связный ациклический неориентированный граф; rooted tree задаёт корень и направление к потомкам. У дерева n вершина n−1 ребро. Depth — число рёбер от root до узла, height — максимум глубины листа относительно рассматриваемого узла. Для реализации важно договориться, измеряется ли height рёбрами (пустое дерево −1) или узлами (пустое 0). Binary tree имеет не более двух детей у каждого узла; complete tree заполняет последний уровень слева, full — каждый внутренний узел имеет двух детей, perfect — все уровни полностью заполнены.

```python
from dataclasses import dataclass


@dataclass
class Node:
    value: int
    left: "Node|None" = None
    right: "Node|None" = None


root = Node(4, Node(2), Node(7))
print(root)
```

## Поиск и обходы

Preorder посещает root→left→right, inorder left→root→right, postorder left→right→root. Level-order использует FIFO. Рекурсивный DFS visiting всех n узлов O(n), стек O(h). BFS также O(n), очередь O(w), где w — максимальная ширина. Для вырожденного дерева h=O(n), используйте итеративный стек вместо Python recursion при большом n.

```python
from collections import deque

tree = {1: [2, 3], 2: [4, 5], 3: []}
q = deque([1])
out = []
while q:
    v = q.popleft()
    out.append(v)
    q.extend(tree.get(v, []))
print(out)
```

Inorder отсортирован только для BST с соответствующим invariant. В general binary tree он просто задаёт порядок обработки. В postorder удобно вычислить агрегаты снизу вверх, например height, sum, balance factor. В preorder можно создавать копию или сериализовать дерево с маркерами отсутствующих детей.

## Binary Search Tree и операции

В BST ключи слева < node.key, справа > node.key (или отдельно согласованная схема дубликатов). Lookup спускается по одной ветви, O(h), где h — высота. Insert добавляет новый лист, сохраняя инвариант. Delete: лист удаляется; один ребёнок заменяет узел; два — заменяют ключ inorder successor (min правого subtree) или predecessor и удаляют его прежний узел. Проверяйте обновление root и дубликаты.

```python
class Node:
    def __init__(self, x):
        self.x = x
        self.left = self.right = None


def insert(root, x):
    if root is None:
        return Node(x)
    if x < root.x:
        root.left = insert(root.left, x)
    elif x > root.x:
        root.right = insert(root.right, x)
    return root


root = None
for x in [3, 1, 5, 4]:
    root = insert(root, x)


def inorder(node):
    if node:
        yield from inorder(node.left)
        yield node.x
        yield from inorder(node.right)


print(list(inorder(root)))
```

Проверять BST через локальное child < parent недостаточно, потому что потомок в левом subtree может нарушить границу root. Передавайте min/max допустимых ключей при обходе либо проверяйте строго возрастающий inorder с политикой равных ключей.

## Балансировка, AVL и Red-Black

Если вставлять 1,2,…,n в обычный BST, он превращается в цепочку, операции Θ(n). AVL поддерживает abs(height(left)−height(right))≤1, исправляет дисбаланс одиночными и двойными rotations (LL, RR, LR, RL). Red-black использует цвета и ограничения на чёрную высоту путей, обеспечивая O(log n) высоту. Они поддерживают ordered map/set и range operations. AVL строже балансирует, red-black может требовать меньше структурных изменений в некоторых workloads.

Поворот меняет локальный root, сохраняя inorder порядок. Для реализации нужно корректно обновлять heights/sizes и ссылки. Python dict — hash map, не balanced ordered tree; `bisect` на list даёт поиск O(log n), вставку O(n). Для range index БД применяют B-tree/B+tree с высокой ветвистостью и страницами, оптимизированными под I/O, а не стандартный binary tree в памяти.

## LCA и агрегаты subtree

Lowest Common Ancestor — самый глубокий узел, являющийся предком обеих вершин. Для обычного rooted binary tree с известными узлами можно рекурсивно вернуть совпадение, объединить ненулевые результаты двух subtree. Для произвольных отсутствующих узлов нужен отдельный контроль существования, иначе функция может вернуть один найденный узел. В BST с существующими ключами можно спускаться по диапазону: если оба меньше root, идти влево, если больше — вправо, иначе root LCA.

```python
def lca_bst(root, a, b, children):
    while root is not None:
        if a < root and b < root:
            root = children[root][0]
        elif a > root and b > root:
            root = children[root][1]
        else:
            return root


print(lca_bst(4, 1, 3, {4: (2, 6), 2: (1, 3)}))
```

Binary lifting precomputes ancestors `up[v][k]` на расстоянии 2^k, позволяет отвечать на LCA за O(log n) после O(n log n) подготовки. Euler tour + RMQ даёт другие варианты. Для kth-smallest в BST можно выполнять inorder до k-го элемента либо хранить subtree size для order statistics. Учитывайте, что изменение дерева требует поддерживать эти агрегаты.
