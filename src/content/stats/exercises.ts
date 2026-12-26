import type { Exercise } from '../../tasks';
import type { mathLabGuides } from '../math/exercises';

export const statsLabGuides: typeof mathLabGuides = {
  "stat-welch": {
    "minutes": 60,
    "context": "Сравнение среднего чека. Для независимых списков верни (t, df) Уэлча для B−A. При размере любой группы менее 2 или нулевой суммарной ошибке верни None.",
    "stages": [
      "Для df возведи в квадрат сумму вкладов в дисперсию разности.",
      "Оцени выборочные дисперсии двух групп.",
      "Сверь знак t при обмене A и B. Объясни, почему df сохраняется."
    ],
    "acceptance": [
      "При размере любой группы менее 2 или нулевой суммарной ошибке верни None.",
      "Результат совпадает с контрольным примером.",
      "Объясни ограничения метода и приведи собственный граничный случай."
    ],
    "sample": "t,df=welch([1,3],[2,4,6])\nassert isclose(t,2/(7/3)**.5) and isclose(df,49/17)\nassert welch([1,1],[2,2]) is None and welch([1],[1,2]) is None\nassert welch([3,5],[1,1])==(-3,1)"
  },
  "stat-exact": {
    "minutes": 60,
    "context": "Точный тест на малой выборке. Две непустые группы целых, всего до 14 наблюдений. Перебери назначения того же размера, верни долю разностей средних по модулю не меньше наблюдаемой.",
    "stages": [
      "Перебирай индексы. Умножение разности на произведение размеров убирает округление.",
      "Выпиши все назначения для четырёх объектов.",
      "Сопоставь полный перебор с ручным расчётом."
    ],
    "acceptance": [
      "Перебери назначения того же размера, верни долю разностей средних по модулю не меньше наблюдаемой.",
      "Результат совпадает с контрольным примером.",
      "Объясни ограничения метода и приведи собственный граничный случай."
    ],
    "sample": "assert isclose(exact([1,2],[3,4]),1/3)\nassert exact([2,2],[2,2])==1\nassert isclose(exact([0],[1,1]),1/3)"
  },
  "stat-audit": {
    "minutes": 60,
    "context": "Аудит эксперимента поиска. Назначения — список пар (ID, 'A' или 'B'), contacts — список ID. Повтор назначения в ту же группу допустим, конфликт вызывает ValueError. Верни (число A, число B, конверсия B минус A), при пустой группе эффект None. Посторонние ID игнорируй.",
    "stages": [
      "Собери реестр назначений до соединения с контактами.",
      "Проверь пересечение групп и баланс назначений.",
      "Сравни метрику по всем участникам и по пользователям с контактом."
    ],
    "acceptance": [
      "Посторонние ID игнорируй.",
      "Результат совпадает с контрольным примером.",
      "Объясни ограничения метода и приведи собственный граничный случай."
    ],
    "sample": "assert audit([(1,'A'),(2,'A'),(2,'A'),(3,'B')],[1,1,3,7])==(2,1,.5)\nassert audit([(1,'A')],[])==(1,0,None)\nassert audit([(1,'A'),(2,'B')],[1])==(1,1,-1)\ntry:\n    audit([(1,'A'),(1,'B')],[])\nexcept ValueError:\n    pass\nelse:\n    raise AssertionError()"
  },
  "stat-adjust": {
    "minutes": 60,
    "context": "Эффект после CUPED. Каждая группа содержит пары (расход до, расход после). Для заданного исторического коэффициента верни (сырой эффект B−A, скорректированный эффект, SE Уэлча скорректированной разности). Если в группе меньше двух строк, верни None.",
    "stages": [
      "Общий центр сокращается. Для ошибки сначала преобразуй каждого покупателя.",
      "Посчитай разность до и после поправки.",
      "Сравни стандартные ошибки при нулевом и историческом коэффициентах."
    ],
    "acceptance": [
      "Если в группе меньше двух строк, верни None.",
      "Результат совпадает с контрольным примером.",
      "Объясни ограничения метода и приведи собственный граничный случай."
    ],
    "sample": "a=[(1,2),(3,6)]\nb=[(2,5),(4,9)]\nraw,adj,se=adjust(a,b,1)\nassert (raw,adj)==(3,2) and isclose(se,2**.5)\nassert adjust(a,b,2)==(3,1,0)\nassert adjust([],b,1) is None"
  },
  "stat-funnel": {
    "minutes": 60,
    "context": "Воронка контактов. Неупорядоченные тройки (ID, целая минута, событие search, view или chat). Верни тройку численностей уникальных пользователей по этапам. От первого поиска нужны строго возрастающие времена в пределах window минут включительно. Повторный поиск окно не продлевает.",
    "stages": [
      "Храни для каждого ID время входа и первую подходящую карточку.",
      "Отсортируй события и проверь границы окна.",
      "Найди этап с самой большой потерей аудитории."
    ],
    "acceptance": [
      "Повторный поиск окно не продлевает.",
      "Результат совпадает с контрольным примером.",
      "Объясни ограничения метода и приведи собственный граничный случай."
    ],
    "sample": "events=[(1,5,'chat'),(1,0,'view'),(1,1,'search'),(1,2,'view'),(2,1,'search'),(2,6,'search'),(2,7,'view')]\nassert funnel(events,4)==(2,1,1)\nassert funnel(events,3)==(2,1,0)\nassert funnel([(1,1,'search'),(1,1,'view'),(1,2,'chat')],2)==(1,0,0)\nassert funnel([],2)==(0,0,0)"
  },
  "stat-cohorts": {
    "minutes": 60,
    "context": "Когортный отчёт. first — словарь ID → целый день регистрации. events — пары (ID, день активности). cutoff — последний полный день, day положителен. Верни словарь день регистрации → (число зрелых, число вернувшихся ровно на day, доля). Исключи незрелые когорты и посторонние события.",
    "stages": [
      "Строй знаменатель из регистраций и дедуплицируй события.",
      "Исключи незрелые строки до агрегации.",
      "Отличи нулевую долю от недоступного дня."
    ],
    "acceptance": [
      "Исключи незрелые когорты и посторонние события.",
      "Результат совпадает с контрольным примером.",
      "Объясни ограничения метода и приведи собственный граничный случай."
    ],
    "sample": "first={1:0,2:0,3:1,4:2}\nevents=[(1,7),(1,7),(2,8),(3,9),(8,8)]\nassert cohorts(first,events,8,7)=={0:(2,1,.5),1:(1,0,0)}\nassert cohorts(first,events,6,7)=={}\nassert cohorts(first,[],1,1)=={0:(2,0,0)}"
  }
};

