import type { Exercise } from '../../tasks';
import type { mathLabGuides } from '../math/exercises';

export const dataLabGuides: typeof mathLabGuides = {
  "ds-ingest": {
    "minutes": 60,
    "context": "Две версии выгрузки пришли в обратном порядке. Витрина должна давать одинаковые суммы после повтора.",
    "stages": [
      "Сверь идентификаторы и отдели брак до выбора версии.",
      "Смоделируй поздний конфликт у уже заменённой версии.",
      "Измени порядок партии и сопоставь результаты."
    ],
    "acceptance": [
      "На один ID остаётся одна последняя валидная сумма.",
      "Повтор валидного события не меняет сумму и число отклонённых строк."
    ],
    "sample": "rows=[('01',2,5),('01',1,3),('01',2,5),('02',1,0),('',1,8),('01',3,-1),('x',1,True)]\nassert ingest(rows)==({'01':5,'02':0},3)\nassert ingest(rows[::-1])==ingest(rows)\nassert ingest([])==({},0)"
  },
  "ds-balances": {
    "minutes": 60,
    "context": "Финансовый отчёт расходится с журналом. Нужно найти остатки с учётом возвратов и заказов без оплат.",
    "stages": [
      "Проверь уникальность и ссылочную целостность.",
      "Агрегируй поступления и возвраты перед соединением.",
      "Сверь общую сумму платежей и порядок строк после объединения."
    ],
    "acceptance": [
      "Каждый заказ встречается один раз.",
      "Сумма due равна сумме заказов за вычетом платежей."
    ],
    "sample": "import pandas as pd\norders=pd.DataFrame({'id':[2,1,3],'total':[20,40,5]}, index=[4,5,6])\npay=pd.DataFrame({'order_id':[1,1,2],'amount':[50,-10,5]})\nout=balances(orders,pay)\nassert out.columns.tolist()==['id','total','paid','due']"
  },
  "ds-encode": {
    "minutes": 60,
    "context": "Сервис получает города, которых не было в период обучения. Размер признакового вектора должен оставаться стабильным.",
    "stages": [
      "Построй словарь на обучающей части.",
      "Задай два независимых флага для новой и отсутствующей категории.",
      "Повтори расчёт с переставленными строками train."
    ],
    "acceptance": [
      "Порядок столбцов воспроизводим.",
      "Новые категории не расширяют матрицу."
    ],
    "sample": "assert encode(['b',None,'a','b'],['b','c',None])==(['a','b'],[[0,1,0,0],[0,0,1,0],[0,0,0,1]])\nassert encode([],['x',None])==([],[[1,0],[0,1]])\nassert encode(['unknown'],[])==(['unknown'],[])"
  },
  "ds-export-parts": {
    "minutes": 60,
    "context": "Пакетная выгрузка должна читаться аналитиком по частям без потери ведущих нулей и пропусков.",
    "stages": [
      "Запиши таблицу в буфер.",
      "Проверь схему и количество групп по метаданным.",
      "Прочитай только ID, затем все поля и сопоставь с входом."
    ],
    "acceptance": [
      "Схема и пропуски сохранены.",
      "Последняя неполная группа доступна для чтения."
    ],
    "sample": "import pyarrow as pa\nimport pyarrow.parquet as pq\ntable=pa.table({'id':['01','02','03'],'x':[1,None,3]})\ndata=export_parts(table,2)\nassert isinstance(data,bytes)"
  },
  "ds-robust": {
    "minutes": 60,
    "context": "Команда сравнивает конверсию двух вариантов с неодинаковым разбросом метрики на пользователя.",
    "stages": [
      "Проверь обозначение групп и добавь константу.",
      "Сравни коэффициент с разностью средних.",
      "Инвертируй индикатор и проверь изменение знака."
    ],
    "acceptance": [
      "Наклон соответствует разности B−A.",
      "HC3 учитывает рычаги и сохраняет ошибку при обмене меток."
    ],
    "sample": "import numpy as np\nt=[0,0,0,1,1,1,1]\ny=[1,2,3,2,4,6,8]\nassert np.allclose(robust(t,y),[3,(2/4+20/9)**.5])\nassert np.allclose(robust([1-i for i in t],y),[-3,(2/4+20/9)**.5])"
  },
  "ds-snapshot": {
    "minutes": 60,
    "context": "Модель ранжирует товары в момент запроса. Обновления признаков приходят с задержкой и вне порядка.",
    "stages": [
      "Проверь составные ключи и проиндексируй доступную историю.",
      "Присоедини версию с учётом строгой временной границы.",
      "Добавь будущее обновление и повтори расчёт для старых запросов."
    ],
    "acceptance": [
      "Сохраняются зерно и порядок кандидатов.",
      "Будущая версия не меняет прошлые признаки."
    ],
    "sample": "queries=[(2,1,8),(1,1,5),(1,2,5),(3,1,4)]\nh=[(1,5,0),(1,4,8),(3,1,5)]\nexpected=[(2,1,0),(1,1,8),(1,2,None),(3,1,None)]\nassert snapshot(queries,h)==expected\nassert snapshot(queries,h[::-1]+[(1,12,100)])==expected"
  }
};

