import type { Exercise } from '../tasks';

export const reviewExercises: Exercise[] = [
  {
    "id": "review-draft",
    "topic": "objects",
    "title": "Изоляция черновика",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "draft(config). Верни глубокую копию вложенного словаря. Сохрани общие ссылки внутри копии и циклы. Изменения копии не должны затрагивать оригинал.",
    "starter": "def draft(config):\n    pass",
    "tests": "values = []\ncfg = {'a': values, 'b': values}\ncfg['self'] = cfg\nresult = draft(cfg)\nassert result['self'] is result and result['a'] is result['b']\nresult['a'].append(1)\nassert values == [] and result['b'] == [1]\nassert draft({}) == {}",
    "hint": "copy.deepcopy запоминает уже скопированные объекты.",
    "solution": "def draft(config):\n    from copy import deepcopy\n    return deepcopy(config)"
  },
  {
    "id": "review-public-api",
    "topic": "modules",
    "title": "Граница публичного API",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "public_api(names, exports). names содержит имена модуля в порядке объявления. Если exports равен None, верни список имён без начального подчёркивания. Явный список __all__ задаёт порядок и может включать закрытые имена. При отсутствующем имени вызови AttributeError.",
    "starter": "def public_api(names, exports):\n    pass",
    "tests": "assert public_api(['_a','b','c'],None)==['b','c']\nassert public_api(['x'],[])==[]\nassert public_api(['x','_a'],['_a','x'])==['_a','x']\ntry:\n    public_api([],['missing'])\nexcept AttributeError:\n    pass\nelse:\n    raise AssertionError()",
    "hint": "Отличай пустой список от отсутствия __all__.",
    "solution": "def public_api(names, exports):\n    if exports is None:\n        return [name for name in names if not name.startswith('_')]\n    known = set(names)\n    for name in exports:\n        if name not in known:\n            raise AttributeError(name)\n    return list(exports)"
  },
  {
    "id": "review-cart-class",
    "topic": "oop",
    "title": "Независимые корзины",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "cart_class(). Верни класс Cart с конструктором без аргументов. add(sku, qty) суммирует положительные целые количества, иначе вызывает ValueError, включая bool. snapshot() возвращает независимый словарь остатков.",
    "starter": "def cart_class():\n    pass",
    "tests": "Cart = cart_class()\na, b = Cart(), Cart()\na.add('x', 1)\na.add('x', 2)\na.snapshot().clear()\nfor bad in (True, 1.5, 0, -1):\n    try:\n        a.add('x', bad)\n    except ValueError:\n        continue\n    raise AssertionError()\nassert a.snapshot() == {'x': 3} and b.snapshot() == {}",
    "hint": "Храни данные в экземпляре. Проверь тип до изменения состояния.",
    "solution": "def cart_class():\n    class Cart:\n        def __init__(self):\n            self.items = {}\n    \n        def add(self, sku, qty):\n            if type(qty) is not int or qty <= 0:\n                raise ValueError(qty)\n            self.items[sku] = self.items.get(sku, 0) + qty\n    \n        def snapshot(self):\n            return self.items.copy()\n    \n    return Cart"
  },
  {
    "id": "review-bind-call",
    "topic": "runtime",
    "title": "Проверка сигнатуры обработчика",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "bind_call(handler, args, kwargs). Верни словарь связанных аргументов с умолчаниями, *args и **kwargs. При ошибке вызова пробрось TypeError. Сам обработчик запускать нельзя.",
    "starter": "def bind_call(handler, args, kwargs):\n    pass",
    "tests": "def job(x, /, y=2, *tail, limit, **meta):\n    raise AssertionError()\nassert bind_call(job,[1],{'limit':3}) == dict(x=1,y=2,tail=(),limit=3,meta={})\nassert bind_call(job,[2,3,4],{'limit':2,'v':1})['meta']=={'v':1}\ntry:\n    bind_call(job, [1], {})\nexcept TypeError:\n    pass\nelse:\n    raise AssertionError()",
    "hint": "Используй inspect.signature и apply_defaults.",
    "solution": "def bind_call(handler, args, kwargs):\n    from inspect import signature\n    bound = signature(handler).bind(*args, **kwargs)\n    bound.apply_defaults()\n    return bound.arguments"
  },
  {
    "id": "review-component",
    "topic": "graphs",
    "title": "Циклические зависимости сервиса",
    "kind": "Лайвкодинг",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "component(graph, start). Граф задан списком списков соседей, вершины от 0 до n−1. Верни множество вершин компоненты сильной связности start. Сложность O(V+E), без рекурсии.",
    "starter": "def component(graph, start):\n    pass",
    "tests": "assert component([[1],[0,2],[3],[2]],1)=={0,1}\nassert component([[],[0]],0)=={0}\nassert component([[i+1] for i in range(3000)]+[[]],0)=={0}",
    "hint": "Пересеки достижимые вершины в прямом и обратном графах.",
    "solution": "def component(graph, start):\n    reverse = [[] for _ in graph]\n    for u, row in enumerate(graph):\n        for v in row:\n            reverse[v].append(u)\n    \n    def reach(edges):\n        seen = {start}\n        stack = [start]\n        while stack:\n            for v in edges[stack.pop()]:\n                if v not in seen:\n                    stack.append(v)\n                    seen.add(v)\n        return seen\n    \n    return reach(graph) & reach(reverse)"
  },
  {
    "id": "review-credits",
    "topic": "backend-messaging",
    "title": "Повторная доставка бонусов",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "credits(events). Список пар (event_id, целая сумма). Верни общую сумму уникальных событий. При одинаковом ID с разными суммами вызови ValueError, включая конфликт с нулём.",
    "starter": "def credits(events):\n    pass",
    "tests": "assert credits([('a',30),('b',20),('a',30)])==50\nassert credits([])==0\ntry:\n    credits([('a',0),('a',2)])\nexcept ValueError:\n    pass\nelse:\n    raise AssertionError()",
    "hint": "Проверяй наличие ключа независимо от значения.",
    "solution": "def credits(events):\n    seen = {}\n    for key, value in events:\n        if key in seen and seen[key] != value:\n            raise ValueError(key)\n        seen[key] = value\n    return sum(seen.values())",
    "analysis": "Здесь моделируется обработка одной пачки. На сервере записи дедупликации должны переживать перезапуск, а изменение баланса и запись ключа должны фиксироваться атомарно."
  },
  {
    "id": "review-active",
    "topic": "probability",
    "title": "Прогноз возврата",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "active(p, stay, back, days). p — доля активных сегодня. stay и back — вероятности активности завтра для активных и остальных. Верни долю через days≥0 дней.",
    "starter": "def active(p, stay, back, days):\n    pass",
    "tests": "from math import isclose\nassert isclose(active(1,.8,.3,2),.7)\nassert isclose(active(.5,.2,.3,0),.5)\nassert active(1,0,1,3)==0\nassert isclose(active(.3,.8,.3,100),.6)",
    "hint": "Сложи вероятности двух несовместных путей.",
    "solution": "def active(p, stay, back, days):\n    for _ in range(days):\n        p = p*stay + (1-p)*back\n    return p"
  },
  {
    "id": "review-conversion-test",
    "topic": "test-selection",
    "title": "Тест конверсий",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "conversion_test(ka, na, kb, nb). Даны целые успехи и размеры независимых групп, 0≤k≤n. Верни двустороннее p нормального теста с общей оценкой доли или None при нулевом размере либо нулевой дисперсии.",
    "starter": "def conversion_test(ka, na, kb, nb):\n    pass",
    "tests": "assert .152 < conversion_test(100,1000,120,1000) < .154\nassert conversion_test(10,100,20,200)==1\nassert conversion_test(0,0,1,2) is None\nassert conversion_test(0,5,0,10) is None\nassert conversion_test(5,5,10,10) is None\nassert abs(conversion_test(20,100,10,100)-.04767)<.0001",
    "hint": "Используй erfc для двух хвостов.",
    "solution": "def conversion_test(ka, na, kb, nb):\n    from math import erfc, sqrt\n    if not na or not nb:\n        return None\n    p = (ka+kb)/(na+nb)\n    if p in (0,1):\n        return None\n    se = sqrt(p*(1-p)*(1/na+1/nb))\n    return erfc(abs(kb/nb-ka/na)/se/sqrt(2))"
  }
];
