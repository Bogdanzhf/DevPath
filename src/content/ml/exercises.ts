import type { Exercise } from '../../tasks';
import type { mathLabGuides } from '../math/exercises';

export const mlLabGuides: typeof mathLabGuides = {};

function problem(id: string, topic: string, title: string, kind: Exercise['kind'],
  prompt: string, signature: string, tests: string, hint: string, body: string,
  analysis: string, guide?: typeof mathLabGuides[string]): Exercise {
  if (guide) mlLabGuides[id] = guide;
  const header = 'def ' + signature + ':\n';
  const difficulty = kind === 'Учебная' ? 'Базовая' : guide ? 'Продвинутая' : 'Средняя';
  return { id, topic, title, kind, prompt, tests, hint, analysis, language: 'python', difficulty,
    starter: header + '    pass', solution: header + body.trimEnd().split('\n').map(line => '    ' + line).join('\n') };
}

export const mlExercises: Exercise[] = [
  problem('ml-sellers','ml-foundations','Пересечение продавцов','Лайвкодинг',
    'Верни отсортированный список уникальных целочисленных ID, встречающихся в обоих наборах.',
    'leaks(train, valid)',
    `assert leaks([3,3,2,1],[2,3,3]) == [2,3]
assert leaks([], [0]) == []
assert leaks([10],[1]) == []`,
    'Отдели поиск общих элементов от упорядочивания.',
    'return sorted(set(train).intersection(valid))',
    'При k совпадениях сортировка добавляет O(k log k). Отсутствие пересечений не проверяет утечку из будущего.'),
  problem('ml-cutoff','ml-foundations','Созревшие когорты объявлений','Лабораторная',
    'days — дни публикации в исходном порядке. Верни пару списков индексов. В train идут метки, готовые к cut включительно, в проверку — публикации из [cut, cut+width). Метка готова через horizon суток. horizon и width положительные, иначе ValueError.',
    'cohorts(days, cut, horizon, width)',
    `assert cohorts([10,3,4,9,13,12,3],10,7,3)==([1,6],[0,5])
assert cohorts([],0,1,1)==([],[])
assert cohorts([-1,0,1],0,1,1)==([0],[1])
for h,w in [(0,2),(2,-1)]:
    try: cohorts([],1,h,w)
    except ValueError: pass
    else: raise AssertionError('Проверь размеры окон')`,
    'Для обучения сравни день готовности метки с датой отсечения.',
    `if min(horizon, width) <= 0:
    raise ValueError('Окно должно быть положительным')
train = [i for i,d in enumerate(days) if d+horizon <= cut]
valid = [i for i,d in enumerate(days) if cut <= d < cut+width]
return train, valid`,
    'Срез занимает O(n). Данные между границами исключены намеренно. Метрики проверки рассчитывают позже, после созревания её меток.',
    {minutes:50,context:'Команда ежедневно переобучает модель семидневного отклика. Незрелые публикации ошибочно считали отказами.',
      stages:['Нарисуй две границы и разрыв между ними.','Проверь точные совпадения с границами.','Сдвинь дату и проследи судьбу одного объявления.'],
      acceptance:['Порядок строк не меняется.','Незрелые строки исключены.','Пустые окна и неверные параметры обработаны.'],
      sample:'cohorts([2,3,9,10,12],10,7,2) → ([0,1],[3])'}),
  problem('ml-slope','regression','Прямая через облако точек','Учебная',
    'Для непустых равных по длине списков x и y верни пару (наклон, свободный член) линейной регрессии. Если все x одинаковы, выбери наклон 0.',
    'line(x, y)',
    `import numpy as np
assert np.allclose(line([1,2,3],[2,3,7]),(2.5,-1))
assert np.allclose(line([2,2],[5,7]),(0,6))
assert np.allclose(line([9],[1]),(0,1))
assert np.allclose(line([1,2,5],[2,0,-6]),(-2,4))`,
    'Отцентрируй оба вектора. После расчёта наклона восстанови свободный член.',
    `a, b = sum(x)/len(x), sum(y)/len(y)
den = sum((v-a)**2 for v in x)
w = sum((v-a)*(t-b) for v,t in zip(x,y))/den if min(x)!=max(x) else 0
return w, b-w*a`,
    'При постоянном x данные определяют только постоянный прогноз. Фиксируем одну из допустимых пар.'),
  problem('ml-ridge','regression','Устойчивая оценка цены','Рабочая',
    'Обучи sklearn Ridge с указанным alpha и свободным членом на матрице X и векторе y. Верни список прогнозов на new. Пустой пакет верни как [].',
    'predict_price(X, y, new, alpha)',
    `import numpy as np
assert np.allclose(predict_price([[-1],[0],[1]],[-1,1,3],[[2],[0]],2),[3,1])
assert predict_price([[1]],[1],[],1)==[]
assert np.allclose(predict_price([[0,0],[1,1]],[0,2],[[1,1]],1),[1.5])`,
    'Параметр модели передают до fit, прогноз получают через predict.',
    `from sklearn.linear_model import Ridge
if not len(new):
    return []
return Ridge(alpha=alpha).fit(X,y).predict(new).tolist()`,
    'Два одинаковых признака дают вырожденную задачу без штрафа. При положительном alpha прогноз определён.'),
  problem('ml-logloss','classification','Устойчивая потеря по логитам','Лайвкодинг',
    'Верни средний бинарный log loss для непустых списков логитов z и меток y одной длины. Нужна устойчивость до ±1000. Используй натуральный логарифм.',
    'loss(z, y)',
    `import math
assert math.isclose(loss([0],[1]),math.log(2))
assert math.isclose(loss([-1000,1000,1000],[1,0,1]),2000/3)
assert math.isclose(loss([-2,2],[0,1]),math.log1p(math.exp(-2)))`,
    'Используй logaddexp(0, z) вместо прямого логарифма сигмоиды.',
    `import numpy as np
a = np.asarray(z, dtype=float)
return float(np.mean(np.logaddexp(0,a)-a*y))`,
    'Разность log(1+exp(z)) − yz не требует вычислять округлённую вероятность.'),
  problem('ml-positive','classification','Нужная колонка вероятностей','Рабочая',
    'Прими обученную модель с classes_ и predict_proba. Верни список вероятностей метки label для X. При неизвестной метке подними ValueError.',
    'probabilities(model, X, label)',
    `from sklearn.linear_model import LogisticRegression
import numpy as np
X = [[0],[1],[2]]
m = LogisticRegression().fit(X,['bad','ok','ok'])
for j,label in enumerate(m.classes_):
    assert np.allclose(probabilities(m,X,label),m.predict_proba(X)[:,j])
try: probabilities(m,X,'unknown')
except ValueError: pass
else: raise AssertionError('Неизвестный класс')`,
    'Уточни порядок меток до обращения к матрице.',
    `index = list(model.classes_).index(label)
return model.predict_proba(X)[:,index].tolist()`,
    'Алфавитный порядок строк не связан с бизнес-смыслом положительного класса.'),
  problem('ml-auc','metrics','ROC-AUC с ничьими','Лайвкодинг',
    'Для равных по длине списков меток 0/1 и конечных баллов верни ROC-AUC без sklearn. При отсутствии хотя бы одного класса верни None. Целевая сложность O(n log n).',
    'auc(y, scores)',
    `import math
assert auc([],[]) is None and auc([1],[0]) is None and auc([0],[1]) is None
assert auc([1,0],[4,4])==.5
assert auc([1,0,1,0],[9,8,8,1])==.875
assert auc([0,1],[9,1])==0
assert math.isclose(auc([0,0,1,1,1],[1,1,1,2,3]),5/6)`,
    'Сгруппируй равные баллы при обходе по возрастанию. Сколько отрицательных уже позади?',
    `from itertools import groupby
neg = pos = wins = 0
for _, group in groupby(sorted(zip(scores,y)), key=lambda row: row[0]):
    labels = [v for _,v in group]
    p = sum(labels)
    n = len(labels)-p
    wins += p*(neg+n/2)
    neg += n
    pos += p
return wins/(pos*neg) if pos*neg else None`,
    'Каждый положительный выигрывает у всех отрицательных с меньшим баллом и получает половину за равные.'),
  problem('ml-ap','metrics','Средняя точность выдачи сигналов','Рабочая',
    'Для пары списков y (0/1) и scores вычисли AP без sklearn. Включай все одинаковые баллы одновременно. Если положительных нет, верни 0.',
    'average_precision(y, scores)',
    `import math
assert average_precision([],[])==0
assert average_precision([0,0],[1,2])==0
assert average_precision([1,0],[1,1])==.5
assert math.isclose(average_precision([1,0,1,0],[9,8,8,1]),5/6)
assert average_precision([0,1],[0,1])==1`,
    'Умножай прирост полноты на точность после добавления целой группы.',
    `from itertools import groupby
total = sum(y)
seen = hits = 0
area = 0.
for _,group in groupby(sorted(zip(scores,y), reverse=True), key=lambda r:r[0]):
    labels = [v for _,v in group]
    inc = sum(labels)
    seen += len(labels)
    hits += inc
    area += inc * hits / seen
return area/total if total else 0.`,
    'Деление на общее число положительных превращает число новых попаданий в прирост recall.'),
  problem('ml-brier','calibration','Ошибка вероятностей','Учебная',
    'Верни бинарный Brier score для непустых списков меток и вероятностей одинаковой длины. Вероятности вне [0,1] или NaN отклоняй через ValueError.',
    'brier(y, p)',
    `import math
assert math.isclose(brier([0,1],[.2,.6]),.1)
assert brier([0,1],[0,1])==0
for bad in [-.1,1.1,float('nan')]:
    try: brier([1],[bad])
    except ValueError: pass
    else: raise AssertionError('Недопустимый прогноз')`,
    'Проверь принадлежность интервалу до вычисления квадратов.',
    `if not all(0 <= v <= 1 for v in p):
    raise ValueError('Вероятность')
return sum((a-b)**2 for a,b in zip(y,p))/len(y)`,
    'Прогноз 0,5 для всех объектов всегда даёт 0,25. Оценка зависит от исходной доли класса.'),
  problem('ml-policy','calibration','Порог при лимите модерации','Лабораторная',
    'Для пары списков меток 0/1 и баллов выбери порог из уникальных баллов. Правило score >= порог. Можно не проверять ничего (порог None). Очередь не длиннее limit. Минимизируй 2 × FP + 8 × FN, затем длину очереди. Верни (порог, стоимость). limit неотрицателен.',
    'policy(y, scores, limit)',
    `assert policy([1,0,1],[9,8,8],2)==(9,8)
assert policy([1,0,1],[9,8,8],3)==(8,2)
assert policy([0,0],[1,2],2)==(None,0)
assert policy([1],[1],0)==(None,8)
assert policy([],[],4)==(None,0)
assert policy([0,0,0,0,1],[9,8,7,6,5],5)==(None,8)`,
    'Начни со стоимости пропуска всех нарушений. Двигайся по группам от больших баллов к меньшим.',
    `from itertools import groupby
cost = 8*sum(y)
best = (None,cost)
size = 0
for t,rows in groupby(sorted(zip(scores,y), reverse=True), key=lambda r:r[0]):
    for _,label in rows:
        size += 1
        cost += -8 if label else 2
    if size > limit:
        break
    if cost < best[1]:
        best = t,cost
return best`,
    'При равенстве затрат прежняя очередь короче. Сортировка доминирует по времени.',
    {minutes:65,context:'Валидация содержит баллы и решения модераторов. Единый порог исключает частичную обработку ничьих.',
      stages:['Проверь политику без тревог.','Посчитай стоимость по группам.','Сравни соседние значения лимита и опиши скачок.'],
      acceptance:['Лимит не нарушен.','Равные баллы включаются вместе.','Пустая очередь участвует в сравнении.'],
      sample:'policy([1,0,1],[9,8,8],2) → (9,8)'}),
  problem('ml-knn','neighbors-svm','Ближайшие объявления','Лайвкодинг',
    'Верни до k индексов ближайших векторов points к q по евклидову расстоянию в порядке близости. Размерности совпадают, k >= 0. При равенстве первым идёт меньший индекс.',
    'nearest(points, q, k)',
    `assert nearest([[3,4],[1,1],[0,2],[1,1]],[0,0],3)==[1,3,2]
assert nearest([],[],2)==[]
assert nearest([[1],[5]],[4],5)==[1,0]
assert nearest([[1]],[1],0)==[]
assert nearest([[0,3],[2,2]],[0,0],1)==[1]`,
    'Квадраты расстояний дают тот же порядок.',
    `def distance(i):
    return sum((a-b)**2 for a,b in zip(points[i],q))
return sorted(range(len(points)), key=distance)[:k]`,
    'Стабильная сортировка сохраняет индекс при равенстве. Для малого k можно поддерживать кучу.'),
  problem('ml-margin','neighbors-svm','Нарушители зазора','Рабочая',
    'Верни список индексов, где hinge loss строго положительна, и сумму потерь без C. Метки −1 или 1, списки одной длины.',
    'margin(y, scores)',
    `assert margin([-1,1,1],[-1,0,-1])==([1,2],3)
assert margin([],[])==([],0)
assert margin([-1,1],[-.5,2])==([0],.5)`,
    'Проверь знак произведения, затем расстояние до единицы.',
    `losses = [max(0,1-a*b) for a,b in zip(y,scores)]
return [i for i,v in enumerate(losses) if v>0], sum(losses)`,
    'Верная сторона границы не гарантирует нулевую потерю.'),
  problem('ml-gini','trees','Выигрыш от разбиения','Учебная',
    'Верни уменьшение Джини при разбиении бинарных меток на непустые left и right. Пустую ветвь отклони через ValueError.',
    'gain(left, right)',
    `import math
assert math.isclose(gain([1,1],[1,0,0,0]),.25)
assert gain([1,0],[1,0])==0
assert gain([1],[0])==.5
try: gain([1],[])
except ValueError: pass
else: raise AssertionError('Пустой лист')`,
    'Взвесь дочерние неоднородности по числу строк.',
    `def g(a):
    p = sum(a)/len(a)
    return 2*p*(1-p)
if not left or not right:
    raise ValueError('Пустой лист')
return g(left+right)-(len(left)*g(left)+len(right)*g(right))/(len(left)+len(right))`,
    'Вклад узла при выборе разреза учитывает долю объектов, которые через него проходят.'),
  problem('ml-oob','trees','Честные голоса деревьев','Рабочая',
    'Для n строк дан список пар (индексы бутстрэпа, прогнозы для всех n строк). Для каждой строки верни среднее только по деревьям, не видевшим её. Если таких нет, оставь None.',
    'oob(n, trees)',
    `assert oob(3,[([0,0,1],[5,4,2]),([0,0,0],[6,1,4])])==[None,1,3]
assert oob(2,[])==[None,None]
assert oob(2,[([1,1],[0,5])])==[0,None]`,
    'Вхождение в бутстрэп проверяй через множество.',
    `sums, counts = [0.]*n, [0]*n
for ids, preds in trees:
    seen = set(ids)
    for i, pred in enumerate(preds):
        if i not in seen:
            sums[i] += pred
            counts[i] += 1
return [v/c if c else None for v,c in zip(sums,counts)]`,
    'Ноль — возможный прогноз. Он не должен обозначать отсутствие оценок.'),
  problem('ml-leaf','boosting','Поправка в листе','Учебная',
    'По спискам градиентов g и вторых производных h вычисли вес листа с L2-штрафом lam и умножь его на eta. При неположительном знаменателе подними ValueError.',
    'leaf(g, h, lam, eta)',
    `assert leaf([-4,-2],[1,1],1,.5)==1
assert leaf([4],[1],1,1)==-2
try: leaf([1],[0],0,1)
except ValueError: pass
else: raise AssertionError('Нулевой знаменатель')`,
    'Минимизируй квадратичное приближение функции потерь.',
    `den = sum(h)+lam
if den <= 0:
    raise ValueError('Кривизна')
return -eta*sum(g)/den`,
    'Положительный градиент требует отрицательного шага. Штраф добавляется один раз на лист.'),
  problem('ml-stop','boosting','Лучшая итерация ансамбля','Лабораторная',
    'Дан непустой поток значений ошибки validation, patience — целое число от 1. Остановись после patience подряд шагов без строгого улучшения. Верни номера лучшего и последнего просмотренного шагов с единицы. Не читай поток после остановки.',
    'stop(losses, patience)',
    `assert stop([4,3,3,2,2,2,1],2)==(4,6)
assert stop([1],3)==(1,1)
def stream():
    yield from [2,2]
    raise AssertionError('Лишнее чтение')
assert stop(stream(),1)==(1,2)
assert stop([4,2,3,1],2)==(4,4)`,
    'Запомни номер лучшего шага и сравни его с текущим.',
    `best = float('inf')
best_step = 0
for step, value in enumerate(losses,1):
    if value < best:
        best, best_step = value, step
    if step-best_step >= patience:
        break
return best_step, step`,
    'Храним O(1) чисел. В рабочем обучении дополнительно сохрани состояние лучшей модели.',
    {minutes:45,context:'Сервис обучения получает ошибку после каждого раунда бустинга. Нельзя запускать новый дорогой раунд после сигнала остановки.',
      stages:['Зафиксируй нумерацию и обработку равенства.','Проверь сброс терпения после нового минимума.','Протестируй одноразовый генератор.'],
      acceptance:['Нумерация с единицы.','Лишние шаги не вычисляются.','Лучший и последний раунды различаются.'],
      sample:'stop([3,1,2,2,0],2) → (2,4)'}),
  problem('ml-centers','unsupervised','Обновление центров','Учебная',
    'Выполни один шаг KMeans на прямой для списка x и непустого списка центров. Ничья уходит первому центру. Пустой кластер сохраняет прежний центр. Верни список новых центров.',
    'step(x, centers)',
    `assert step([0,2,10],[0,10])==[1,10]
assert step([1,3],[0,2,50])==[1,3,50]
assert step([], [3])==[3]
assert step([3,5,6],[0,8])==[3,5.5]`,
    'Сначала распредели все точки относительно старых центров.',
    `groups = [[] for _ in centers]
for v in x:
    i = min(range(len(centers)),key=lambda i:abs(v-centers[i]))
    groups[i].append(v)
return [sum(g)/len(g) if g else c for g,c in zip(groups,centers)]`,
    'Пересчёт центра после каждой точки изменил бы алгоритм и сделал бы результат зависимым от порядка.'),
  problem('ml-segments','unsupervised','Аудит сегментации','Рабочая',
    'Для матрицы X и меток labels исключи шум −1. Верни (число исключённых, средний силуэт оставшихся по sklearn). Если число кластеров вне диапазона от 2 до n−1 для оставшихся n точек, верни None во втором поле.',
    'audit(X, labels)',
    `import math
assert audit([[0],[1]],[-1,-1])==(2,None)
assert audit([[0],[1]],[1,2])==(0,None)
assert audit([[0],[1]],[1,1])==(0,None)
n,s=audit([[0],[0],[5],[5],[99]],[1,1,2,2,-1])
assert n==1 and math.isclose(s,1)`,
    'Примени одну маску и к признакам, и к меткам.',
    `import numpy as np
from sklearn.metrics import silhouette_score
keep = np.asarray(labels) != -1
y = np.asarray(labels)[keep]
s = silhouette_score(np.asarray(X)[keep],y) if 1<len(set(y))<len(y) else None
return int(sum(~keep)), s`,
    'Высокий силуэт при большом числе исключённых объектов требует пересмотра покрытия.'),
  problem('ml-schema','pipeline','Контракт входных полей','Рабочая',
    'Для списка словарей и упорядоченных имён полей верни матрицу значений строго в этом порядке. Не включай лишние поля. Отличай явное None от пропущенного ключа, для которого нужен KeyError.',
    'matrix(rows, fields)',
    `assert matrix([{'b':2,'y':9,'a':None}],['a','b'])==[[None,2]]
assert matrix([],['a'])==[]
try: matrix([{}],['a'])
except KeyError: pass
else: raise AssertionError('Обязательное поле')`,
    'Явно перечисли разрешённые столбцы.',
    'return [[row[key] for key in fields] for row in rows]',
    'Белый список защищает от случайного попадания целевого столбца в признаки.'),
  problem('ml-pricing','pipeline','Цена объявления без утечки','Лабораторная',
    'Верни обученный sklearn Pipeline для DataFrame X и цели y. По area заполни NaN медианой и примени StandardScaler. По city сделай OneHotEncoder(handle_unknown="ignore") без удаления категорий. Другие поля отбрось. Заверши Ridge(alpha=1).',
    'pricing(X, y)',
    `import numpy as np
import pandas as pd
from sklearn.pipeline import Pipeline
from sklearn.linear_model import Ridge
X=pd.DataFrame({'area':[20.,40.,None,60.], 'city':['A','B','B','A'], 'future':[2,4,5,6]})
m=pricing(X,[2,4,5,6])
assert isinstance(m,Pipeline) and isinstance(m[-1],Ridge) and m[-1].alpha==1
new=pd.DataFrame({'city':['C','B'], 'area':[None,60.]})
assert np.allclose(m[:-1].transform(new),[[0,0,0],[2**.5,0,1]])
assert np.allclose(m.predict(new)[:1],m.predict(new.iloc[:1]))
X2=pd.DataFrame({'city':['Y','X','X','Y'], 'area':[1.,None,2.,9.]})
b=pricing(X2,[1,2,3,4])
assert np.allclose(b[:-1].transform(X2)[:,0],np.array([-2.5,-1.5,-1.5,5.5])/np.std([1,2,2,9]))`,
    'Внутри ColumnTransformer нужны две ветви. Для чисел удобно использовать make_pipeline.',
    `from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.pipeline import make_pipeline
from sklearn.linear_model import Ridge
num = make_pipeline(SimpleImputer(strategy='median'), StandardScaler())
prep = ColumnTransformer([
    ('area',num,['area']),
    ('city',OneHotEncoder(handle_unknown='ignore'),['city'])
])
return make_pipeline(prep,Ridge(alpha=1)).fit(X,y)`,
    'У неизвестного города блок индикаторов нулевой. Модель не должна запрашивать технические поля, отсутствующие в новом пакете.',
    {minutes:80,context:'В обучающей выгрузке присутствует будущая цена. В новом городе нет истории, а часть записей приходит без площади.',
      stages:['Ограничь список входов.','Обучи преобразования и регрессию одной операцией.','Сопоставь одиночный и пакетный прогноз.'],
      acceptance:['Служебные поля исключены.','Статистики рассчитаны только на train.','Город C не приводит к сбою.'],
      sample:"X = pd.DataFrame({'area':[20.,40.,None,60.], 'city':['A','B','B','A']})\n# Для (None, C) после преобразования ожидается [0,0,0]."}),
  problem('ml-paired','model-selection','Сравнение двух прогнозов','Рабочая',
    'Даны три непустых списка одинаковой длины. Верни среднюю разницу абсолютных ошибок (кандидат минус текущая модель) и число строк со строгим улучшением.',
    'compare(y, old, new)',
    `assert compare([0,5],[2,2],[0,8])==(-1,1)
assert compare([2],[1],[3])==(0,0)
assert compare([3,5],[3,5],[4,2])==(2,0)`,
    'Считай разницу после взятия модулей.',
    `diff = [abs(c-y0)-abs(b-y0) for y0,b,c in zip(y,old,new)]
return sum(diff)/len(diff), sum(d<0 for d in diff)`,
    'Среднее улучшение и доля побед различаются. Одна крупная ошибка может изменить знак среднего.'),
  problem('ml-oof','model-selection','Прогнозы для стекинга','Лабораторная',
    'Даны n и блоки пар (индексы проверки, прогнозы), оба компонента — списки. Верни список OOF в исходном порядке. Для пропуска, повтора, индекса вне 0..n−1 или разной длины списков подними ValueError. Прогнозы числовые.',
    'assemble(n, folds)',
    `assert assemble(3,[([2,0],[.5,0]),([1],[.3])])==[0,.3,.5]
assert assemble(0,[])==[]
for bad in [[([0],[5])],[([0,0],[1,1])],[([0,1],[1])],[([0,-1],[0,0])],[([0,2],[2,3])],[([0,1],[1,2]),([0],[0])]]:
    try: assemble(2,bad)
    except ValueError: pass
    else: raise AssertionError(bad)`,
    'Отсутствие прогноза обозначь через None. Проверь отрицательные индексы явно.',
    `result = [None]*n
for idx, pred in folds:
    for i, v in zip(idx,pred,strict=True):
        if not 0<=i<n or result[i] is not None:
            raise ValueError('Индекс')
        result[i] = v
if None in result:
    raise ValueError('Нет прогноза')
return result`,
    'Полнота покрытия не гарантирует честность обучения. Раздельно проверь отсутствие объектов проверки в train.',
    {minutes:50,context:'Параллельные запуски проверки закончились в разное время. Простая конкатенация перемешала объекты.',
      stages:['Создай буфер на n строк.','Восстанови позиции и проверь уникальность.','Смоделируй неполный отчёт и повторную отправку.'],
      acceptance:['Допустим нулевой прогноз.','Любая потеря строки обнаруживается.','Порядок блоков не влияет на результат.'],
      sample:'assemble(2,[([1],[4]),([0],[8])]) → [8,4]'}),
  problem('ml-mrr','ml-ranking','Первое попадание','Лайвкодинг',
    'Для списка выдач из меток 0/1 верни MRR. При отсутствии попаданий вклад запроса равен 0. Для пустого набора запросов верни 0.',
    'mrr(lists)',
    `assert mrr([[0,1,1],[],[1,0]])==.5
assert mrr([])==0
assert mrr([[0],[0,1]])==.25`,
    'Начни enumerate с единицы и остановись на первой положительной метке.',
    `def rr(row):
    return next((1/i for i,v in enumerate(row,1) if v),0)
return sum(rr(row) for row in lists)/len(lists) if lists else 0`,
    'Пустые запросы участвуют в знаменателе. Их удаление изменило бы смысл показателя.'),
  problem('ml-ndcg','ml-ranking','Проверка выдачи маркетплейса','Лабораторная',
    'Строки (query_id, item_id, score, relevance) имеют уникальные пары целочисленных ID и неотрицательные оценки релевантности. Верни среднюю NDCG@k по запросам с линейным выигрышем и скидкой 1/log2(rank+1). При равном score меньший item_id идёт первым. Нулевой идеал даёт 0. Пустой вход даёт 0. При k < 1 подними ValueError.',
    'ranking(rows, k)',
    `import math
rows=[(2,8,7,0),(1,4,8,3),(1,1,9,0),(1,2,8,1)]
assert ranking(rows,1)==0
assert math.isclose(ranking(rows,2),1/math.log2(3)/(3+1/math.log2(3))/2)
assert math.isclose(ranking(rows[::-1],2),ranking(rows,2))
assert ranking([],3)==0 and ranking([(1,5,0,2)],9)==1
assert ranking([(2,1,1,1),(2,2,1,3)],1)==1/3
try: ranking([],0)
except ValueError: pass
else: raise AssertionError('Некорректный k')`,
    'Группируй по запросу. Идеальную выдачу для каждого запроса строй из всех его кандидатов.',
    `from collections import defaultdict
from math import log2
if k<1:
    raise ValueError('k')
groups = defaultdict(list)
for q,item,score,rel in rows:
    groups[q].append((-score,item,rel))
def dcg(gains):
    return sum(v/log2(i+2) for i,v in enumerate(gains[:k]))
total = 0.
for group in groups.values():
    actual = [v for _,_,v in sorted(group)]
    ideal = dcg(sorted(actual,reverse=True))
    if ideal:
        total += dcg(actual)/ideal
return total/len(groups) if groups else 0.`,
    'Временная сложность ограничена O(n log n). Обработка ничьих отличается от усреднения в sklearn. Запрос с нулевым идеалом остаётся в знаменателе.',
    {minutes:90,context:'Две команды получили разные метрики на одной выгрузке. Нужно воспроизвести реальный порядок и договориться о пустом идеале.',
      stages:['Восстанови группы независимо от порядка записей.','Сравни выдачу и идеальный порядок на одном запросе вручную.','Добавь ничьи, короткие группы и запрос без релевантных позиций.'],
      acceptance:['Верхние k вычислены внутри запроса.','Расчёт стабилен при перемешивании.','Каждый запрос имеет одинаковый вес.'],
      sample:'ranking([(4,1,.8,1),(4,2,.8,3)],1) → 1/3'}),
  problem('ml-mix','ml-monitoring','Сравнение состава трафика','Рабочая',
    'Даны словари средних ошибок по сегментам и контрольных численностей. Верни среднюю ошибку с контрольными весами. Для отсутствующего сегмента с положительным весом нужен KeyError. Веса неотрицательны, при их нулевой сумме верни None.',
    'adjusted(errors, counts)',
    `assert adjusted({'a':2,'b':8},{'a':9,'b':1})==2.6
assert adjusted({}, {}) is None
assert adjusted({'a':2},{'a':1,'b':0})==2
try: adjusted({}, {'x':2})
except KeyError: pass
else: raise AssertionError('Нет среза')`,
    'Игнорируй сегменты только при нулевом весе.',
    `n = sum(counts.values())
return sum(errors[k]*v for k,v in counts.items() if v)/n if n else None`,
    'Общие веса помогают сравнивать качество внутри групп при изменении структуры трафика.'),
  problem('ml-lag','ml-monitoring','Отчёт с задержкой разметки','Рабочая',
    'Каждая строка — (день решения, вероятность, метка 0/1 либо None). Включи только решения возрастом не менее lag на день today. Верни (число созревших, число размеченных среди них, Brier по этим размеченным либо None).',
    'delayed(rows, today, lag)',
    `assert delayed([(0,.5,1),(1,.5,None),(2,0,0)],8,7)==(2,1,.25)
assert delayed([],8,7)==(0,0,None)
assert delayed([(1,.8,None)],8,7)==(1,0,None)
assert delayed([(0,0,0),(0,1,1)],5,2)==(2,2,0)`,
    'Метка 0 — полноценное наблюдение. Раздели возраст и факт наличия метки.',
    `ready = [(p,y) for day,p,y in rows if today-day >= lag]
errors = [(p-y)**2 for p,y in ready if y is not None]
return len(ready), len(errors), sum(errors)/len(errors) if errors else None`,
    'Покрытие метками нужно для диагностики смещения. Хорошая ошибка на размеченных строках не гарантирует качества на пропусках.'),
];
