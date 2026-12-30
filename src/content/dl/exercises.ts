import type { Exercise } from '../../tasks';
import type { mathLabGuides } from '../math/exercises';

type Guide = typeof mathLabGuides[string];
export const dlLabGuides: Record<string,Guide> = {};

function task(id:string, topic:string, title:string, kind:Exercise['kind'], signature:string,
  prompt:string, hint:string, tests:string, body:string, analysis:string, guide?:Guide, local=false): Exercise {
  const start = 'def '+signature+':\n';
  if (guide) dlLabGuides[id] = guide;
  return { id, topic, title, kind, prompt, tests, hint, analysis, language:'python',
    difficulty: guide ? 'Продвинутая' : kind==='Учебная' ? 'Базовая' : 'Средняя',
    starter: start+'    pass', solution: start+body.split('\n').map(line=>'    '+line).join('\n'),
    ...(local ? {environment:'native', profile:'dl'} as const : {}) };
}

export const dlExercises: Exercise[] = [
  task('dl-params','neural','Смета полносвязной сети','Учебная','parameters(widths)',
    'Список содержит ширину входа и следующих слоёв. Верни число обучаемых весов и смещений. Без переходов верни 0.',
    'Каждый выход имеет отдельное смещение.',
    `assert parameters([3,5,2])==32
assert parameters([5])==0 and parameters([])==0
assert parameters([1,1,1])==4`,
    'return sum((a+1)*b for a,b in zip(widths,widths[1:]))',
    'Сумма по переходам не зависит от числа объектов в пакете.'),
  task('dl-backward','neural','Обратный проход ReLU','Лайвкодинг','grad(x,w,b,y)',
    'Для скаляров и потери (ReLU(wx+b)−y)²/2 верни производные (по w, по b). В нуле принимай производную ReLU за 0.',
    'Сначала вычисли вклад ошибки в производную по сумме.',
    `assert grad(2,3,-1,4)==(2,1)
assert grad(1,1,-1,9)==(0,0)
assert grad(3,-1,0,7)==(0,0)
assert grad(-2,-2,1,8)==(6,-3)`,
    `z=w*x+b
g=z-y if z>0 else 0
return g*x,g`,
    'Производная по смещению равна локальному сигналу, по весу дополнительно умножается на вход.'),
  task('dl-epoch','training','Отчёт за эпоху','Рабочая','epoch(batches)',
    'Даны пары (средняя потеря, число учитываемых токенов). Пропусти пакеты с нулевым числом токенов, верни среднюю по токенам или None при отсутствии данных.',
    'Восстанови сумму потерь каждого пакета.',
    `assert epoch([(1,8),(6,2)])==2
assert epoch([]) is None and epoch([(9,0)]) is None
assert epoch([(float('nan'),0),(0,1)])==0`,
    `total=count=0
for loss,n in batches:
    if n:
        total+=loss*n
        count+=n
return total/count if count else None`,
    'Пустые пакеты пропускай до умножения. NaN, умноженный на ноль, остаётся NaN.'),
  task('dl-clip','training','Общее ограничение градиента','Лайвкодинг','clip(g, limit)',
    'Для непустого вектора чисел и положительного limit верни список с той же направленностью и нормой L2 не выше limit. Короткий вектор оставь без изменений.',
    'Вычисли общий множитель, не обрезай координаты независимо.',
    `import numpy as np
assert np.allclose(clip([3,-4],2),[1.2,-1.6])
assert clip([0,0],1)==[0,0]
assert clip([1,-1],5)==[1,-1]`,
    `from math import hypot
factor=limit/max(limit,hypot(*g))
return [v*factor for v in g]`,
    'Один коэффициент сохраняет направление и не делит на ноль для нулевого вектора.'),
  task('dl-train','training','Шаг обучения классификатора PyTorch','Лабораторная','train_step(model, opt, x, y)',
    'Переключи модель в обучение. Обнули старые градиенты. По логитам и целочисленным меткам вычисли среднюю кросс-энтропию, выполни один шаг оптимизатора и верни float потери до обновления.',
    'Убедись, что softmax не применяется дважды.',
    `import torch, math
from torch import nn
torch.set_num_threads(1)
m=nn.Linear(1,2,bias=False)
nn.init.zeros_(m.weight)
m.weight.grad=torch.ones_like(m.weight)
opt=torch.optim.SGD(m.parameters(),lr=.2)
m.eval()
v=train_step(m,opt,torch.tensor([[2.],[0.]]),torch.tensor([1,0]))
assert type(v) is float and math.isclose(v,math.log(2),rel_tol=1e-5)
assert m.training and torch.allclose(m.weight,torch.tensor([[-.1],[.1]]))
z=train_step(m,opt,torch.tensor([[2.]]),torch.tensor([1]))
assert z<v and math.isclose(z,math.log1p(math.exp(-.4)),rel_tol=1e-5)
assert math.isclose(m.weight[1,0].item(),.1+.4/(1+math.exp(.4)),rel_tol=1e-5)`,
    `from torch.nn.functional import cross_entropy
model.train()
opt.zero_grad(set_to_none=True)
loss=cross_entropy(model(x),y)
loss.backward()
opt.step()
return loss.item()`,
    'При нулевых весах вероятности одинаковы. Первый градиент по двум строкам равен (0,5; −0,5), что задаёт ожидаемый шаг.',
    {minutes:65,context:'Повторный запуск обучения после валидации меняет результат из-за старых градиентов.',
      stages:['Проверь форму выхода и тип меток.','Посчитай первый шаг вручную.','Сопоставь два последовательных шага.'],
      acceptance:['Модель вернулась в train.','Градиенты прошлого шага исключены.','Возвращено число без графа.'],
      sample:'Два нулевых логита → средняя потеря ln(2).'},true),
  task('dl-dense','keras','Перенос весов Dense','Учебная','dense(x,kernel,bias)',
    'Вход x и ядро заданы вложенными списками в соглашении Keras. Верни двумерный список выходов линейного Dense со смещением без активации.',
    'Форма ядра — (входы, выходы).',
    `assert dense([[1,2]],[[1,2,3],[2,1,0]],[1,0,-1])==[[6,4,2]]
assert dense([[1],[0]],[[2]],[3])==[[5],[3]]`,
    `import numpy as np
return (np.asarray(x) @ np.asarray(kernel) + bias).tolist()`,
    'Даже пакет размера один сохраняет первую ось. При переносе в Linear транспонируется ядро.'),
  task('dl-onehot','keras','Кодирование классов','Рабочая','encode(ids, width)',
    'По целым индексам классов и положительной ширине верни список one-hot строк. Отклоняй индексы вне диапазона через ValueError.',
    'Отрицательные индексы Python считает с конца, поэтому проверь их явно.',
    `assert encode([1,0],3)==[[0,1,0],[1,0,0]]
assert encode([],2)==[]
for v in [-1,3]:
    try: encode([v],3)
    except ValueError: pass
    else: raise AssertionError(v)`,
    `if any(not 0<=v<width for v in ids):
    raise ValueError('Класс')
return [[int(i==v) for i in range(width)] for v in ids]`,
    'Ширина задана единым словарём, даже если некоторые классы отсутствуют в пакете.'),
  task('dl-keras','keras','Две ветви модели Keras','Лабораторная','build_model()',
    'Выбери Keras с платформой torch до импорта keras. Верни модель с двумя входами ширины 2 и 1 в этом порядке. Соедини их и добавь один линейный Dense на 2 логита со смещением. Компиляция не нужна.',
    'Используй функциональный API. Каждый вход создаётся через keras.Input.',
    `import numpy as np
m=build_model()
import keras
assert keras.backend.backend()=='torch'
assert m.count_params()==8
m.set_weights([np.array([[1.,0.],[0.,1.],[2.,-2.]]),np.array([.5,.5])])
a=np.array([[1.,2.],[0.,1.]],dtype='float32')
b=np.array([[1.],[2.]],dtype='float32')
assert np.allclose(m.predict([a,b],verbose=0),[[3.5,.5],[4.5,-2.5]])`,
    `import os
os.environ['KERAS_BACKEND']='torch'
import keras
a=keras.Input(shape=(2,))
b=keras.Input(shape=(1,))
x=keras.layers.Concatenate()([a,b])
return keras.Model([a,b],keras.layers.Dense(2)(x))`,
    'Подстановка известных весов проверяет порядок ветвей и отсутствие лишнего softmax.',
    {minutes:55,context:'Сервис передаёт числовые признаки и отдельный показатель качества текста.',
      stages:['Опиши входы без оси пакета.','Собери граф из двух ветвей.','Убедись, что отрицательные логиты сохраняются.'],
      acceptance:['Получено восемь параметров.','Оси входов согласованы.','Выход содержит сырые баллы.'],
      sample:'Формы (2, 2) и (2, 1) → логиты (2, 2).'},true),
  task('dl-terms','nlp','Частота документов','Учебная','df(docs)',
    'Каждый документ — список готовых токенов. Верни словарь числа документов, содержащих каждый токен.',
    'Повторы удаляй внутри одного документа.',
    `assert df([['кот','кот'],['кот','код'],[]])=={'кот':2,'код':1}
assert df([])=={}
assert df([['А','а']])=={'А':1,'а':1}`,
    `from collections import Counter
return dict(Counter(word for row in docs for word in set(row)))`,
    'Частота в документе и число документов с термином — разные величины.'),
  task('dl-text','nlp','Лексический поиск объявлений','Рабочая','search(docs, query)',
    'Используй TfidfVectorizer со стандартными параметрами. Верни индекс документа с максимальной положительной косинусной близостью, при равенстве первый. Если нет совпадений, документов или словаря, верни None.',
    'Обучайся только на документах. Пустой словарь вызывает ValueError.',
    `assert search(['купить велосипед','чехол для телефона'],'чехол')==1
assert search(['дом','дом'],'дом')==0
assert search(['дом'],'машина') is None
assert search([], 'кот') is None
assert search(['!', 'я'],'я') is None`,
    `from sklearn.feature_extraction.text import TfidfVectorizer
v=TfidfVectorizer()
try:
    x=v.fit_transform(docs)
except ValueError:
    return None
s=(x @ v.transform([query]).T).toarray().ravel()
return int(s.argmax()) if s.max()>0 else None`,
    'Плотным становится только столбец итоговых баллов. Нулевой максимум нельзя считать найденным совпадением.'),
  task('dl-merge','tokenization','Один проход BPE','Лайвкодинг','merge(tokens,a,b)',
    'Замени все неперекрывающиеся соседние пары строк a, b на их конкатенацию слева направо за один проход. Верни новый список.',
    'После совпадения сдвигайся сразу на две позиции.',
    `s=list('aaaaa')
assert merge(s,'a','a')==['aa','aa','a'] and s==list('aaaaa')
assert merge(['к','о','т'],'к','о')==['ко','т']
assert merge([],'a','b')==[]`,
    `out=[]
i=0
while i<len(tokens):
    if tokens[i:i+2]==[a,b]:
        out.append(a+b)
        i+=2
    else:
        out.append(tokens[i])
        i+=1
return out`,
    'Позиция не используется повторно, время линейно по числу токенов при фиксированной длине строк.'),
  task('dl-pad','tokenization','Пакет для модели','Рабочая','pad(rows, limit, pad_id)',
    'Обрежь каждую строку справа до limit и дополни справа до limit значением pad_id. Верни пару матриц (ID, маска 1/0). Настоящий токен может совпадать с pad_id. При limit < 0 нужен ValueError.',
    'Строй маску из исходных длин с учётом обрезки.',
    `assert pad([[0,1],[2,3,4,5],[]],3,0)==([[0,1,0],[2,3,4],[0,0,0]],[[1,1,0],[1,1,1],[0,0,0]])
assert pad([[7]],0,1)==([[]],[[]])
assert pad([],2,0)==([],[])
try: pad([], -1, 0)
except ValueError: pass
else: raise AssertionError('limit')`,
    `if limit<0:
    raise ValueError('limit')
ids,mask=[],[]
for row in rows:
    data=row[:limit]
    n=len(data)
    ids.append(data+[pad_id]*(limit-n))
    mask.append([1]*n+[0]*(limit-n))
return ids,mask`,
    'Когда PAD совпадает с EOS, сравнение чисел потеряет настоящую границу ответа.'),
  task('dl-pool','embeddings','Усреднение без дополнений','Рабочая','pool(x, valid)',
    'Для непустой матрицы векторов и маски 0/1 по строкам верни средний вектор разрешённых позиций как список. Для полностью скрытой матрицы верни None.',
    'Выбери строки до вычисления среднего.',
    `assert pool([[1,0],[0,1],[9,9]],[1,1,0])==[.5,.5]
assert pool([[9],[2]],[0,1])==[2]
assert pool([[3]],[0]) is None`,
    `import numpy as np
x=np.asarray(x)[np.asarray(valid,dtype=bool)]
return x.mean(axis=0).tolist() if len(x) else None`,
    'Булева индексация исключает вклад позиций дополнения даже при ненулевых служебных векторах.'),
  task('dl-cos','embeddings','Точный поиск соседей','Лайвкодинг','similar(q, docs, k)',
    'Верни до k индексов векторов по убыванию косинуса с запросом q, при ничьей меньший индекс раньше. Игнорируй нулевые документы. Для нулевого запроса верни []. Размерности совпадают, k >= 0.',
    'Нормируй оба вектора. Нулевой документ нельзя ставить выше отрицательного совпадения.',
    `assert similar([1,0],[[0,0],[2,2],[1,0],[-1,0]],4)==[2,1,3]
assert similar([0],[[1]],1)==[]
assert similar([2],[[1],[2]],1)==[0]
assert similar([1],[],3)==[]`,
    `from math import hypot
n=hypot(*q)
if not n:
    return []
scores=[]
for i,x in enumerate(docs):
    m=hypot(*x)
    if m:
        scores.append((-sum(a*b for a,b in zip(q,x))/(n*m),i))
return [i for _,i in sorted(scores)[:k]]`,
    'Для повторных запросов вынеси нормализацию документов на этап индексации.'),
  task('dl-cell','sequences','Память LSTM','Учебная','cell(prev, forget, write, candidate, output)',
    'Даны скалярная память, готовые значения вентилей и кандидата. Верни пару (новая память, скрытый выход).',
    'Сначала обнови память, затем примени tanh и выходной вентиль.',
    `import numpy as np
assert np.allclose(cell(.8,.75,.4,-.5,.3),[.4,.3*np.tanh(.4)])
assert cell(1,0,0,1,1)==(0,0)
assert cell(-2,1,0,1,0)==(-2,0)`,
    `from math import tanh
c=forget*prev+write*candidate
return c,output*tanh(c)`,
    'Выход может быть нулевым, пока внутренняя память сохраняется.'),
  task('dl-last','sequences','Последний действительный шаг','Рабочая','last(rows, lengths)',
    'Для каждой последовательности верни элемент на последней действительной позиции. Дополнение справа. При длине 0 верни None для этой строки. При несовпадении числа строк и длин или неверной длине подними ValueError.',
    'Нулевая длина требует отдельной ветви.',
    `assert last([[2,3,9],[7,7],[]],[2,1,0])==[3,7,None]
assert last([],[])==[]
for bad in [[2],[-1],[]]:
    try: last([[1]],bad)
    except ValueError: pass
    else: raise AssertionError('Длина')`,
    `out=[]
for x,n in zip(rows,lengths,strict=True):
    if not 0<=n<=len(x):
        raise ValueError('Длина')
    out.append(x[n-1] if n else None)
return out`,
    'Для однонаправленной сети последний действительный выход находится перед дополнением.'),
  task('dl-mask','attention','Причинная маска с кэшем','Лайвкодинг','allowed(past, new)',
    'Перед пакетом new новых токенов уже есть past ключей в кэше. Верни булеву матрицу new × (past+new). True разрешает ключ до текущей позиции включительно. Длины неотрицательные.',
    'Позиция запроса в полной строке равна past плюс локальный номер.',
    `assert allowed(2,2)==[[True,True,True,False],[True]*4]
assert allowed(0,2)==[[True,False],[True,True]]
assert allowed(3,0)==[]
assert allowed(5,1)[0][-1] is True`,
    'return [[j<=past+i for j in range(past+new)] for i in range(new)]',
    'Треугольник без смещения заставил бы первый новый запрос забыть большую часть кэша.'),
  task('dl-attend','attention','Устойчивое внимание без фреймворка','Лабораторная','attend(q,k,v,mask)',
    'Для матриц Q (L,d), K (S,d), V (S,m) верни вложенный список результата scaled dot-product attention (L,m). Маска (L,S) содержит 1 у разрешённых ключей. Полностью скрытая строка даёт нули. Размеры положительны. Используй NumPy.',
    'Применяй маску до максимума. Полностью скрытые строки обрабатывай отдельно.',
    `import numpy as np
a=attend([[1.,0.],[0.,0.]],[[1,0],[0,1]],[[2],[8]],[[1,1],[1,0]])
w=np.exp(1/np.sqrt(2))
assert np.allclose(a,[[(2*w+8)/(w+1)],[2]])
b=attend([[1],[0],[1]],[[10000],[9999],[-10000]],[[4,8],[6,10],[2,0]],[[1,1,0],[0,0,0],[0,0,1]])
assert np.allclose(b,[[(4*np.e+6)/(np.e+1),(8*np.e+10)/(np.e+1)],[0,0],[2,0]])
assert np.allclose(attend([[0]],[[3],[4]],[[1],[5]],[[1,1]]),[[3]])`,
    `import numpy as np
q=np.asarray(q,dtype=float)
scores=q @ np.asarray(k).T / np.sqrt(q.shape[1])
valid=np.asarray(mask,dtype=bool)
weights=np.zeros_like(scores)
for i,row in enumerate(valid):
    if row.any():
        a=scores[i,row]
        p=np.exp(a-a.max())
        weights[i,row]=p/p.sum()
return (weights @ np.asarray(v)).tolist()`,
    'Максимум ищем среди разрешённых ключей. Иначе очень большой скрытый балл способен обнулить все разрешённые экспоненты.',
    {minutes:80,context:'Экспортированный модуль иногда возвращает NaN на коротких запросах. Нужна понятная контрольная реализация одной головы.',
      stages:['Сверь размеры и коэффициент масштаба.','Посчитай вручную случай с двумя ключами.','Проверь равные баллы, пустую маску и скрытый максимум.'],
      acceptance:['Выход имеет форму (L,m).','Скрытые ключи не участвуют.','При больших баллах нет переполнения.'],
      sample:'attend([[0]], [[1],[2]], [[3],[7]], [[1,1]]) → [[5.0]]'}),
  task('dl-causal','attention','Проверка причинности в PyTorch','Лабораторная','causal(q,k,v)',
    'Верни тензор результата для Q, K, V формы (B,H,T,d) с причинной маской, стандартным масштабированием и без Dropout. Сохрани граф производных.',
    'Используй scaled_dot_product_attention с is_causal=True.',
    `import torch
q=torch.zeros(1,1,3,1)
v=torch.tensor([1.,3.,8.]).reshape_as(q).requires_grad_()
out=causal(q,q,v)
assert out.shape==v.shape and torch.allclose(out.flatten(),torch.tensor([1.,2.,4.]))
out[:,:,1,:].sum().backward()
assert torch.allclose(v.grad.flatten(),torch.tensor([.5,.5,0.]))
torch.manual_seed(4)
x=torch.rand(2,2,4,3)
z=causal(x,x,x)
b=x.clone()
b[:,:,-1]+=7
assert torch.allclose(z[:,:,:-1],causal(b,b,b)[:,:,:-1],atol=1e-6)
assert torch.allclose(z,torch.nn.functional.scaled_dot_product_attention(x,x,x,is_causal=True),atol=1e-6)`,
    `from torch.nn.functional import scaled_dot_product_attention
return scaled_dot_product_attention(q,k,v,is_causal=True,dropout_p=0.)`,
    'Производная раннего выхода по будущему значению должна быть нулевой. Проверка дополняет сравнение прямых проходов.',
    {minutes:55,context:'При обучении декодера появилась подозрительно низкая потеря. Проверь доступ к будущим токенам.',
      stages:['Вычисли средние по префиксам.','Измени только последнюю позицию.','Сверь градиент второго выхода.'],
      acceptance:['Форма сохранена.','Префикс не изменился.','Граф допускает backward.'],
      sample:'Нулевые запросы и ключи, V = [1,3,8] → [1,2,4].'},true),
  task('dl-shift','transformers','Пары для предсказания токена','Учебная','shift(ids)',
    'Верни пару списков входа и следующего токена без циклического переноса. Исходный список не меняй.',
    'Последний токен не имеет следующей цели.',
    `s=[1,4,2]
assert shift(s)==([1,4],[4,2]) and s==[1,4,2]
assert shift([5])==([],[])
assert shift([])==([],[])`,
    'return ids[:-1],ids[1:]',
    'При готовом фреймворке проверь, где именно уже выполнен сдвиг.'),
  task('dl-ppl','transformers','Перплексия на корпусе','Рабочая','ppl(parts)',
    'В каждой паре переданы сумма отрицательных натуральных логарифмов и число токенов. Пропусти блоки без токенов. Верни общую перплексию либо None.',
    'Экспонента применяется после общего усреднения.',
    `import math
assert math.isclose(ppl([(math.log(2),1),(3*math.log(4),3)]),2**1.75)
assert ppl([(0,2),(0,0)])==1
assert ppl([]) is None and ppl([(0,0)]) is None`,
    `from math import exp
nll=n=0
for total,size in parts:
    if size:
        nll+=total
        n+=size
return exp(nll/n) if n else None`,
    'Среднее перплексий не равно перплексии всего корпуса.'),
  task('dl-nucleus','generation','Выбор top-p','Лайвкодинг','nucleus(probs, p)',
    'Дан непустой список вероятностей с суммой 1 и 0 < p <= 1. Верни минимальный префикс по убыванию вероятности с массой не менее p в виде списка пар (индекс, новая вероятность). При равенстве меньший индекс раньше. Погрешность суммы до 1e-12 допустима.',
    'Добавь пересекающий порог элемент и нормируй весь выбранный набор.',
    `import numpy as np
assert np.allclose(nucleus([.3,.5,.2],.7),[(1,.625),(0,.375)])
assert np.allclose(nucleus([.25,.25,.5],.75),[(2,2/3),(0,1/3)])
assert nucleus([0.,1.],1)==[(1,1.)]
assert nucleus([.5,.5],.1)==[(0,1.)]`,
    `total=0.
chosen=[]
for i,v in sorted(enumerate(probs),key=lambda pair:-pair[1]):
    total+=v
    chosen.append((i,v))
    if total+1e-12>=p:
        break
return [(i,v/total) for i,v in chosen]`,
    'Нормировка сохраняет отношение вероятностей отобранных кандидатов.'),
  task('dl-cache','generation','Планировщик памяти KV-кэша','Рабочая','capacity(budget, lengths, layers, heads, dim, itemsize)',
    'Бюджет задан в байтах. Сколько первых запросов из списка длин поместится при раздельном хранении ключей и значений без дополнения и накладных расходов? Остановись на первом превышении. heads — число KV-голов.',
    'Вычисли стоимость одного токена и вычитай затраты из доступного остатка.',
    `assert capacity(512*2**20,[4096,1],32,8,128,2)==1
assert capacity(12,[4,1],1,1,2,2)==0
assert capacity(16,[1,1],1,1,2,2)==2
assert capacity(100,[],1,1,1,1)==0`,
    `unit=2*layers*heads*dim*itemsize
for i,n in enumerate(lengths):
    budget-=unit*n
    if budget<0:
        return i
return len(lengths)`,
    'Линейный проход сохраняет порядок очереди. В серверном расчёте добавь резерв на продолжение и округление блоков.'),
  task('dl-labels','adaptation','Обучаем только ответы','Рабочая','labels(ids, answer, valid)',
    'Верни цели без сдвига для модели, которая сдвинет их сама. Оставь ID только там, где маска ответа и маска действительных токенов обе истинны. В остальных местах поставь −100. Разную длину входов отклоняй через ValueError.',
    'Различай право видеть токен и необходимость предсказывать его.',
    `assert labels([1,4,0,0],[0,1,1,1],[1,1,1,0])==[-100,4,0,-100]
assert labels([2],[0],[1])==[-100]
assert labels([],[],[])==[]
try: labels([1],[],[1])
except ValueError: pass
else: raise AssertionError('Размеры')`,
    'return [t if a and v else -100 for t,a,v in zip(ids,answer,valid,strict=True)]',
    'Метка конца текста остаётся действительной даже при совпадении её ID с дополнением.'),
  task('dl-lora','adaptation','Применение адаптера','Лайвкодинг','adapt(x, w, a, b, alpha)',
    'Даны матрицы как вложенные списки. Верни список выходов для X (пакет, вход), W (выход, вход), A (r, вход), B (выход, r), масштаб alpha/r. Не создавай полную матрицу BA.',
    'Проведи пакет сначала через узкую A, затем через B.',
    `import numpy as np
x=[[1,2],[0,1]]
assert np.allclose(adapt(x,[[1,1]],[[1,0]],[[2]],.5),[[4],[1]])
assert np.allclose(adapt(x,[[1,0],[0,1]],[[1,0],[0,1]],[[1,0],[0,1]],1),[[1.5,3],[0,1.5]])
assert np.allclose(adapt([[4]],[[3]],[[1]],[[0]],2),[[12]])`,
    `import numpy as np
x,w,a,b=map(np.asarray,(x,w,a,b))
return (x@w.T + (x@a.T)@b.T*(alpha/len(a))).tolist()`,
    'При малом ранге промежуточный результат имеет ширину r. Для одиночной строки не нужна полная копия весов.'),
  task('dl-rrf','rag','Слияние выдач','Лайвкодинг','fuse(lists, c)',
    'Каждая выдача — список уникальных строковых ID. Сложи 1/(c+ранг) для каждого появления, ранги с единицы, c > 0. Верни ID по убыванию суммы, при равенстве лексикографически.',
    'Используй словарь и сортировку по паре ключей.',
    `assert fuse([['b','c'],['a','c']],60)==['c','a','b']
assert fuse([[],['z','a']],10)==['z','a']
assert fuse([],2)==[]
assert fuse([['a','x'],['b','x']],.5)==['x','a','b']`,
    `from collections import defaultdict
s=defaultdict(float)
for ids in lists:
    for rank,key in enumerate(ids,1):
        s[key]+=1/(c+rank)
return sorted(s,key=lambda key:(-s[key],key))`,
    'Объединение использует позиции и не требует сопоставлять масштабы двух исходных моделей.'),
  task('dl-context','rag','Контекст помощника поддержки','Лабораторная','context(rows, allowed, today, budget)',
    'Кандидаты уже отсортированы. Строка (id, группа, начало, конец, число токенов). Допустимы группы из allowed и период начало <= today < конец. Верни (список ID, остаток бюджета). Включай каждый ID один раз. Недоступные, просроченные и слишком длинные строки пропусти без расхода бюджета и без блокировки поздней допустимой копии. Бюджет неотрицательный, длины положительны.',
    'Признак использования ID ставь только после включения.',
    `rows=[('x','admin',1,5,1),('a','user',1,3,2),('x','user',3,4,3),('x','user',2,5,1),('y','user',2,6,9),('z','user',1,7,2)]
assert context(rows,{'user'},3,5)==(['x','z'],0)
assert context(rows,set(),3,8)==([],8)
assert context(rows,{'user'},3,0)==([],0)
assert context([('k','u',1,5,8),('k','u',1,4,3)],{'u'},1,4)==(['k'],1)
assert context([],{'u'},2,2)==([],2)`,
    `ids=[]
seen=set()
for key,group,start,end,size in rows:
    if group not in allowed or not start<=today<end:
        continue
    if key in seen or size>budget:
        continue
    seen.add(key)
    ids.append(key)
    budget-=size
return ids,budget`,
    'Отбор сохраняет порядок. Это жадная укладка по релевантности. Она не максимизирует суммарный балл по всем возможным наборам.',
    {minutes:75,context:'Поддержка видит две редакции правил возврата. Ответ должен ссылаться только на действующие документы для группы пользователя.',
      stages:['Отфильтруй права и дату действия.','Заполни окно с устранением повторов.','Проверь граничную дату, дубликат и переполнение.'],
      acceptance:['Чужая группа не попала в контекст.','Суммарная длина в пределах бюджета.','Короткий документ после длинного не потерян.'],
      sample:"context([('d','u',2,5,4)], {'u'}, 2, 6) → (['d'],2)"}),
  task('dl-recall','recsys','Полнота кандидатов','Учебная','recall(relevant, ids, k)',
    'Верни долю уникальных релевантных товаров в первых k позициях от общего числа уникальных релевантных. Повтор занимает позицию. При пустой разметке верни None. k >= 0.',
    'Сначала ограничь выдачу по длине и только потом убери повторы.',
    `assert recall([1,2,2],[1,1,2],2)==.5
assert recall([1,2],[1,2],0)==0
assert recall([],[],3) is None`,
    `truth=set(relevant)
return len(truth.intersection(ids[:k]))/len(truth) if truth else None`,
    'Удаление дублей до среза искусственно улучшает показатель повторяющейся выдачи.'),
  task('dl-feed','recsys','Лента с холодным стартом','Лабораторная','feed(personal, popular, available, seen, k)',
    'Верни до k уникальных ID, сначала из персонального списка, затем из популярного. Сохрани порядок. Только доступные товары, исключи уже просмотренные. available и seen — множества. Не меняй входы, k >= 0.',
    'Проверь оба источника едиными правилами.',
    `s={2}
assert feed([2,4,4,1],[3,4,5],{2,3,4,5},s,3)==[4,3,5]
assert s=={2}
assert feed([],[8,1,1],{1},set(),2)==[1]
assert feed([1],[2],{1,2},set(),0)==[]
assert feed([3,5],[1],{1,3,5},set(),1)==[3]`,
    `from itertools import chain
used=set(seen)
out=[]
for x in chain(personal,popular):
    if len(out)==k:
        break
    if x in available and x not in used:
        out.append(x)
        used.add(x)
return out`,
    'Запасная выдача проходит ту же проверку доступности. Множество даёт быстрый поиск дубликатов.',
    {minutes:45,context:'Для гостя нет истории, а некоторые кандидаты исчезли из каталога после индексации.',
      stages:['Реализуй персональную выдачу.','Добавь запасной источник.','Проверь снятые товары, повторы и пустую историю.'],
      acceptance:['Персональный порядок сохранён.','Резерв подчиняется фильтрам.','История пользователя не изменилась.'],
      sample:'feed([], [5,4,3], {3,4}, set(), 2) → [4,3]'}),
  task('dl-conv','cv','Размер карты признаков','Учебная','width(n,k,stride,pad,dilation)',
    'Найди выходную ширину свёртки. n, k, stride, dilation — целые положительные, pad — целое неотрицательное. При невозможности поместить ядро подними ValueError.',
    'Сначала вычисли ширину ядра с учётом разрежения.',
    `assert width(32,3,2,1,1)==16
assert width(9,3,1,0,2)==5
assert width(3,3,1,0,1)==1
try: width(2,3,1,0,1)
except ValueError: pass
else: raise AssertionError('Ядро не помещается')`,
    `free=n+2*pad-dilation*(k-1)-1
if free<0:
    raise ValueError('Размер')
return free//stride+1`,
    'Последняя неполная позиция ядра не учитывается.'),
  task('dl-iou','cv','Сравнение рамок','Лайвкодинг','iou(a,b)',
    'Рамка — четвёрка (x1,y1,x2,y2) в непрерывных координатах с x1 <= x2 и y1 <= y2. Верни пересечение, делённое на объединение. При нулевой площади объединения верни 0.',
    'Ограничь снизу нулём ширину и высоту пересечения до умножения.',
    `import math
a=(0,0,2,2)
assert math.isclose(iou(a,(1,1,3,3)),1/7)
assert iou(a,a)==1 and iou(a,(3,3,4,4))==0
assert iou(a,(2,0,4,2))==0
assert iou((1,1,1,2),(1,1,1,2))==0
assert iou(a,(0,0,1,1))==.25`,
    `def area(r):
    return (r[2]-r[0])*(r[3]-r[1])
w=max(0,min(a[2],b[2])-max(a[0],b[0]))
h=max(0,min(a[3],b[3])-max(a[1],b[1]))
inter=w*h
union=area(a)+area(b)-inter
return inter/union if union else 0.`,
    'Касание границ даёт нулевую площадь. При непрерывных координатах единицу прибавлять не нужно.'),
];