export const dataExercises: Exercise[] = [
  {
    "id": "ds-center",
    "topic": "numpy",
    "title": "Центрирование по столбцам",
    "kind": "Учебная",
    "difficulty": "Базовая",
    "language": "python",
    "prompt": "center(x). Верни новый ndarray с вычтенными средними столбцов непустой числовой матрицы. Сохрани вход без изменений. Для числа осей, отличного от двух, вызови ValueError.",
    "starter": "def center(x):\n    pass",
    "tests": "import numpy as np\nx = np.array([[1, 4], [3, 10]])\nassert np.array_equal(center(x), [[-1,-3],[1,3]])\nassert x[0,0]==1\nassert center([[4,5]]).shape==(1,2)\ntry:\n    center([1,2])\nexcept ValueError:\n    pass\nelse:\n    raise AssertionError()",
    "hint": "Сверни ось объектов с keepdims=True.",
    "solution": "def center(x):\n    import numpy as np\n    a = np.asarray(x, dtype=float)\n    if a.ndim != 2:\n        raise ValueError(\"matrix\")\n    return a - a.mean(axis=0, keepdims=True)"
  },
  {
    "id": "ds-safe-ctr",
    "topic": "broadcast",
    "title": "CTR с неопределённым знаменателем",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "safe_ctr(clicks, views). Верни вещественный ndarray с поэлементными отношениями. При нуле показов оставь NaN. Формы должны совпадать, иначе ValueError.",
    "starter": "def safe_ctr(clicks, views):\n    pass",
    "tests": "import numpy as np\nwith np.errstate(all='raise'):\n    assert np.allclose(safe_ctr([2,0],[4,0]),[.5,np.nan],equal_nan=True)\nassert safe_ctr([],[]).shape == (0,)\ntry:\n    safe_ctr([[1],[2]],[3,4])\nexcept ValueError:\n    pass\nelse:\n    raise AssertionError()",
    "hint": "Инициализируй выход NaN и применяй np.divide с where.",
    "solution": "def safe_ctr(clicks, views):\n    import numpy as np\n    a, b = np.asarray(clicks), np.asarray(views)\n    if a.shape != b.shape:\n        raise ValueError(\"shape\")\n    return np.divide(a, b, out=np.full(a.shape, np.nan), where=b!=0)"
  },
  {
    "id": "ds-nearest",
    "topic": "broadcast",
    "title": "Ближайший центр без трёхмерного буфера",
    "kind": "Лайвкодинг",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "nearest(x, centers). Матрицы признаков и центров имеют одинаковое число столбцов, центров хотя бы один. Верни целочисленный ndarray индексов ближайшего по евклидову расстоянию центра для каждой строки. При равенстве бери первый. Не создавай тензор n×k×d.",
    "starter": "def nearest(x, centers):\n    pass",
    "tests": "import numpy as np\nassert np.array_equal(nearest([[0,1],[9,9]], [[0,0],[0,2],[9,8]]),[0,2])\nassert nearest(np.empty((0,2)), [[1,2]]).dtype.kind in 'iu'\nassert nearest([[3]], [[5],[3]]).tolist()==[1]",
    "hint": "Можно перебирать объекты и считать вектор расстояний до всех центров.",
    "solution": "def nearest(x, centers):\n    import numpy as np\n    c = np.asarray(centers, dtype=float)\n    result = []\n    for row in x:\n        distances = np.sum((c-row)**2, axis=1)\n        result.append(np.argmin(distances))\n    return np.asarray(result, dtype=int)",
    "analysis": "Время O(nkd). Дополнительная память на один объект O(kd), размер результата O(n)."
  },
  {
    "id": "ds-attach",
    "topic": "pandas",
    "title": "Сопоставление прогнозов по ID",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "attach(df, scores). Таблица и Series с прогнозами имеют уникальные индексы. Верни копию таблицы с колонкой score по меткам. Оставь пропуск для отсутствующих прогнозов.",
    "starter": "def attach(df, scores):\n    pass",
    "tests": "import pandas as pd\ndf = pd.DataFrame({'x':[7,8,9]},index=[8,2,1])\nout = attach(df,pd.Series([.7,.1,.4],index=[2,8,5]))\nassert out.index.tolist()==[8,2,1] and out.score.iloc[:2].tolist()==[.1,.7]\nassert pd.isna(out.score.iloc[2]) and 'score' not in df",
    "hint": "assign выравнивает Series по индексу.",
    "solution": "def attach(df, scores):\n    return df.assign(score=scores)"
  },
  {
    "id": "ds-read-orders",
    "topic": "ingestion",
    "title": "Импорт идентификаторов",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "read_orders(text). Прочти CSV с заголовком id,region,amount в DataFrame. Сохрани ведущие нули и код NA в строковых полях. Пустая сумма — пропуск в типе Int64. Строки корректны.",
    "starter": "def read_orders(text):\n    pass",
    "tests": "import pandas as pd\nout = read_orders('id,region,amount\\n007,NA,\\n001,EU,0\\n')\nassert out.id.tolist()==['007','001'] and out.region.iloc[0]=='NA'\nassert str(out.amount.dtype)=='Int64' and pd.isna(out.amount.iloc[0])\nassert out.amount.iloc[1]==0\nassert read_orders('id,region,amount\\n').empty",
    "hint": "Настрой keep_default_na и na_values для суммы.",
    "solution": "def read_orders(text):\n    from io import StringIO\n    import pandas as pd\n    return pd.read_csv(StringIO(text), dtype={'id':'string','region':'string','amount':'Int64'},\n                       keep_default_na=False, na_values={'amount':['']})"
  },
  {
    "id": "ds-ingest",
    "topic": "ingestion",
    "title": "Приёмка выгрузки заказов",
    "kind": "Лабораторная",
    "difficulty": "Продвинутая",
    "language": "python",
    "prompt": "ingest(rows). Список троек (строковый ID, целая версия, сумма в копейках). Пустой ID, отрицательная сумма или сумма не типа int, включая bool, означают брак. Верни (словарь ID → сумма последней валидной версии, число бракованных строк). Конфликт сумм одной валидной пары ID и версии вызывает ValueError даже для старой версии.",
    "starter": "def ingest(rows):\n    pass",
    "tests": "rows=[('01',2,5),('01',1,3),('01',2,5),('02',1,0),('',1,8),('01',3,-1),('x',1,True)]\nassert ingest(rows)==({'01':5,'02':0},3)\nassert ingest(rows[::-1])==ingest(rows)\nassert ingest([])==({},0)\ntry:\n    ingest(rows+[('01',1,7)])\nexcept ValueError:\n    pass\nelse:\n    raise AssertionError()",
    "hint": "Учитывай историю всех валидных ключей отдельно от последних версий.",
    "solution": "def ingest(rows):\n    seen, latest = {}, {}\n    bad = 0\n    for key, version, value in rows:\n        if not key or type(value) is not int or value < 0:\n            bad += 1\n            continue\n        pair = key, version\n        if pair in seen and seen[pair] != value:\n            raise ValueError(pair)\n        seen[pair] = value\n        if key not in latest or version > latest[key]:\n            latest[key] = version\n    return {key:seen[key, v] for key,v in latest.items()}, bad"
  },
  {
    "id": "ds-join-size",
    "topic": "joins-data",
    "title": "Проверка размера JOIN",
    "kind": "Лайвкодинг",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "join_size(left, right). Два списка целых ключей. Предскажи число строк левого соединения без построения результата. Уложись в ожидаемое линейное время.",
    "starter": "def join_size(left, right):\n    pass",
    "tests": "assert join_size([1,1,2],[1,1,1,3])==7\nassert join_size([], [1])==0\nassert join_size([1,2],[])==2",
    "hint": "Для каждого вхождения слева нужно не менее одной строки.",
    "solution": "def join_size(left, right):\n    from collections import Counter\n    counts = Counter(right)\n    return sum(max(1, counts[k]) for k in left)"
  },
  {
    "id": "ds-balances",
    "topic": "joins-data",
    "title": "Сверка оплат после объединения",
    "kind": "Лабораторная",
    "difficulty": "Продвинутая",
    "language": "python",
    "prompt": "balances(orders, payments). DataFrame orders содержит уникальные id и total. Платежи содержат order_id и знаковую сумму amount, возвраты отрицательны. Верни DataFrame id, total, paid, due в порядке заказов с новым RangeIndex. Для отсутствующих оплат подставь 0. Повтор id заказа или неизвестный order_id вызывает ValueError. Все ключи и суммы заполнены.",
    "starter": "def balances(orders, payments):\n    pass",
    "tests": "import pandas as pd\norders=pd.DataFrame({'id':[2,1,3],'total':[20,40,5]}, index=[4,5,6])\npay=pd.DataFrame({'order_id':[1,1,2],'amount':[50,-10,5]})\nout=balances(orders,pay)\nassert out.columns.tolist()==['id','total','paid','due']\nassert out.values.tolist()==[[2,20,5,15],[1,40,40,0],[3,5,0,5]]\nassert out.index.tolist()==[0,1,2] and balances(orders,pay.iloc[:0]).paid.sum()==0\nfor bad, p in [(pd.concat([orders,orders]),pay),(orders.iloc[:1],pay)]:\n    try:\n        balances(bad,p)\n    except ValueError:\n        continue\n    raise AssertionError()",
    "hint": "Проверь ключи до соединения. Сверни платежи на уровне заказа.",
    "solution": "def balances(orders, payments):\n    if not orders.id.is_unique or not payments.order_id.isin(orders.id).all():\n        raise ValueError(\"keys\")\n    paid = payments.groupby('order_id').amount.sum()\n    out = orders[['id','total']].reset_index(drop=True)\n    out['paid'] = out.id.map(paid).fillna(0)\n    return out.assign(due=out.total-out.paid)"
  },
  {
    "id": "ds-deviation",
    "topic": "group-data",
    "title": "Отклонение от средней цены",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "deviation(df). Для DataFrame с shop и price верни Series цена минус средняя в своём магазине. Сохрани индекс. Магазины с пропущенным ключом считай одной группой.",
    "starter": "def deviation(df):\n    pass",
    "tests": "import pandas as pd\ndf=pd.DataFrame({'shop':['a',None,'a',None],'price':[2,6,8,4]},index=[9,1,5,7])\nr=deviation(df)\nassert r.tolist()==[-3,1,3,-1] and r.index.equals(df.index)\nassert deviation(df.iloc[:0]).empty",
    "hint": "Используй transform и явное правило для пропусков ключа.",
    "solution": "def deviation(df):\n    return df.price - df.groupby('shop', dropna=False).price.transform('mean')"
  },
  {
    "id": "ds-turnover",
    "topic": "group-data",
    "title": "Сводная таблица оборота",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "turnover(df). Верни DataFrame сумм amount по строкам shop и колонкам day, заполни отсутствующие пары нулями. Отсортируй обе оси по возрастанию. Поля заполнены, повторы суммируются.",
    "starter": "def turnover(df):\n    pass",
    "tests": "import pandas as pd\ndf=pd.DataFrame({'shop':['b','a','a'],'day':[2,1,1],'amount':[1,3,4]})\nr=turnover(df)\nassert r.index.tolist()==['a','b'] and r.columns.tolist()==[1,2]\nassert r.values.tolist()==[[7,0],[0,1]]",
    "hint": "Укажи sum явно и разверни вторую часть ключа.",
    "solution": "def turnover(df):\n    return (df.groupby(['shop','day']).amount.sum()\n            .unstack(fill_value=0).sort_index().sort_index(axis=1))"
  },
  {
    "id": "ds-missing",
    "topic": "eda",
    "title": "Профиль пропусков",
    "kind": "Учебная",
    "difficulty": "Базовая",
    "language": "python",
    "prompt": "missing(df). Верни словарь долей пропусков по каждому столбцу DataFrame с уникальными именами. При нуле строк положи None для всех столбцов.",
    "starter": "def missing(df):\n    pass",
    "tests": "import pandas as pd\ndf=pd.DataFrame({'a':[0,None], 'b':['', 'x'], 'c':[None,None]})\nassert missing(df)=={'a':.5,'b':0,'c':1}\nassert missing(df.iloc[:0])=={'a':None,'b':None,'c':None}",
    "hint": "Среднее булевой маски даёт долю True.",
    "solution": "def missing(df):\n    if df.empty:\n        return dict.fromkeys(df.columns)\n    return df.isna().mean().to_dict()"
  },
  {
    "id": "ds-mix",
    "topic": "eda",
    "title": "Сдвиг состава трафика",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "mix(old, new). Два словаря сегмент → (положительный размер, среднее), одинаковый непустой набор сегментов. Верни (изменение общего среднего, изменение при старых весах, остаточный вклад состава). Все изменения считаются от старого периода к новому.",
    "starter": "def mix(old, new):\n    pass",
    "tests": "import numpy as np\na={'x':(1,90),'y':(9,20)}\nb={'x':(9,80),'y':(1,10)}\nassert np.allclose(mix(a,b),(46,-10,56))\nassert mix(a,a)==(0,0,0)\nassert mix({'x':(2,3)},{'x':(4,5)})==(2,2,0)",
    "hint": "Пересчитай новые средние с долями исходного периода.",
    "solution": "def mix(old, new):\n    def average(weights, values):\n        return sum(n*values[k][1] for k,(n,_) in weights.items()) / sum(n for n,_ in weights.values())\n    \n    base = average(old, old)\n    total = average(new,new)-base\n    fixed = average(old,new)-base\n    return total, fixed, total-fixed"
  },
  {
    "id": "ds-impute",
    "topic": "features",
    "title": "Медиана только по обучению",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "impute(train, test). Даны два одномерных списка чисел с NaN. Верни ndarray заполненного test. Используй медиану train без NaN, а при отсутствии известных значений — 0. Не меняй входы.",
    "starter": "def impute(train, test):\n    pass",
    "tests": "import numpy as np\nt=[np.nan,900.]\nassert np.array_equal(impute([1,3,np.nan],t),[2,900])\nassert np.isnan(t[0])\nassert impute([np.nan],[np.nan]).tolist()==[0]\nassert impute([],[]).size==0",
    "hint": "Сформируй маску до вычисления медианы.",
    "solution": "def impute(train, test):\n    import numpy as np\n    x = np.asarray(train, dtype=float)\n    known = x[~np.isnan(x)]\n    value = np.median(known) if known.size else 0\n    return np.where(np.isnan(test),value,test)"
  },
  {
    "id": "ds-encode",
    "topic": "features",
    "title": "Категориальные признаки без утечки",
    "kind": "Лабораторная",
    "difficulty": "Продвинутая",
    "language": "python",
    "prompt": "encode(train, test). Списки строк или None. Верни (отсортированный список уникальных строк train, матрица test в виде списка списков). Бинарные столбцы соответствуют словарю, затем идут два флага для неизвестной строки и для None. Ровно одна единица в строке.",
    "starter": "def encode(train, test):\n    pass",
    "tests": "assert encode(['b',None,'a','b'],['b','c',None])==(['a','b'],[[0,1,0,0],[0,0,1,0],[0,0,0,1]])\nassert encode([],['x',None])==([],[[1,0],[0,1]])\nassert encode(['unknown'],[])==(['unknown'],[])",
    "hint": "Построй словарь только по train. Не используй зарезервированные строки вместо отдельных флагов.",
    "solution": "def encode(train, test):\n    keys = sorted({v for v in train if v is not None})\n    index = {v:i for i,v in enumerate(keys)}\n    result = []\n    for value in test:\n        row = [0]*(len(keys)+2)\n        pos = len(keys)+1 if value is None else index.get(value,len(keys))\n        row[pos] = 1\n        result.append(row)\n    return keys, result"
  },
  {
    "id": "ds-previous",
    "topic": "time-data",
    "title": "Предыдущее наблюдение продавца",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "previous(df). В таблице уникальный индекс и столбцы shop, t, price. Время внутри магазина уникально. Верни Series предыдущих цен по времени в исходном порядке строк. Для первой записи — пропуск.",
    "starter": "def previous(df):\n    pass",
    "tests": "import pandas as pd\ndf=pd.DataFrame({'shop':['a','b','a','b'],'t':[2,3,1,1],'price':[9,8,2,1]},index=[9,2,4,0])\ns=previous(df)\nassert s.index.equals(df.index) and s.iloc[:2].tolist()==[2,1]\nassert s.iloc[2:].isna().all()",
    "hint": "Сначала отсортируй, сдвинь внутри группы и восстанови индекс.",
    "solution": "def previous(df):\n    ordered = df.sort_values('t')\n    return ordered.groupby('shop').price.shift(1).reindex(df.index)"
  },
  {
    "id": "ds-split",
    "topic": "time-data",
    "title": "Обучение с задержкой разметки",
    "kind": "Лайвкодинг",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "split(times, cutoff, delay). Время наблюдения и задержка в целых днях, delay≥0. Верни два списка исходных позиций. В обучение попадают t<cutoff с t+delay≤cutoff, в проверку t≥cutoff. Остальные пропусти.",
    "starter": "def split(times, cutoff, delay):\n    pass",
    "tests": "assert split([8,5,7,10,11],10,3)==([1,2],[3,4])\nassert split([2,1,2],2,0)==([1],[0,2])\nassert split([],1,4)==([],[])",
    "hint": "Сохрани исходный порядок при обходе.",
    "solution": "def split(times, cutoff, delay):\n    train, valid = [], []\n    for i,t in enumerate(times):\n        if t >= cutoff:\n            valid.append(i)\n        elif t+delay <= cutoff:\n            train.append(i)\n    return train, valid"
  },
  {
    "id": "ds-sales",
    "topic": "polars",
    "title": "Ленивый отчёт о продажах",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "sales(lf). Получив polars.LazyFrame со столбцами shop, status, amount, верни LazyFrame сумм paid-заказов по shop. Назови результат total и отсортируй по shop. Все поля заполнены.",
    "starter": "def sales(lf):\n    pass",
    "tests": "import polars as pl\ndf=pl.DataFrame({'shop':['b','a','a','b'],'status':['paid','paid','paid','new'],'amount':[1,2,3,5]}).lazy()\nr=sales(df)\nassert isinstance(r,pl.LazyFrame)\nassert r.collect().to_dicts()==[{'shop':'a','total':5},{'shop':'b','total':1}]\nassert sales(df.limit(0)).collect().height==0",
    "hint": "Применяй filter до group_by. Оставь collect вызывающему коду.",
    "solution": "def sales(lf):\n    import polars as pl\n    return (lf.filter(pl.col('status')=='paid')\n            .group_by('shop').agg(pl.col('amount').sum().alias('total'))\n            .sort('shop'))"
  },
  {
    "id": "ds-known-mean",
    "topic": "polars",
    "title": "Пропуски двух видов",
    "kind": "Учебная",
    "difficulty": "Базовая",
    "language": "python",
    "prompt": "known_mean(series). Для вещественной Series Polars верни среднее без null и NaN, а если значений нет — None.",
    "starter": "def known_mean(series):\n    pass",
    "tests": "import polars as pl\nassert known_mean(pl.Series([1.,None,3.,float('nan')]))==2\nassert known_mean(pl.Series([None,float('nan')])) is None\nassert known_mean(pl.Series([0.,1.]))==.5",
    "hint": "Переведи NaN в null перед вычислением среднего.",
    "solution": "def known_mean(series):\n    return series.fill_nan(None).mean()"
  },
  {
    "id": "ds-build-table",
    "topic": "arrow",
    "title": "Строгая схема Arrow",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "build_table(rows). Список словарей id (строка) и amount (целое или None). Верни pyarrow.Table с типами string и int64 в данном порядке даже для пустого списка.",
    "starter": "def build_table(rows):\n    pass",
    "tests": "import pyarrow as pa\nfor rows in ([],[{'id':'007','amount':None}],[{'id':'03','amount':5}]):\n    t=build_table(rows)\n    assert t.schema==pa.schema([('id',pa.string()),('amount',pa.int64())])\n    assert t.to_pylist()==rows",
    "hint": "Определи schema до вызова from_pylist.",
    "solution": "def build_table(rows):\n    import pyarrow as pa\n    schema = pa.schema([('id',pa.string()),('amount',pa.int64())])\n    return pa.Table.from_pylist(rows,schema=schema)"
  },
  {
    "id": "ds-export-parts",
    "topic": "arrow",
    "title": "Выгрузка Parquet в памяти",
    "kind": "Лабораторная",
    "difficulty": "Продвинутая",
    "language": "python",
    "prompt": "export_parts(table, size). Для непустой pyarrow.Table и положительного целого size до 1000 верни bytes файла Parquet без сжатия с группами по size строк. Сохрани порядок и схему. Для size≤0 вызови ValueError.",
    "starter": "def export_parts(table, size):\n    pass",
    "tests": "import pyarrow as pa\nimport pyarrow.parquet as pq\ntable=pa.table({'id':['01','02','03'],'x':[1,None,3]})\ndata=export_parts(table,2)\nassert isinstance(data,bytes)\np=pq.ParquetFile(pa.BufferReader(data))\nassert p.num_row_groups==2 and p.read(use_threads=False).equals(table)\nassert p.metadata.row_group(0).column(0).compression=='UNCOMPRESSED'\ntry:\n    export_parts(table,0)\nexcept ValueError:\n    pass\nelse:\n    raise AssertionError()",
    "hint": "Используй BufferOutputStream, write_table и getvalue().to_pybytes().",
    "solution": "def export_parts(table, size):\n    import pyarrow as pa\n    import pyarrow.parquet as pq\n    if size <= 0:\n        raise ValueError(size)\n    sink = pa.BufferOutputStream()\n    pq.write_table(table,sink,compression=None,row_group_size=size)\n    return sink.getvalue().to_pybytes()"
  },
  {
    "id": "ds-effect",
    "topic": "scipy",
    "title": "Интервал для среднего эффекта",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "effect(a, b). С помощью SciPy верни кортеж (среднее B−A, двустороннее p Уэлча, нижняя и верхняя границы его 95% интервала). Группы независимы, конечны, в каждой минимум два разных значения.",
    "starter": "def effect(a, b):\n    pass",
    "tests": "import numpy as np\nfrom scipy.stats import ttest_ind\nfor a,b in [([1,3,5],[2,4,6]),([2,10],[1,2,3,4])]:\n    r=ttest_ind(b,a,equal_var=False)\n    assert np.allclose(effect(a,b),(np.mean(b)-np.mean(a),r.pvalue,*r.confidence_interval()))\n    assert np.isclose(effect(b,a)[2],-effect(a,b)[3])",
    "hint": "Порядок аргументов задаёт знак интервала.",
    "solution": "def effect(a, b):\n    from scipy.stats import ttest_ind\n    from statistics import mean\n    test = ttest_ind(b,a,equal_var=False)\n    ci = test.confidence_interval()\n    return mean(b)-mean(a), test.pvalue, ci.low, ci.high"
  },
  {
    "id": "ds-tail",
    "topic": "scipy",
    "title": "Закрываем верхний хвост",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "tail(z). Для списка конечных z верни ndarray двусторонних p стандартной нормальной статистики через SciPy. Сохрани точность при z=10.",
    "starter": "def tail(z):\n    pass",
    "tests": "import numpy as np\nassert np.allclose(tail([0,2,-2,10]),[1,.0455002639,.0455002639,1.523970605e-23],atol=0,rtol=1e-7)\nassert tail([]).shape==(0,)",
    "hint": "Функция norm.sf вычисляет правый хвост.",
    "solution": "def tail(z):\n    import numpy as np\n    from scipy.stats import norm\n    return 2*norm.sf(np.abs(z))"
  },
  {
    "id": "ds-trend",
    "topic": "statsmodels",
    "title": "Коэффициенты линейного тренда",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "trend(x, y). Даны выровненные конечные списки длины ≥3. Верни пару (свободный член, наклон) через statsmodels. При константном x вызови ValueError.",
    "starter": "def trend(x, y):\n    pass",
    "tests": "import numpy as np\nassert np.allclose(trend([0,1,2],[4,7,10]),[4,3])\nassert np.allclose(trend([1,2,3],[3,2,1]),[4,-1])\ntry:\n    trend([1,1,1],[1,2,3])\nexcept ValueError:\n    pass\nelse:\n    raise AssertionError()",
    "hint": "В матричном API OLS добавь столбец единиц явно.",
    "solution": "def trend(x, y):\n    import statsmodels.api as sm\n    if min(x)==max(x):\n        raise ValueError(\"constant\")\n    return tuple(sm.OLS(y,sm.add_constant(x)).fit().params)"
  },
  {
    "id": "ds-robust",
    "topic": "statsmodels",
    "title": "Сравнение групп через регрессию",
    "kind": "Лабораторная",
    "difficulty": "Продвинутая",
    "language": "python",
    "prompt": "robust(t, y). Даны индикаторы B (0 или 1) и числовой отклик. Верни пару (коэффициент при индикаторе, стандартная ошибка HC3) из OLS с константой. В каждой группе как минимум три объекта.",
    "starter": "def robust(t, y):\n    pass",
    "tests": "import numpy as np\nt=[0,0,0,1,1,1,1]\ny=[1,2,3,2,4,6,8]\nassert np.allclose(robust(t,y),[3,(2/4+20/9)**.5])\nassert np.allclose(robust([1-i for i in t],y),[-3,(2/4+20/9)**.5])",
    "hint": "Задай cov_type в fit и возьми второй элемент params и bse.",
    "solution": "def robust(t, y):\n    import statsmodels.api as sm\n    model = sm.OLS(y,sm.add_constant(t)).fit(cov_type='HC3')\n    return model.params[1], model.bse[1]"
  },
  {
    "id": "ds-overlap",
    "topic": "feature-store",
    "title": "Проверка разбиения выдач",
    "kind": "Лайвкодинг",
    "difficulty": "Средняя",
    "language": "python",
    "prompt": "overlap(train, valid). Даны два списка пар (request_id, item_id), все ключи целые. Верни отсортированный список уникальных request_id, попавших в обе части, даже если кандидаты разные.",
    "starter": "def overlap(train, valid):\n    pass",
    "tests": "assert overlap([(5,1),(3,2),(3,4)],[(3,6),(5,7),(4,1)])==[3,5]\nassert overlap([(1,2)],[(2,2)])==[]\nassert overlap([],[])==[]",
    "hint": "Пересекай множества запросов.",
    "solution": "def overlap(train, valid):\n    return sorted({q for q,_ in train} & {q for q,_ in valid})"
  },
  {
    "id": "ds-snapshot",
    "topic": "feature-store",
    "title": "Витрина ранжирования на момент запроса",
    "kind": "Лабораторная",
    "difficulty": "Продвинутая",
    "language": "python",
    "prompt": "snapshot(queries, history). Даны списки целочисленных троек (request_id, item_id, t) и (item_id, available, score). Верни в исходном порядке список троек (request_id, item_id, последний score строго до t либо None). Повторы пары запрос и товар или пары товар и время доступности вызывают ValueError. Избегай полного прохода истории на каждый запрос.",
    "starter": "def snapshot(queries, history):\n    pass",
    "tests": "queries=[(2,1,8),(1,1,5),(1,2,5),(3,1,4)]\nh=[(1,5,0),(1,4,8),(3,1,5)]\nexpected=[(2,1,0),(1,1,8),(1,2,None),(3,1,None)]\nassert snapshot(queries,h)==expected\nassert snapshot(queries,h[::-1]+[(1,12,100)])==expected\nassert snapshot([],[])==[]\nfor q,rows in [(queries+queries,h),(queries,h+h)]:\n    try:\n        snapshot(q,rows)\n    except ValueError:\n        continue\n    raise AssertionError()",
    "hint": "Разбей историю по товару, отсортируй версии и ищи левую границу времени бинарным поиском.",
    "solution": "def snapshot(queries, history):\n    from collections import defaultdict\n    from bisect import bisect_left\n    groups = defaultdict(dict)\n    for item, time, score in history:\n        if time in groups[item]:\n            raise ValueError(\"duplicate version\")\n        groups[item][time] = score\n    times = {key: sorted(versions) for key,versions in groups.items()}\n    seen = set()\n    result = []\n    for q,item,t in queries:\n        if (q,item) in seen:\n            raise ValueError(\"duplicate candidate\")\n        seen.add((q,item))\n        keys = times.get(item, [])\n        i = bisect_left(keys,t)\n        score = groups[item][keys[i-1]] if i else None\n        result.append((q,item,score))\n    return result",
    "analysis": "Сортировка H записей стоит до O(H log H). Для Q кандидатов поиск занимает до O(Q log(H+1)) плюс обход. Проверка уникальности и индексы используют O(H+Q) памяти."
  }
];
