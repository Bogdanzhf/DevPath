import type { Exercise } from '../../tasks';
import type { mathLabGuides } from '../math/exercises';

type Guide = typeof mathLabGuides[string];
export const finalLabGuides: Record<string,Guide> = {};
function task(topic:string, title:string, signature:string, prompt:string, hint:string, tests:string, body:string, guide?:Guide): Exercise {
  const id='lab-'+signature.split('(')[0].replaceAll('_','-');
  if (guide) finalLabGuides[id]=guide;
  const header='def '+signature+':\n';
  return {id,topic,title,prompt,hint,tests,language:'python',kind:guide?'Лабораторная':'Рабочая',
    difficulty:guide?'Продвинутая':'Средняя',starter:header+'    pass',
    solution:header+body.split('\n').map(line=>'    '+line).join('\n')};
}

export const finalExercises: Exercise[] = [
  task('plots','Рейтинг каналов','channel_order(rows)',
    'Для строк (канал, число контактов) сложи значения по каналу. Верни пары по убыванию суммы, затем по имени.',
    'Сортируй по составному ключу.',
    `assert channel_order([('b',1),('a',2),('b',1),('z',3)])==[('z',3),('a',2),('b',2)]
assert channel_order([])==[]`,
    `from collections import Counter
c=Counter()
for name,n in rows:
    c[name]+=n
return sorted(c.items(),key=lambda x:(-x[1],x[0]))`),
  task('plots','Столбцы без обрезки','contact_bars(names, counts)',
    'Построй вертикальные столбцы Matplotlib для уникальных названий и неотрицательных чисел. Верни Axes. Начало шкалы Y — 0, подпись «Контакты».',
    'Используй ax.bar и ax.set_ylim(bottom=0).',
    `import matplotlib.pyplot as plt
for names,counts in [(['A','B'],[3,5]),(['C'],[0])]:
    a=contact_bars(names,counts)
    assert a.get_ylabel()=='Контакты' and a.get_ylim()[0]==0
    assert [p.get_height() for p in a.patches]==counts
    assert [t.get_text() for t in a.get_xticklabels()]==names`,
    `import matplotlib.pyplot as plt
fig,ax=plt.subplots()
ax.bar(names,counts)
ax.set_ylim(bottom=0)
ax.set_ylabel('Контакты')
return ax`),
  task('mpl','Разрешение отчёта','pixels(width,height,dpi)',
    'Размеры в дюймах и dpi — положительные целые. Верни пару размеров в пикселях до обрезки. При неположительном аргументе нужен ValueError.',
    'Умножь каждую сторону на dpi.',
    `assert pixels(8,3,150)==(1200,450)
for bad in [(0,2,1),(3,-1,1),(1,1,0)]:
    try: pixels(*bad)
    except ValueError: pass
    else: raise AssertionError(bad)`,
    `if min(width,height,dpi)<=0:
    raise ValueError('Размер')
return width*dpi,height*dpi`),
  task('mpl','Монитор задержек API','latency_chart(ms, target)',
    'Построй на одной области две линии Matplotlib. Первая — значения ms для дней с 1, вторая — горизонтальный порог target. Подпиши оси «День» и «мс». Верни Axes и список номеров дней строго выше порога.',
    'Порог можно добавить через ax.axhline. Нумеруй дни через enumerate с единицы.',
    `import numpy as np
for values,t,want in [([100,200,260,300],200,[3,4]),([3],3,[])]:
    a,over=latency_chart(values,t)
    assert over==want and (a.get_xlabel(),a.get_ylabel())==('День','мс')
    assert len(a.lines)==2
    assert list(a.lines[0].get_xdata())==list(range(1,len(values)+1))
    assert list(a.lines[0].get_ydata())==values
    assert np.allclose(a.lines[1].get_ydata(),t)`,
    `import matplotlib.pyplot as plt
fig,ax=plt.subplots(figsize=(6,3),layout='constrained')
ax.plot(range(1,len(ms)+1),ms,'o-')
ax.axhline(target,color='tomato',linestyle='--')
ax.set(xlabel='День',ylabel='мс')
return ax,[i for i,v in enumerate(ms,1) if v>target]`,
    {minutes:45,context:'Дежурный инженер сверяет график с журналом инцидентов.',
      stages:['Отдели порог от ряда.','Подпиши оси.','Сопоставь список инцидентов с рисунком.'],
      acceptance:['Дни нумеруются с единицы.','Равенство допустимо.','Рисунок и список согласованы.'],
      sample:'latency_chart([180,250,200],200) → Axes и [2]'}),
  task('visual-distributions','Корзины задержек','bins(values, edges)',
    'Верни список численностей для возрастающих границ edges по правилу NumPy. Последняя правая граница включена, внешние значения игнорируются.',
    'numpy.histogram возвращает два массива.',
    `assert bins([-1,0,9,10,20,21],[0,10,20])==[2,2]
assert bins([], [0,5])==[0]`,
    `import numpy as np
return np.histogram(values,bins=edges)[0].tolist()`),
  task('visual-distributions','Доля ответов в срок','ecdf_at(values, t)',
    'Верни долю значений не больше t. Пропуски None исключи, при отсутствии измерений верни None.',
    'Отдели отсутствие данных от нулевой доли.',
    `assert ecdf_at([2,2,3,None,9],2)==.5
assert ecdf_at([None],1) is None and ecdf_at([3],2)==0`,
    `xs=[v for v in values if v is not None]
return sum(v<=t for v in xs)/len(xs) if xs else None`),
  task('series','Календарь отчёта','calendar_rows(rows, n)',
    'Дан список уникальных пар (день, значение). Верни значения для дней от 1 до n, для пропусков None. Не включай дни вне интервала.',
    'Проходи по календарю, а не только по пришедшим строкам.',
    `assert calendar_rows([(3,0),(1,8),(9,2)],4)==[8,None,0,None]
assert calendar_rows([],0)==[]`,
    `data=dict(rows)
return [data.get(i) for i in range(1,n+1)]`),
  task('series','Среднее без будущего','past_mean(xs, k)',
    'Для каждого дня верни среднее строго предыдущих k дней. Если их недостаточно или есть None, верни None на позиции. k положительно.',
    'Правая граница среза исключается.',
    `assert past_mean([1,3,9,None,2,4,0],2)==[None,None,2,6,None,None,3]
assert past_mean([],1)==[]
assert past_mean([0,5],1)==[None,0]`,
    `out=[]
for i in range(len(xs)):
    window=xs[max(0,i-k):i]
    out.append(sum(window)/k if len(window)==k and None not in window else None)
return out`),
  task('seaborn','Подготовка длинной таблицы','long_rows(rows)',
    'Разверни пары (день, словарь канал → значение) в список троек (день, канал, значение). Сохрани порядок дней, каналы расположи по имени.',
    'Используй вложенный обход.',
    `assert long_rows([(2,{'z':0,'a':2}),(1,{'x':1})])==[(2,'a',2),(2,'z',0),(1,'x',1)]
assert long_rows([(3,{})])==[]`,
    'return [(day,c,d[c]) for day,d in rows for c in sorted(d)]'),
  task('seaborn','Единица анализа','seller_mean(rows)',
    'Каждая строка — (продавец, число). Сначала усредни внутри продавца, потом дай каждому продавцу одинаковый вес. Пустая выборка даёт None.',
    'Собери список значений по каждому продавцу.',
    `assert seller_mean([('a',2),('a',4),('b',9)])==6
assert seller_mean([]) is None`,
    `from collections import defaultdict
from statistics import mean
groups=defaultdict(list)
for key,x in rows:
    groups[key].append(x)
return mean(mean(g) for g in groups.values()) if groups else None`),
  task('plotly','Данные подсказки','tooltip(k,n)',
    'Сформируй строку вида «3 из 8 · 37.5%» без кавычек, один знак после точки. При нулевой базе верни «Нет данных».',
    'Применяй формат .1%.',
    `assert tooltip(3,8)=='3 из 8 · 37.5%'
assert tooltip(0,7)=='0 из 7 · 0.0%'
assert tooltip(0,0)=='Нет данных'`,
    'return f"{k} из {n} · {k/n:.1%}" if n else "Нет данных"'),
  task('plotly','Выбор точек после фильтра','selected_ids(clicked, visible)',
    'Верни список уникальных ID из clicked, которые остались в visible. Порядок первых кликов должен сохраниться.',
    'Сначала отфильтруй ID по множеству.',
    `assert selected_ids([4,3,1,3,2],[1,3,4])==[4,3,1]
assert selected_ids([2],[])==[]`,
    `valid=set(visible)
return list(dict.fromkeys(i for i in clicked if i in valid))`),
  task('dashboards','Проверка ключа витрины','duplicates(keys)',
    'Для списка пар (день, канал) верни отсортированный список повторяющихся ключей, каждый один раз.',
    'Сосчитай повторы через Counter.',
    `assert duplicates([(2,'b'),(1,'a'),(2,'b'),(1,'a'),(1,'a')])==[(1,'a'),(2,'b')]
assert duplicates([])==[]`,
    `from collections import Counter
return sorted(k for k,n in Counter(keys).items() if n>1)`),
  task('dashboards','Воронка маркетплейса','funnel(rows, channels, start, end)',
    'Строки (день, канал, просмотры, контакты). Проверь всю таблицу на дубли ключа день–канал и 0 ≤ контакты ≤ просмотры, иначе ValueError. Включи только указанные каналы и дни от start до end включительно. Верни (просмотры, контакты, доля либо None без базы).',
    'Сначала проверяй источник, затем фильтруй и складывай числитель и знаменатель.',
    `r=[(1,'a',120,12),(1,'b',80,4),(2,'a',20,8)]
assert funnel(r,{'a','b'},1,1)==(200,16,.08)
assert funnel(r,{'a'},2,2)==(20,8,.4)
assert funnel(r,set(),1,2)==(0,0,None)
for bad in [r+r,[(3,'a',1,2)],[(1,'a',2,-1)]]:
    try: funnel(bad,{'a'},1,1)
    except ValueError: pass
    else: raise AssertionError('Брак не выявлен')`,
    `seen=set()
n=k=0
for d,c,v,x in rows:
    if (d,c) in seen or not 0<=x<=v:
        raise ValueError('Ошибка витрины')
    seen.add((d,c))
    if c in channels and start<=d<=end:
        n+=v
        k+=x
return n,k,k/n if n else None`,
    {minutes:65,context:'В отчёте расходятся итоговая карточка и дневные проценты.',
      stages:['Опиши ключ источника.','Примени единый фильтр.','Сверь первую дату с тренажёром.'],
      acceptance:['Дубли выявлены до фильтрации.','Нет деления на ноль.','Использовано отношение сумм.'],
      sample:"funnel([(1,'a',10,3)],{'a'},1,1) → (10,3,0.3)"}),
  task('git','Какие изменения видны','diff_flags(head,index,work)',
    'Для отслеживаемого файла переданы три строки содержимого. Верни два bool — есть ли изменения для git diff --cached, затем для git diff.',
    'Сравни соседние состояния.',
    `assert diff_flags("a","b","a")== (True,True)
assert diff_flags("a","a","b")== (False,True)
assert diff_flags("b","a","a")== (True,False)`,
    'return head!=index,index!=work'),
  task('git','Симулятор коммитов','snapshots(events)',
    'Изначально файл имеет версию 0 на всех уровнях. Команды edit увеличивают версию на диске на 1, add копирует её в индекс, commit сохраняет подготовленную версию, если она отличается от HEAD. Верни (список созданных версий, индекс, диск).',
    'Версия в рабочей папке не меняется при commit.',
    `assert snapshots(['edit','add','edit','commit'])==([1],1,2)
assert snapshots(['commit','add'])==([],0,0)
assert snapshots(['edit','add','commit','commit','edit','add','commit'])==([1,2],2,2)`,
    `head=index=work=0
history=[]
for e in events:
    if e=='edit': work+=1
    elif e=='add': index=work
    elif e=='commit' and head!=index:
        head=index
        history.append(head)
return history,index,work`),
  task('branches','Проверка предка','ancestor(parents, a, b)',
    'Словарь коммит → список родителей описывает ациклический граф. Является ли a предком b, включая равенство? Оба ID известны. Для корня список может отсутствовать.',
    'Пройди от b по всем родителям с множеством посещённых.',
    `g={'m':['l','r'],'r':['a'],'l':['a']}
assert ancestor(g,'r','m') and ancestor(g,'a','m')
assert not ancestor(g,'l','r')
assert ancestor({},'a','a')`,
    `stack=[b]
seen=set()
while stack:
    x=stack.pop()
    if x==a: return True
    if x not in seen:
        seen.add(x)
        stack.extend(parents.get(x,[]))
return False`),
  task('branches','Разбор конфликта','merge_value(base,left,right)',
    'Смоделируй слияние одного строкового поля. Если стороны одинаковы, верни их значение. Если только одна изменила базу, верни её версию. При разных независимых правках верни None.',
    'Сравни обе стороны с общим предком.',
    `assert merge_value("x","a","b") is None
assert merge_value("a","a","b")=="b"
assert merge_value("x","y","x")=="y"
assert merge_value("x","z","z")=="z"`,
    `if left==right or right==base: return left
if left==base: return right
return None`,
    {minutes:50,context:'Две ветки меняют одно поле отчёта. Нельзя молча потерять правку коллеги.',
      stages:['Определи базу.','Проверь односторонние изменения.','Воспроизведи конфликт на учебной ветке из урока.'],
      acceptance:['Одинаковые изменения объединены.','Конфликт требует решения.','Порядок сторон не даёт приоритета.'],
      sample:"merge_value('руб.', '₽', 'RUB') → None"}),
  task('remotes','Опережение и отставание','divergence(local, remote)',
    'Даны множества всех достижимых идентификаторов с каждой стороны. Верни пару чисел (только локальные, только удалённые).',
    'Используй направленные разности.',
    `assert divergence({1,2,3},{1,4})==(2,1)
assert divergence(set(),{2})==(0,1)
assert divergence({1},{1})==(0,0)`,
    'return len(local-remote),len(remote-local)'),
  task('remotes','Сверка выпуска','deployed(expected, builds)',
    'Строки (SHA, статус) расположены от старых к новым. Верни True, если последняя успешная публикация со статусом success соответствует expected. При отсутствии успешных запусков верни False.',
    'Отказ новой сборки не снимает работающую старую версию.',
    `assert deployed("b",[("a","success"),("b","success"),("c","failure")])
assert not deployed("a",[("a","success"),("b","success")])
assert not deployed("a",[])`,
    `for sha,state in reversed(builds):
    if state=="success": return sha==expected
return False`),
  task('recovery','Поиск регрессии','first_bad(flags)',
    'Проверки линейной истории меняются от False к True не более одного раза, сначала идут исправные. Верни индекс первого True с нуля либо None. Используй бинарный поиск.',
    'Работай с полуоткрытым интервалом.',
    `assert first_bad([False,False,True,True])==2
assert first_bad([True])==0
assert first_bad([]) is None and first_bad([False]) is None`,
    `l,r=0,len(flags)
while l<r:
    m=(l+r)//2
    if flags[m]: r=m
    else: l=m+1
return l if l<len(flags) else None`),
  task('recovery','Найти потерянный снимок','previous(log, current)',
    'Дан журнал идентификаторов от нового к старому. Верни первый ID, отличный от current, или None. Не меняй журнал.',
    'Пропусти повторные ссылки на текущую версию.',
    `assert previous(["a","a","b","c"],"a")=="b"
assert previous([],"x") is None and previous(["a"],"a") is None`,
    'return next((sha for sha in log if sha!=current),None)'),
  task('poetry','Изоляция Python','is_venv(prefix,base)',
    'Для стандартного venv сравни нормализованные строки sys.prefix и sys.base_prefix. Верни bool, используется ли виртуальная среда.',
    'При создании venv рабочий префикс отличается от базового.',
    `assert is_venv("/work/.venv","/usr")
assert not is_venv("/usr","/usr")`,
    'return prefix!=base'),
  task('poetry','Запуск без склейки строки','run_module(module,args)',
    'Верни список аргументов запуска Python-модуля через poetry run python -m. Один аргумент с пробелами должен остаться одной строкой. Не выполняй команды.',
    'Добавь к фиксированному префиксу имя модуля и аргументы.',
    `assert run_module('pytest',['my tests','-q'])==['poetry','run','python','-m','pytest','my tests','-q']
assert run_module('tool',[])==['poetry','run','python','-m','tool']`,
    'return ["poetry","run","python","-m",module,*args]'),
  task('poetry-dependencies','Совместимость ограничений','intersect(ranges)',
    'Непустой список пар целых чисел задаёт полуинтервалы [start,end). Верни пересечение в виде пары или None. Это учебная модель диапазонов, не парсер PEP 440.',
    'Наибольшая нижняя и наименьшая верхняя границы.',
    `assert intersect([(2,4),(3,5)])==(3,4)
assert intersect([(1,2),(2,3)]) is None
assert intersect([(1,8),(2,4),(3,6)])==(3,4)`,
    `lo=max(a for a,b in ranges)
hi=min(b for a,b in ranges)
return (lo,hi) if lo<hi else None`),
  task('poetry-dependencies','Аудит обновления','lock_diff(old,new)',
    'Даны словари имя → версия. Верни три отсортированных списка — добавленные имена, удалённые имена и имена с изменённой версией.',
    'Раздели общие ключи и две разности.',
    `assert lock_diff({'a':'1','b':'2','z':'1'},{'c':'3','b':'4','z':'1'})==(['c'],['a'],['b'])
assert lock_diff({},{})==([],[],[])
assert lock_diff({},{'z':'2','b':'1'})==(['b','z'],[],[])`,
    `changed=[k for k in old.keys() & new.keys() if old[k]!=new[k]]
return sorted(new.keys()-old.keys()),sorted(old.keys()-new.keys()),sorted(changed)`,
    {minutes:45,context:'При обновлении одного пакета изменились и его косвенные зависимости.',
      stages:['Сравни списки пакетов.','Выдели смену версий.','Сопоставь итог с выводом poetry show --tree в учебном проекте.'],
      acceptance:['Списки не пересекаются.','Порядок стабилен.','Неизменённые пакеты исключены.'],
      sample:"lock_diff({'a':'1'},{'a':'2'}) → ([],[],['a'])"}),
  task('packaging','Команды пакета','scripts(source)',
    'Разбери строку TOML и верни словарь project.scripts либо пустой словарь при отсутствии секции. Некорректный TOML должен вызвать ValueError.',
    'Используй tomllib.loads и последовательные get.',
    `assert scripts('[project.scripts]\\nreport="app.cli:main"')=={'report':'app.cli:main'}
assert scripts('')=={}
try: scripts('[broken')
except ValueError: pass
else: raise AssertionError('Ошибка TOML')`,
    `import tomllib
return tomllib.loads(source).get("project",{}).get("scripts",{})`),
  task('packaging','Проверка точки входа','split_cli(target)',
    'Для формы module.submodule:function верни пару (путь модуля, функция). Имя функции и все части модуля должны удовлетворять str.isidentifier(). Иначе ValueError.',
    'Требуется ровно одно двоеточие.',
    `assert split_cli('report.cli:main')==('report.cli','main')
for bad in ['a','x::y','a-b:f','x.:f','x:']:
    try: split_cli(bad)
    except ValueError: pass
    else: raise AssertionError(bad)`,
    `module,fn=target.split(':')
if not all(s.isidentifier() for s in [*module.split('.'),fn]):
    raise ValueError('Точка входа')
return module,fn`),
  task('ci','Причины блокировки','blocked(required,status)',
    'Верни отсортированные уникальные имена обязательных проверок без статуса success. Отсутствие результата блокирует выпуск.',
    'Проверяй весь обязательный набор, даже если его нет в ответе.',
    `assert blocked(['test','build','lint'],{'test':'success','lint':'skipped'})==['build','lint']
assert blocked(['x','x'],{})==['x']
assert blocked([],{'a':'failure'})==[]`,
    'return sorted(k for k in set(required) if status.get(k)!="success")'),
  task('ci','Допуск артефакта на Pages','release(sha,branch,checks,artifact)',
    'Верни True только для ветки main, непустого SHA, совпадающего с SHA артефакта, и успешных проверок test, build и pages. checks — словарь имя → статус, успешный статус success.',
    'Сверь идентификатор и отдельно проверь каждый обязательный этап.',
    `good=dict.fromkeys(['test','build','pages'],'success')
assert release('a','main',good,'a') is True
assert not release('a','main',good,'b')
assert not release('a','dev',good,'a')
assert not release('','main',good,'')
for key in good:
    assert not release('a','main',{**good,key:'skipped'},'a')
assert not release('a','main',{},'a')`,
    `return (branch=='main' and bool(sha) and sha==artifact and
        all(checks.get(k)=='success' for k in ('test','build','pages')))`,
    {minutes:60,context:'Публикация получила зелёный статус для одного коммита, а архив остался от предыдущей сборки.',
      stages:['Проверь источник выпуска.','Сопоставь SHA и обязательные статусы.','Смоделируй устаревший архив и отсутствующий этап.'],
      acceptance:['Другие ветки исключены.','Старый архив заблокирован.','Все обязательные этапы успешны.'],
      sample:"release('a','main',{},'a') → False"}),
];
