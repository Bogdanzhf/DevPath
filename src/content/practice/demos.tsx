import { useState } from 'react';
import week from '../../../labs/visual/week.csv?raw';
import csv from '../../../labs/visual/week.csv?url';
import project from '../../../labs/visual/pyproject.toml?url';
import lock from '../../../labs/visual/poetry.lock?url';
import script from '../../../labs/visual/dashboard.py?url';

export function VisualSetup(){
  return <details className="backend-environment"><summary>Практикум · Seaborn, Plotly и Streamlit</summary>
    <p>Скачай четыре файла в новую папку. Для локального запуска нужны Python 3.14 и Poetry. В этой папке выполни команды по порядку.</p>
    <div className="actions">{Object.entries({'pyproject.toml':project,'poetry.lock':lock,'dashboard.py':script,'week.csv':csv}).map(([name,url])=><a key={name} href={url} download={name}>{name}</a>)}</div>
    <pre className="solution">{'poetry env use 3.14\npoetry install\npoetry run streamlit run dashboard.py'}</pre>
    <p>Сравни фильтр одного канала с общей конверсией. Затем измени одну строку week.csv и проверь обновление после перезапуска.</p>
  </details>;
}
const rows=week.trim().split(/\r?\n/).slice(1).map(row=>{
  const [day,channel,views,contacts]=row.split(',');
  return {day:+day,channel,views:+views,contacts:+contacts};
});
export function DashboardDemo(){
  const [channel,setChannel]=useState('Все');
  const [days,setDays]=useState(7);
  const daily=Array.from({length:days},(_,i)=>{
    const selected=rows.filter(r=>r.day===i+1&&(channel==='Все'||r.channel===channel));
    const views=selected.reduce((sum,r)=>sum+r.views,0);
    const contacts=selected.reduce((sum,r)=>sum+r.contacts,0);
    return {views,contacts,rate:100*contacts/views};
  });
  const n=daily.reduce((s,r)=>s+r.views,0),k=daily.reduce((s,r)=>s+r.contacts,0);
  return <section className="experiment"><h3>От просмотра к контакту</h3>
    <p>Учебная неделя маркетплейса. Один просмотр может дать один контакт. Сравни каналы и измени период.</p>
    <div className="tabs">{['Все','Поиск','Лента'].map(c=><button key={c} aria-pressed={channel===c} className={channel===c?'active':''} onClick={()=>setChannel(c)}>{c}</button>)}</div>
    <div className="experiment-controls"><label>Дней с начала недели <b>{days}</b><input type="range" min="1" max="7" value={days} onChange={e=>setDays(+e.target.value)}/></label></div>
    <div className="experiment-result" aria-live="polite"><span>Просмотры <b>{n}</b></span><span>Контакты <b>{k}</b></span><span>Конверсия <b>{(100*k/n).toFixed(2)}%</b></span></div>
    <div className="week-plot">{daily.map((d,i)=><div key={i} title={d.contacts+' из '+d.views}><b>{d.rate.toFixed(1)}%</b><i style={{height:d.rate*8}}/><span>День {i+1}</span></div>)}</div>
    <p>Общая конверсия = {k} / {n}. Простое среднее дневных процентов дало бы {(daily.reduce((s,r)=>s+r.rate,0)/days).toFixed(2)}%. У дней разное число просмотров.</p>
  </section>;
}
export function GitDemo(){
  const [head,h]=useState(1),[index,s]=useState(1),[work,w]=useState(2);
  return <section className="experiment"><h3>Какой файл попадёт в коммит?</h3>
    <p>Версии одного файла report.py. Выполни add, ещё раз измени файл и сделай commit. Тренажёр не обращается к твоему репозиторию.</p>
    <div className="experiment-result" aria-live="polite"><span>HEAD <b>v{head}</b></span><span>Индекс <b>v{index}</b></span><span>На диске <b>v{work}</b></span></div>
    <div className="tabs"><button onClick={()=>w(work+1)}>Изменить файл</button><button disabled={work===index} onClick={()=>s(work)}>git add</button><button disabled={head===index} onClick={()=>h(index)}>git commit</button><button onClick={()=>{h(1);s(1);w(2)}}>Сначала</button></div>
    <p>git diff --cached · {head===index?'пусто':'v'+head+' → v'+index}　 git diff · {work===index?'пусто':'v'+index+' → v'+work}</p>
  </section>;
}