export const statsExercises: Exercise[] = [
  {
    "id": "stat-reach",
    "topic": "sampling",
    "title": "Покупатели без звонков",
    "language": "python",
    "kind": "Учебная",
    "difficulty": "Базовая",
    "prompt": "reach(users, calls). Верни долю уникальных посетителей с хотя бы одним звонком. Списки содержат ID, повторы и посторонние звонки. Для пустой аудитории верни None.",
    "hint": "Пересечение множеств исключает посторонние ключи.",
    "starter": "def reach(users, calls):\n    pass",
    "solution": "def reach(users, calls):\n    audience = set(users)\n    return len(audience.intersection(calls)) / len(audience) if audience else None",
    "tests": "assert reach([1,1,2], [1,1,3]) == .5\nassert reach([], [1]) is None\nassert reach([1], []) == 0"
  },
  {
    "id": "stat-weighted",
    "topic": "sampling",
    "title": "Поправка на состав аудитории",
    "language": "python",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "prompt": "weighted(counts, rates). Даны словари размеров страт и конверсий по ключу. Верни взвешенную конверсию. Пропущенная ставка для непустой страты или нулевая аудитория дают None. Размеры неотрицательны.",
    "hint": "Суммируй ожидаемые успехи, затем дели на всю аудиторию.",
    "starter": "def weighted(counts, rates):\n    pass",
    "solution": "def weighted(counts, rates):\n    total = sum(counts.values())\n    if not total or any(n and k not in rates for k, n in counts.items()):\n        return None\n    return sum(n * rates[k] for k, n in counts.items() if n) / total",
    "tests": "from math import isclose\nassert isclose(weighted({'a':8,'b':2},{'a':.05,'b':.2}),.08)\nassert weighted({'x':1},{}) is None\nassert weighted({'x':0,'y':2},{'y':.2}) == .2\nassert weighted({},{}) is None"
  },
  {
    "id": "stat-quantile",
    "topic": "descriptive",
    "title": "Квантиль задержки",
    "language": "python",
    "kind": "Лайвкодинг",
    "difficulty": "Базовая",
    "prompt": "quantile(xs, q). Верни линейный квантиль списка, None при пустом вводе. Для q вне [0,1] вызови ValueError. Не меняй список.",
    "hint": "Индекс равен q × (n−1). Обработай правую границу.",
    "starter": "def quantile(xs, q):\n    pass",
    "solution": "def quantile(xs, q):\n    if not 0 <= q <= 1:\n        raise ValueError(q)\n    if not xs:\n        return None\n    values = sorted(xs)\n    pos = q * (len(values) - 1)\n    i = int(pos)\n    return values[i] + (pos-i) * (values[min(i+1, len(values)-1)] - values[i])",
    "tests": "from math import isclose\nx=[30,10,50,20]\nassert isclose(quantile(x,.9),44) and x[0]==30\nassert quantile(x,1)==50 and quantile([7],0)==7\nassert quantile([], .5) is None\ntry:\n    quantile(x,1.1)\nexcept ValueError:\n    pass\nelse:\n    raise AssertionError()"
  },
  {
    "id": "stat-mad",
    "topic": "descriptive",
    "title": "Устойчивый мониторинг",
    "language": "python",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "prompt": "mad(xs). Верни медиану абсолютных отклонений от медианы без масштабирования. Пустая серия даёт None.",
    "hint": "Вычисли медиану один раз до обхода.",
    "starter": "def mad(xs):\n    pass",
    "solution": "def mad(xs):\n    from statistics import median\n    if not xs:\n        return None\n    center = median(xs)\n    return median(abs(x-center) for x in xs)",
    "tests": "assert mad([1,2,2,3,92])==1\nassert mad([1,3])==1 and mad([4]*5)==0\nassert mad([]) is None"
  },
  {
    "id": "stat-se",
    "topic": "estimation",
    "title": "Стандартная ошибка чека",
    "language": "python",
    "kind": "Учебная",
    "difficulty": "Базовая",
    "prompt": "se(xs). Верни выборочную стандартную ошибку среднего или None, если наблюдений меньше двух.",
    "hint": "Используй выборочное стандартное отклонение с делителем n−1.",
    "starter": "def se(xs):\n    pass",
    "solution": "def se(xs):\n    from statistics import stdev\n    return stdev(xs) / len(xs)**.5 if len(xs)>1 else None",
    "tests": "from math import isclose\nassert isclose(se([1,2,3]),1/3**.5)\nassert se([1]) is None and se([]) is None\nassert se([2,2])==0"
  },
  {
    "id": "stat-wilson",
    "topic": "estimation",
    "title": "Интервал для редких событий",
    "language": "python",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "prompt": "wilson(k, n, z). Для целых 0≤k≤n и z>0 верни пару границ Уилсона, None при n=0. Ограничь границы диапазоном [0,1].",
    "hint": "Сначала вычисли долю и квадрат z, делённый на n.",
    "starter": "def wilson(k, n, z):\n    pass",
    "solution": "def wilson(k, n, z):\n    if not n:\n        return None\n    p, a = k/n, z*z/n\n    center = (p+a/2)/(1+a)\n    half = z*((p*(1-p)+a/4)/n)**.5/(1+a)\n    return max(0,center-half), min(1,center+half)",
    "tests": "from math import isclose\nassert wilson(0,0,2) is None\nassert all(isclose(a,b,abs_tol=1e-10) for a,b in zip(wilson(0,10,2),(0,2/7),strict=True))\nlo,hi=wilson(5,10,1.96)\nassert isclose(lo,.23658959,abs_tol=1e-7) and isclose(hi,1-lo)\nassert isclose(wilson(10,10,2)[1],1)"
  },
  {
    "id": "stat-pvalue",
    "topic": "hypotheses",
    "title": "Два хвоста",
    "language": "python",
    "kind": "Лайвкодинг",
    "difficulty": "Базовая",
    "prompt": "pvalue(z). Верни двустороннее p-значение стандартной нормальной статистики. Сохрани точность при z=10.",
    "hint": "math.erfc вычисляет малую вероятность без вычитания близких чисел.",
    "starter": "def pvalue(z):\n    pass",
    "solution": "def pvalue(z):\n    from math import erfc\n    return erfc(abs(z)/2**.5)",
    "tests": "from math import isclose\nassert pvalue(0)==1\nassert isclose(pvalue(-2),.045500263896)\nassert isclose(pvalue(10),1.5239706048e-23)"
  },
  {
    "id": "stat-equivalent",
    "topic": "hypotheses",
    "title": "Решение об эквивалентности",
    "language": "python",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "prompt": "equivalent(lo, hi, margin). Дан упорядоченный 90% интервал и положительная граница. Верни bool для TOST уровня 5% со строгим попаданием.",
    "hint": "Обе границы должны лежать строго внутри допустимой зоны.",
    "starter": "def equivalent(lo, hi, margin):\n    pass",
    "solution": "def equivalent(lo, hi, margin):\n    return -margin < lo and hi < margin",
    "tests": "assert equivalent(-.2,.7,1) is True\nassert equivalent(-1,.5,1) is False\nassert equivalent(-.1,1.1,1) is False"
  },
  {
    "id": "stat-paired",
    "topic": "test-selection",
    "title": "Повторные измерения",
    "language": "python",
    "kind": "Учебная",
    "difficulty": "Базовая",
    "prompt": "paired(before, after). Даны словари ID → значение. Верни среднее изменение после минус до среди полных пар или None при отсутствии пар.",
    "hint": "Соедини по ключу до расчёта разностей.",
    "starter": "def paired(before, after):\n    pass",
    "solution": "def paired(before, after):\n    keys = before.keys() & after.keys()\n    return sum(after[k]-before[k] for k in keys)/len(keys) if keys else None",
    "tests": "assert paired({1:2,2:7,3:9},{2:8,1:5})==2\nassert paired({1:1},{2:1}) is None\nassert paired({1:5},{1:3})==-2"
  },
  {
    "id": "stat-welch",
    "topic": "test-selection",
    "title": "Сравнение среднего чека",
    "language": "python",
    "kind": "Лабораторная",
    "difficulty": "Продвинутая",
    "prompt": "welch(a, b). Для независимых списков верни (t, df) Уэлча для B−A. При размере любой группы менее 2 или нулевой суммарной ошибке верни None.",
    "hint": "Для df возведи в квадрат сумму вкладов в дисперсию разности.",
    "starter": "def welch(a, b):\n    pass",
    "solution": "def welch(a, b):\n    from statistics import mean, variance\n    if min(len(a),len(b)) < 2:\n        return None\n    u,v = variance(a)/len(a), variance(b)/len(b)\n    if not u+v:\n        return None\n    df = (u+v)**2/(u*u/(len(a)-1)+v*v/(len(b)-1))\n    return (mean(b)-mean(a))/(u+v)**.5, df",
    "tests": "from math import isclose\nt,df=welch([1,3],[2,4,6])\nassert isclose(t,2/(7/3)**.5) and isclose(df,49/17)\nassert welch([1,1],[2,2]) is None and welch([1],[1,2]) is None\nassert welch([3,5],[1,1])==(-3,1)"
  },
  {
    "id": "stat-replicas",
    "topic": "resampling",
    "title": "Парный бутстрэп",
    "language": "python",
    "kind": "Лайвкодинг",
    "difficulty": "Базовая",
    "prompt": "replicas(a, b, draws). Списки до и после выровнены по ID. Для каждого непустого списка индексов из draws верни среднее изменение B−A. Результат — список.",
    "hint": "Используй один индекс для обеих частей пары. Повторы важны.",
    "starter": "def replicas(a, b, draws):\n    pass",
    "solution": "def replicas(a, b, draws):\n    return [sum(b[i]-a[i] for i in row)/len(row) for row in draws]",
    "tests": "assert replicas([10,90],[12,89],[[0,0],[1,0],[1,1]])==[2,.5,-1]\nassert replicas([2],[8],[])==[]"
  },
  {
    "id": "stat-exact",
    "topic": "resampling",
    "title": "Точный тест на малой выборке",
    "language": "python",
    "kind": "Лабораторная",
    "difficulty": "Продвинутая",
    "prompt": "exact(a, b). Две непустые группы целых, всего до 14 наблюдений. Перебери назначения того же размера, верни долю разностей средних по модулю не меньше наблюдаемой.",
    "hint": "Перебирай индексы. Умножение разности на произведение размеров убирает округление.",
    "starter": "def exact(a, b):\n    pass",
    "solution": "def exact(a, b):\n    from itertools import combinations\n    x = a+b\n    total = sum(x)\n    def score(s):\n        return abs(s*len(x)-total*len(a))\n    threshold = score(sum(a))\n    hits = count = 0\n    for ids in combinations(range(len(x)),len(a)):\n        count += 1\n        hits += score(sum(x[i] for i in ids)) >= threshold\n    return hits/count",
    "tests": "from math import isclose\nassert isclose(exact([1,2],[3,4]),1/3)\nassert exact([2,2],[2,2])==1\nassert isclose(exact([0],[1,1]),1/3)"
  },
  {
    "id": "stat-size",
    "topic": "power",
    "title": "План трафика",
    "language": "python",
    "kind": "Учебная",
    "difficulty": "Базовая",
    "prompt": "size(p, delta). При 0<p<1 и положительной абсолютной дельте рассчитай размер одной группы с z=1,96 и 0,84 по приближению из урока. Округли вверх.",
    "hint": "Сложи критические значения до возведения в квадрат.",
    "starter": "def size(p, delta):\n    pass",
    "solution": "def size(p, delta):\n    from math import ceil\n    return ceil(2*p*(1-p)*2.8**2/delta**2)",
    "tests": "assert size(.5,.1)==392\nassert size(.1,.01)==14112\nassert size(.2,.03)==2788"
  },
  {
    "id": "stat-days",
    "topic": "power",
    "title": "Дата готовности",
    "language": "python",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "prompt": "days(n, daily, share, window). Нужно минимум n на вариант. daily новых участников в сутки, доля B равна share между 0 и 1. По ожидаемому трафику верни число полных дней с округлением вверх, включая window дней дозревания.",
    "hint": "Срок определяет меньшая доля. Здесь план детерминированный.",
    "starter": "def days(n, daily, share, window):\n    pass",
    "solution": "def days(n, daily, share, window):\n    from math import ceil\n    return ceil(n/(daily*min(share,1-share)))+window",
    "tests": "assert days(101,100,.5,7)==10\nassert days(100,100,.25,0)==4\nassert days(100,100,.75,2)==6"
  },
  {
    "id": "stat-srm",
    "topic": "experiments",
    "title": "Контроль назначения",
    "language": "python",
    "kind": "Лайвкодинг",
    "difficulty": "Базовая",
    "prompt": "srm(counts, shares). Для наблюдаемых численностей и положительных плановых долей с суммой 1 верни χ². При нулевом трафике верни None. Списки одинаковой длины.",
    "hint": "Ожидание каждой группы равно общему размеру, умноженному на её долю.",
    "starter": "def srm(counts, shares):\n    pass",
    "solution": "def srm(counts, shares):\n    n = sum(counts)\n    if not n:\n        return None\n    return sum((o-n*p)**2/(n*p) for o,p in zip(counts,shares))",
    "tests": "assert srm([550,450],[.5,.5])==10\nassert srm([20,30,50],[.2,.3,.5])==0\nassert srm([0,0],[.5,.5]) is None"
  },
  {
    "id": "stat-audit",
    "topic": "experiments",
    "title": "Аудит эксперимента поиска",
    "language": "python",
    "kind": "Лабораторная",
    "difficulty": "Продвинутая",
    "prompt": "audit(assignments, contacts). Назначения — список пар (ID, 'A' или 'B'), contacts — список ID. Повтор назначения в ту же группу допустим, конфликт вызывает ValueError. Верни (число A, число B, конверсия B минус A), при пустой группе эффект None. Посторонние ID игнорируй.",
    "hint": "Собери реестр назначений до соединения с контактами.",
    "starter": "def audit(assignments, contacts):\n    pass",
    "solution": "def audit(assignments, contacts):\n    groups = {'A':set(), 'B':set()}\n    for uid, group in assignments:\n        groups[group].add(uid)\n    a,b = groups.values()\n    if a & b:\n        raise ValueError('conflict')\n    hits = set(contacts)\n    effect = len(b & hits)/len(b)-len(a & hits)/len(a) if a and b else None\n    return len(a),len(b),effect",
    "tests": "assert audit([(1,'A'),(2,'A'),(2,'A'),(3,'B')],[1,1,3,7])==(2,1,.5)\nassert audit([(1,'A')],[])==(1,0,None)\nassert audit([(1,'A'),(2,'B')],[1])==(1,1,-1)\ntry:\n    audit([(1,'A'),(1,'B')],[])\nexcept ValueError:\n    pass\nelse:\n    raise AssertionError()"
  },
  {
    "id": "stat-holm",
    "topic": "multiple",
    "title": "Семейство сравнений",
    "language": "python",
    "kind": "Учебная",
    "difficulty": "Базовая",
    "prompt": "holm(ps, alpha). Верни отсортированные исходные индексы с нуля, отклонённые процедурой Холма. Используй ≤.",
    "hint": "После первого превышения останови обход.",
    "starter": "def holm(ps, alpha):\n    pass",
    "solution": "def holm(ps, alpha):\n    result = []\n    for i,j in enumerate(sorted(range(len(ps)),key=ps.__getitem__)):\n        if ps[j] > alpha/(len(ps)-i):\n            break\n        result.append(j)\n    return sorted(result)",
    "tests": "assert holm([.04,.01,.03],.05)==[1]\nassert holm([.01,.04,.02],.05)==[0,1,2]\nassert holm([],.05)==[]"
  },
  {
    "id": "stat-bh",
    "topic": "multiple",
    "title": "Отбор сегментов",
    "language": "python",
    "kind": "Рабочая",
    "difficulty": "Средняя",
    "prompt": "bh(ps, q). Верни отсортированные исходные индексы с нуля по процедуре Бенджамини–Хохберга. Используй ≤.",
    "hint": "Запомни максимальный прошедший ранг, включая в результат весь префикс.",
    "starter": "def bh(ps, q):\n    pass",
    "solution": "def bh(ps, q):\n    order = sorted(range(len(ps)),key=ps.__getitem__)\n    last = 0\n    for i,j in enumerate(order,1):\n        if ps[j] <= i*q/len(ps):\n            last = i\n    return sorted(order[:last])",
    "tests": "assert bh([.04,.01,.03],.05)==[0,1,2]\nassert bh([.8,.03,.03],.05)==[1,2]\nassert bh([.5],.05)==[] and bh([],.05)==[]"
  },
  {
    "id": "stat-theta",
    "topic": "cuped",
    "title": "Обучение коэффициента",
    "language": "python",
    "kind": "Лайвкодинг",
    "difficulty": "Базовая",
    "prompt": "theta(x, y). Для непустых выровненных исторических списков верни коэффициент CUPED. При постоянном x верни 0.",
    "hint": "Одинаковые делители в ковариации и дисперсии сокращаются.",
    "starter": "def theta(x, y):\n    pass",
    "solution": "def theta(x, y):\n    from statistics import mean\n    mx,my = mean(x),mean(y)\n    den = sum((v-mx)**2 for v in x)\n    return sum((a-mx)*(b-my) for a,b in zip(x,y))/den if den else 0",
    "tests": "assert theta([1,2,3],[7,5,3])==-2\nassert theta([7,7],[1,2])==0\nassert theta([2,4],[5,6])==.5"
  },
  {
    "id": "stat-adjust",
    "topic": "cuped",
    "title": "Эффект после CUPED",
    "language": "python",
    "kind": "Лабораторная",
    "difficulty": "Продвинутая",
    "prompt": "adjust(a, b, coef). Каждая группа содержит пары (расход до, расход после). Для заданного исторического коэффициента верни (сырой эффект B−A, скорректированный эффект, SE Уэлча скорректированной разности). Если в группе меньше двух строк, верни None.",
    "hint": "Общий центр сокращается. Для ошибки сначала преобразуй каждого покупателя.",
    "starter": "def adjust(a, b, coef):\n    pass",
    "solution": "def adjust(a, b, coef):\n    from statistics import mean, variance\n    if min(len(a),len(b))<2:\n        return None\n    u,v = [[y-coef*x for x,y in group] for group in (a,b)]\n    raw = mean(y for x,y in b)-mean(y for x,y in a)\n    return raw,mean(v)-mean(u),(variance(u)/len(u)+variance(v)/len(v))**.5",
    "tests": "from math import isclose\na=[(1,2),(3,6)]\nb=[(2,5),(4,9)]\nraw,adj,se=adjust(a,b,1)\nassert (raw,adj)==(3,2) and isclose(se,2**.5)\nassert adjust(a,b,2)==(3,1,0)\nassert adjust([],b,1) is None"
  },
  {
    "id": "stat-ctr",
    "topic": "product",
    "title": "Два определения CTR",
    "language": "python",
    "kind": "Учебная",
    "difficulty": "Базовая",
    "prompt": "ctr(rows). Строки (клики, показы) по пользователям, 0≤клики≤показы. Верни (общий CTR, средний CTR пользователей с показами) или None при отсутствии показов.",
    "hint": "Для первого отношения агрегируй до деления.",
    "starter": "def ctr(rows):\n    pass",
    "solution": "def ctr(rows):\n    from statistics import mean\n    total = sum(n for k,n in rows)\n    if not total:\n        return None\n    return sum(k for k,n in rows)/total, mean(k/n for k,n in rows if n)",
    "tests": "assert ctr([(1,1),(1,9),(0,0)])==(.2,5/9)\nassert ctr([]) is None and ctr([(0,0)]) is None\nassert ctr([(0,2)])==(0,0)"
  },
  {
    "id": "stat-funnel",
    "topic": "product",
    "title": "Воронка контактов",
    "language": "python",
    "kind": "Лабораторная",
    "difficulty": "Продвинутая",
    "prompt": "funnel(events, window). Неупорядоченные тройки (ID, целая минута, событие search, view или chat). Верни тройку численностей уникальных пользователей по этапам. От первого поиска нужны строго возрастающие времена в пределах window минут включительно. Повторный поиск окно не продлевает.",
    "hint": "Храни для каждого ID время входа и первую подходящую карточку.",
    "starter": "def funnel(events, window):\n    pass",
    "solution": "def funnel(events, window):\n    start,view,chat = {},{},set()\n    for uid,t,event in sorted(events,key=lambda row: row[1]):\n        if event=='search':\n            start.setdefault(uid,t)\n        if uid not in start or t-start[uid]>window:\n            continue\n        if event=='view' and t>start[uid]:\n            view.setdefault(uid,t)\n        if event=='chat' and uid in view and t>view[uid]:\n            chat.add(uid)\n    return len(start),len(view),len(chat)",
    "tests": "events=[(1,5,'chat'),(1,0,'view'),(1,1,'search'),(1,2,'view'),(2,1,'search'),(2,6,'search'),(2,7,'view')]\nassert funnel(events,4)==(2,1,1)\nassert funnel(events,3)==(2,1,0)\nassert funnel([(1,1,'search'),(1,1,'view'),(1,2,'chat')],2)==(1,0,0)\nassert funnel([],2)==(0,0,0)"
  },
  {
    "id": "stat-did",
    "topic": "retention",
    "title": "Сравнение регионов",
    "language": "python",
    "kind": "Лайвкодинг",
    "difficulty": "Базовая",
    "prompt": "did(test, control). Каждая пара содержит значения до и после. Верни разность разностей в исходных единицах.",
    "hint": "Вычти изменение контроля из изменения теста.",
    "starter": "def did(test, control):\n    pass",
    "solution": "def did(test, control):\n    return (test[1]-test[0])-(control[1]-control[0])",
    "tests": "assert did((10,16),(8,10))==4\nassert did((1,1),(3,5))==-2\nassert did((5,7),(9,11))==0"
  },
  {
    "id": "stat-cohorts",
    "topic": "retention",
    "title": "Когортный отчёт",
    "language": "python",
    "kind": "Лабораторная",
    "difficulty": "Продвинутая",
    "prompt": "cohorts(first, events, cutoff, day). first — словарь ID → целый день регистрации. events — пары (ID, день активности). cutoff — последний полный день, day положителен. Верни словарь день регистрации → (число зрелых, число вернувшихся ровно на day, доля). Исключи незрелые когорты и посторонние события.",
    "hint": "Строй знаменатель из регистраций и дедуплицируй события.",
    "starter": "def cohorts(first, events, cutoff, day):\n    pass",
    "solution": "def cohorts(first, events, cutoff, day):\n    from collections import Counter\n    active = set(events)\n    sizes,hits = Counter(),Counter()\n    for uid,start in first.items():\n        target = start+day\n        if target<=cutoff:\n            sizes[start] += 1\n            hits[start] += int((uid,target) in active)\n    return {k:(n,hits[k],hits[k]/n) for k,n in sizes.items()}",
    "tests": "first={1:0,2:0,3:1,4:2}\nevents=[(1,7),(1,7),(2,8),(3,9),(8,8)]\nassert cohorts(first,events,8,7)=={0:(2,1,.5),1:(1,0,0)}\nassert cohorts(first,events,6,7)=={}\nassert cohorts(first,[],1,1)=={0:(2,0,0)}"
  }
];
