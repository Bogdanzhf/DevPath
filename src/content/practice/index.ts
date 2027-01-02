import type { Detail } from '../python-core';
import { parseSections } from '../python-core';
import metadata from './lessons.json';

const files = import.meta.glob<string>('./*.md', { eager:true, query:'?raw', import:'default' });
type Topic = keyof typeof metadata;
function entry(id:Topic): [string,Detail] {
  const item = metadata[id];
  const sections = parseSections(files['./'+id+'.md']);
  return [id,{...item,sections,version:'Практикум · Python 3.14'}];
}
export const finalDetails:Record<string,Detail> = Object.fromEntries((Object.keys(metadata) as Topic[]).map(entry));

function api(topic:Topic,library:string,signature:string,description:string,example:string,url:string) {
  return {topic,library,signature,description,example,url,name:signature.split('(')[0]};
}
function command(topic:Topic, signature:string, description:string, url:string, example=signature) {
  const library=signature.startsWith('git ')?'Git':'Poetry';
  return {topic,library,signature,name:signature,description,example,url,displayOnly:'Терминал · учебный проект'};
}
const git='https://git-scm.com/docs/git-';
const poetry='https://python-poetry.org/docs/cli/#';
const mpl='https://matplotlib.org/stable/api/_as_gen/';
function plot(topic:Topic,method:string,args:string,description:string,code:string) {
  return api(topic,'Matplotlib','Axes.'+method+'('+args+')',description,
    'import matplotlib.pyplot as plt\nfig, ax = plt.subplots(layout="constrained")\n'+code,
    mpl+'matplotlib.axes.Axes.'+method+'.html');
}
export const finalReference = [
  api('mpl','Matplotlib','plt.subplots(nrows=1, ncols=1, …)','Создаёт фигуру и одну или несколько областей. При squeeze=False области всегда образуют двумерный массив.',
    'import matplotlib.pyplot as plt\nfig, axes = plt.subplots(1,2,squeeze=False)\nprint(axes.shape)',mpl+'matplotlib.pyplot.subplots.html'),
  plot('plots','bar','x, height, …','Сравнивает величины по категориям длиной столбцов от общей базы.','ax.bar(["A","B"],[12,7])'),
  plot('plots','scatter','x, y, …','Рисует пары наблюдений. При наложении точек уменьши прозрачность.','ax.scatter([1,2,3],[3,5,4],alpha=.6)'),
  plot('series','plot','x, y, …','Соединяет точки в переданном порядке. Отсортируй даты заранее.','ax.plot([1,2,3],[7,2,9],"o-")'),
  plot('visual-distributions','hist','x, bins=None, …','Считает наблюдения в интервалах. При density=True суммарная площадь равна единице для непустой выборки.','ax.hist([1,2,3,7],bins=[0,3,6,9])'),
  plot('visual-distributions','ecdf','x, …','Показывает накопленную долю без выбора ширины интервала.','ax.ecdf([1,2,3,7])'),
  plot('mpl','annotate','text, xy, …','Подписывает точку в заданных координатах.','ax.plot([1,2],[4,7])\nax.annotate("Пик",(2,7))'),
  {...api('seaborn','Seaborn','sns.lineplot(data, x=…, y=…, …)','Строит линии по таблице. При повторениях контролируй агрегирование и смысл интервала.','sns.lineplot(data=df, x="day", y="contacts", hue="channel", estimator=None)','https://seaborn.pydata.org/generated/seaborn.lineplot.html'),displayOnly:'Seaborn · таблица df из week.csv'},
  {...api('plotly','Plotly','px.line(data_frame, x=…, y=…, …)','Создаёт интерактивную линию с подсказками. Упорядочь таблицу по времени.','px.line(df, x="day", y="contacts", color="channel", markers=True)','https://plotly.com/python/line-charts/'),displayOnly:'Plotly Express · таблица df из week.csv'},
  {...api('dashboards','Streamlit','st.metric(label, value, delta=None, …)','Выводит значение показателя и изменение относительно базы. Всегда обозначай единицы сравнения.','st.metric("Контакты", 177, 12)','https://docs.streamlit.io/develop/api-reference/data/st.metric'),displayOnly:'Streamlit · внутри приложения'},
  command('git','git status --short','Показывает состояния индекса и рабочей копии. Новые неизвестные пути отмечаются двумя вопросительными знаками.',git+'status'),
  command('git','git diff --cached','Проверяет подготовленную разницу перед коммитом.',git+'diff'),
  command('git','git add -p','Позволяет по частям подготовить изменения файла.',git+'add','git add -p report.py'),
  command('branches','git switch -c','Создаёт ветку и переключает рабочее дерево на неё.',git+'switch','git switch -c report'),
  command('branches','git merge --ff-only','Обновляет ветку только при возможности быстрого продвижения.',git+'merge','git merge --ff-only report'),
  command('branches','git rebase','Переносит собственные коммиты на новую основу. Начни с чистого статуса и непубличной ветки.',git+'rebase','git rebase main'),
  command('remotes','git fetch','Обновляет сведения об удалённых ссылках без слияния в текущую ветку.',git+'fetch','git fetch origin'),
  command('remotes','git branch -vv','Показывает связанные ветки и известное расхождение истории.',git+'branch'),
  command('recovery','git restore --staged','Восстанавливает индекс из HEAD для указанного пути, сохраняя рабочий файл.',git+'restore','git restore --staged report.py'),
  command('recovery','git reflog','Показывает локальный журнал перемещений ссылок для поиска прежних снимков.',git+'reflog'),
  command('recovery','git revert','Создаёт обратное изменение. До выполнения проверь целевой коммит и чистоту статуса.',git+'revert','git revert <идентификатор>'),
  command('poetry','poetry env info --executable','Печатает путь Python окружения для настройки редактора.',poetry+'env-info'),
  command('poetry','poetry install','Устанавливает зависимости из проекта и при пакетном режиме сам проект.',poetry+'install'),
  command('poetry-dependencies','poetry show --tree','Показывает дерево прямых и косвенных зависимостей.',poetry+'show'),
  command('poetry-dependencies','poetry lock','Обновляет файл разрешения по описанию проекта. Проверь изменения перед коммитом.',poetry+'lock'),
  command('poetry-dependencies','poetry sync','Синхронизирует изолированное окружение с выбранными группами и удаляет лишние пакеты.',poetry+'sync'),
  command('packaging','poetry build','Собирает исходный архив и wheel для устанавливаемого проекта.',poetry+'build'),
  command('ci','poetry check --lock','Проверяет описание проекта и наличие согласованного lock-файла.',poetry+'check'),
  command('ci','poetry run','Запускает команду в окружении проекта.',poetry+'run','poetry run python -m pytest -q'),
];
