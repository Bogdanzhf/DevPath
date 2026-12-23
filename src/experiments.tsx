import { useState } from 'react';

export function LearningExperiment({ topic }: { topic: string }) {
  if (topic === 'optimization') return <GradientExperiment/>;
  if (topic === 'probability') return <BayesExperiment/>;
  if (topic === 'concurrency' || topic === 'async-resilience') return <ConcurrencyExperiment/>;
  if (topic === 'complexity') return <ComplexityExperiment/>;
  if (topic === 'search') return <BinarySearchExperiment/>;
  if (topic === 'graphs') return <BreadthFirstExperiment/>;
  if (topic === 'http-clients') return <DeadlineExperiment/>;
  if (topic === 'backend-cache') return <TokenBucketExperiment/>;
  if (topic === 'backend-production') return <PoolBudgetExperiment/>;
  if (topic === 'sql-joins') return <JoinExperiment/>;
  if (topic === 'sql-window-advanced') return <WindowFrameExperiment/>;
  if (topic === 'sql-analytics') return <RetentionExperiment/>;
  return null;
}

function JoinExperiment() {
  const [items,setItems]=useState(2);
  const [payments,setPayments]=useState(3);
  const [outer,setOuter]=useState(true);
  const rows=outer?Math.max(1,items)*Math.max(1,payments):items*payments;
  return <section className="experiment"><h3>Кардинальность JOIN: один заказ, два факта</h3><p>Заказ на 1 000 копеек связан с позициями и попытками платежа. Измени количество строк справа и вид соединения.</p><div className="experiment-controls"><label>Позиции <b>{items}</b><input type="range" min="0" max="5" value={items} onChange={event=>setItems(Number(event.target.value))}/></label><label>Платежи <b>{payments}</b><input type="range" min="0" max="5" value={payments} onChange={event=>setPayments(Number(event.target.value))}/></label></div><div className="actions"><button className={`chip ${outer?'active':''}`} aria-pressed={outer} onClick={()=>setOuter(true)}>LEFT JOIN</button><button className={`chip ${!outer?'active':''}`} aria-pressed={!outer} onClick={()=>setOuter(false)}>INNER JOIN</button></div><div className="sql-join-model"><div><b>orders</b><span>Заказ 101 · 1 000</span></div><div><b>order_items</b>{Array.from({length:items},(_,i)=><span key={i}>Позиция {i+1}</span>)}{items===0&&<small>Нет строк</small>}</div><div><b>payments</b>{Array.from({length:payments},(_,i)=><span key={i}>Платёж {i+1}</span>)}{payments===0&&<small>Нет строк</small>}</div></div><div className="experiment-result"><span>Строк после JOIN <b>{rows}</b></span><span>SUM(order.amount) <b>{rows?rows*1000:'NULL'}</b></span><span>Исходная сумма <b>1000</b></span></div><p>Агрегируй каждый факт по order_id до соединения, чтобы избежать fan-out при расчёте суммы.</p></section>;
}

function WindowFrameExperiment() {
  const data=[{day:1,value:20},{day:1,value:30},{day:2,value:40},{day:4,value:10},{day:4,value:60},{day:5,value:25},{day:7,value:50}];
  const [current,setCurrent]=useState(3);
  const [width,setWidth]=useState(2);
  const [mode,setMode]=useState<'rows'|'range'>('rows');
  const included=data.map((row,index)=>mode==='rows'?index>=current-width&&index<=current:row.day>=data[current].day-width&&row.day<=data[current].day);
  const total=data.reduce((sum,row,index)=>sum+(included[index]?row.value:0),0);
  return <section className="experiment"><h3>Как работает оконная рамка</h3><p>ORDER BY day; для ROWS используем также позицию строки как tie-breaker. RANGE сравнивает значения дня и включает строки peers.</p><div className="experiment-controls"><label>Текущая строка <b>{current+1}</b><input type="range" min="0" max={data.length-1} value={current} onChange={event=>setCurrent(Number(event.target.value))}/></label><label>PRECEDING <b>{width}</b><input type="range" min="0" max="4" value={width} onChange={event=>setWidth(Number(event.target.value))}/></label></div><div className="actions"><button className="chip" aria-pressed={mode==='rows'} onClick={()=>setMode('rows')}>ROWS</button><button className="chip" aria-pressed={mode==='range'} onClick={()=>setMode('range')}>RANGE</button></div><div className="sql-window-model">{data.map((row,index)=><div key={index} className={`${included[index]?'included':''} ${index===current?'current':''}`}><small>День {row.day}</small><b>{row.value}</b></div>)}</div><div className="experiment-result"><span>Строк в рамке <b>{included.filter(Boolean).length}</b></span><span>SUM(value) <b>{total}</b></span></div><pre className="solution">{`${mode.toUpperCase()} BETWEEN ${width} PRECEDING AND CURRENT ROW`}</pre></section>;
}

function RetentionExperiment() {
  const [size,setSize]=useState(20);
  const [month1,setMonth1]=useState(9);
  const [month2,setMonth2]=useState(4);
  const counts=[size,Math.min(month1,size),Math.min(month2,size)];
  return <section className="experiment"><h3>Retention и размер когорты</h3><p>Условная январская когорта, три наблюдаемых периода. Изменяй число зарегистрированных и вернувшихся пользователей. Знаменатель остаётся размером исходной когорты.</p><div className="experiment-controls"><label>Размер когорты <b>{size}</b><input type="range" min="5" max="30" value={size} onChange={e=>setSize(Number(e.target.value))}/></label><label>Активных через 1 месяц <b>{counts[1]}</b><input type="range" min="0" max={size} value={counts[1]} onChange={e=>setMonth1(Number(e.target.value))}/></label><label>Активных через 2 месяца <b>{counts[2]}</b><input type="range" min="0" max={size} value={counts[2]} onChange={e=>setMonth2(Number(e.target.value))}/></label></div><div className="sql-retention-model">{counts.map((count,i)=><div key={i}><span>Месяц {i}</span><div className="sql-retention-track"><div style={{width:`${count/size*100}%`}}/></div><b>{count} / {size} · {(100*count/size).toFixed(1)}%</b></div>)}</div></section>;
}

function DeadlineExperiment() {
  const [budget,setBudget]=useState(900);
  const [latency,setLatency]=useState(240);
  const [attempts,setAttempts]=useState(3);
  const segments:{name:string;start:number;duration:number;kind:string}[]=[];
  let time=0,success=false;
  for(let attempt=0;attempt<attempts&&time<budget;attempt++){
    const duration=Math.min(latency,budget-time);
    segments.push({name:`Запрос ${attempt+1}`,start:time,duration,kind:attempt===2&&duration===latency?'success':'failed'});
    time+=duration;
    if(duration===latency&&attempt===2){success=true;break;}
    if(attempt<attempts-1&&time<budget){
      const delay=Math.min(100*2**attempt,budget-time);
      segments.push({name:'Backoff',start:time,duration:delay,kind:'wait'});time+=delay;
    }
  }
  return <section className="experiment"><h3>Дедлайн и повторные запросы</h3><p>Модель: первые два запроса завершаются 503, третий успешен, если осталось время. Backoff составляет 100 и 200 мс. Меняй общий deadline и длительность обращения.</p><div className="experiment-controls"><label>Общий бюджет <b>{budget} мс</b><input type="range" min="200" max="2000" step="50" value={budget} onChange={event=>setBudget(Number(event.target.value))}/></label><label>Одна попытка <b>{latency} мс</b><input type="range" min="100" max="800" step="20" value={latency} onChange={event=>setLatency(Number(event.target.value))}/></label><label>Лимит попыток <b>{attempts}</b><input type="range" min="1" max="3" value={attempts} onChange={event=>setAttempts(Number(event.target.value))}/></label></div><div className="deadline-track" aria-label="Распределение общего бюджета">{segments.map((segment,index)=><div key={index} className={`deadline-segment ${segment.kind}`} title={`${segment.name}: ${segment.duration} мс`} style={{left:`${segment.start/budget*100}%`,width:`${segment.duration/budget*100}%`}}>{segment.name}</div>)}</div><div className="experiment-result"><span>Израсходовано <b>{time} мс</b></span><span>Результат <b>{success?'Успех':'Отказ или дедлайн'}</b></span></div></section>;
}

function TokenBucketExperiment() {
  const [capacity,setCapacity]=useState(3);
  const [rate,setRate]=useState(2);
  const [interval,setInterval]=useState(0.25);
  let tokens=capacity;
  const requests=Array.from({length:12},(_,i)=>{
    if(i>0)tokens=Math.min(capacity,tokens+rate*interval);
    const accepted=tokens>=1;
    if(accepted)tokens-=1;
    return {time:i*interval,accepted,tokens};
  });
  return <section className="experiment"><h3>Token bucket при всплеске запросов</h3><p>Изначально бак полон. Каждый запрос тратит один токен, между запросами токены пополняются. Красная ячейка означает ответ 429.</p><div className="experiment-controls"><label>Ёмкость <b>{capacity}</b><input type="range" min="1" max="6" value={capacity} onChange={event=>setCapacity(Number(event.target.value))}/></label><label>Пополнение в секунду <b>{rate}</b><input type="range" min="1" max="8" value={rate} onChange={event=>setRate(Number(event.target.value))}/></label><label>Интервал <b>{interval.toFixed(2)} с</b><input type="range" min="0.05" max="1" step="0.05" value={interval} onChange={event=>setInterval(Number(event.target.value))}/></label></div><div className="bucket-requests">{requests.map((request,index)=><div key={index} className={request.accepted?'accepted':'rejected'}><small>{request.time.toFixed(2)} с</small><b>{request.accepted?'200':'429'}</b><small>{request.tokens.toFixed(1)} ток.</small></div>)}</div><div className="experiment-result"><span>Принято <b>{requests.filter(request=>request.accepted).length}</b></span><span>Отклонено <b>{requests.filter(request=>!request.accepted).length}</b></span></div></section>;
}

function PoolBudgetExperiment() {
  const [workers,setWorkers]=useState(4);
  const [replicas,setReplicas]=useState(2);
  const [pool,setPool]=useState(10);
  const overflow=2,remaining=100-20;
  const connections=workers*replicas*(pool+overflow);
  return <section className="experiment"><h3>Сколько соединений БД откроет сервис?</h3><p>База допускает 100 соединений, 20 оставлены для миграций/других сервисов. Каждый процесс допускает pool_size + 2 дополнительных соединения.</p><div className="experiment-controls"><label>Workers <b>{workers}</b><input type="range" min="1" max="10" value={workers} onChange={event=>setWorkers(Number(event.target.value))}/></label><label>Реплики <b>{replicas}</b><input type="range" min="1" max="5" value={replicas} onChange={event=>setReplicas(Number(event.target.value))}/></label><label>Pool size <b>{pool}</b><input type="range" min="1" max="25" value={pool} onChange={event=>setPool(Number(event.target.value))}/></label></div><div className="capacity-track"><div style={{width:`${Math.min(100,connections/remaining*100)}%`,background:connections>remaining?'var(--bad)':'var(--accent)'}}/></div><div className="experiment-result"><span>Максимум соединений <b>{connections} / {remaining}</b></span><span>Бюджет <b>{connections>remaining?'Превышен':'Достаточен'}</b></span></div></section>;
}

function ComplexityExperiment() {
  const [size,setSize]=useState(32);
  const counts=[['log₂ n',Math.ceil(Math.log2(size))],['n',size],['n log₂ n',Math.ceil(size*Math.log2(size))],['n²',size*size]] as const;
  return <section className="experiment"><h3>Как растёт количество операций</h3><p>Модель порядка роста при единичной стоимости операции. Полосы используют логарифмическую шкалу, подписи показывают значения.</p><div className="experiment-controls"><label>Размер n <b>{size}</b><input type="range" min="2" max="256" value={size} onChange={event=>setSize(Number(event.target.value))}/></label></div><div className="complexity-bars">{counts.map(([label,count])=><div key={label} className="complexity-row"><span>{label}</span><div><div style={{width:`${Math.log2(count+1)/Math.log2(256**2+1)*100}%`}}/></div><b>{count.toLocaleString('ru-RU')}</b></div>)}</div></section>;
}

const searchValues=[2,5,8,12,16,23,38,56];
function BinarySearchExperiment() {
  const [target,setTarget]=useState(23);
  const [step,setStep]=useState(0);
  const frames:{lo:number;hi:number;mid:number;message:string}[]=[];
  let lo=0,hi=searchValues.length-1;
  while(lo<=hi){
    const mid=Math.floor((lo+hi)/2),value=searchValues[mid];
    if(value===target){frames.push({lo,hi,mid,message:`Найден индекс ${mid}: ${value} = ${target}.`});break;}
    const right=value<target;
    frames.push({lo,hi,mid,message:`${value} ${right?'<':'>'} ${target}. Следующий диапазон ${right?`[${mid+1}, ${hi}]`:`[${lo}, ${mid-1}]`}.`});
    if(right)lo=mid+1;else hi=mid-1;
  }
  if(lo>hi)frames.push({lo,hi,mid:-1,message:'Диапазон пуст. Значение отсутствует.'});
  const frame=frames[step];
  return <section className="experiment"><h3>Бинарный поиск по шагам</h3><p>Зелёные ячейки — текущий диапазон, выделенная ячейка — mid. Выбери значение, присутствующее или отсутствующее в массиве.</p><div className="experiment-controls"><label>Искомое значение <select value={target} onChange={event=>{setTarget(Number(event.target.value));setStep(0)}}>{[1,2,5,7,8,12,16,23,38,56,60].map(value=><option key={value}>{value}</option>)}</select></label></div><div className="algorithm-cells">{searchValues.map((value,index)=><div key={index} className={`algorithm-cell ${index===frame.mid?'mid':index>=frame.lo&&index<=frame.hi?'active':''}`}><small>{index}</small><b>{value}</b></div>)}</div><p role="status">{frame.message}</p><div className="actions"><button className="button secondary" disabled={!step} onClick={()=>setStep(value=>value-1)}>Назад</button><button className="button secondary" disabled={step===frames.length-1} onClick={()=>setStep(value=>value+1)}>Следующий шаг</button><small>Шаг {step+1} / {frames.length}</small></div></section>;
}

const graphEdges=[[0,1],[0,2],[1,3],[2,3],[2,4],[3,5],[4,5]];
const graphPositions=[[60,110],[170,45],[170,175],[300,45],[300,175],[420,110]];
function BreadthFirstExperiment() {
  const [start,setStart]=useState(0);
  const [step,setStep]=useState(0);
  const queue=[start],seen=new Set(queue),order:number[]=[];
  const frames=[{order:[] as number[],queue:[...queue]}];
  while(queue.length){
    const node=queue.shift()!;
    order.push(node);
    for (const [a,b] of graphEdges){
      const neighbor=a===node?b:b===node?a:-1;
      if(neighbor>=0&&!seen.has(neighbor)){seen.add(neighbor);queue.push(neighbor);}
    }
    frames.push({order:[...order],queue:[...queue]});
  }
  const frame=frames[step];
  const name=(node:number)=>String.fromCharCode(65+node);
  return <section className="experiment"><h3>Обход графа в ширину (BFS)</h3><p>Вершина отмечается при добавлении в очередь. Каждый следующий шаг извлекает первый элемент и добавляет ещё не открытых соседей.</p><div className="experiment-controls"><label>Стартовая вершина <select value={start} onChange={event=>{setStart(Number(event.target.value));setStep(0)}}>{graphPositions.map((_,node)=><option key={node} value={node}>{name(node)}</option>)}</select></label></div><svg className="experiment-svg" viewBox="0 0 480 220" role="img" aria-label="Неориентированный граф из шести вершин">{graphEdges.map(([a,b])=><line key={`${a}-${b}`} x1={graphPositions[a][0]} y1={graphPositions[a][1]} x2={graphPositions[b][0]} y2={graphPositions[b][1]} stroke="var(--muted)" strokeWidth="2"/>)}{graphPositions.map(([x,y],node)=><g key={node}><circle cx={x} cy={y} r="24" fill={frame.order.includes(node)?'var(--accent)':frame.queue.includes(node)?'var(--soft)':'var(--surface)'} stroke="var(--accent)" strokeWidth={frame.queue.includes(node)?4:2}/><text x={x} y={y+5} textAnchor="middle" fill={frame.order.includes(node)?'var(--accent-text)':'var(--text)'}>{name(node)}</text></g>)}</svg><div className="experiment-result"><span>Очередь <b>{frame.queue.map(name).join(' → ')||'∅'}</b></span><span>Порядок обхода <b>{frame.order.map(name).join(' → ')||'∅'}</b></span></div><div className="actions"><button className="button secondary" disabled={!step} onClick={()=>setStep(value=>value-1)}>Назад</button><button className="button secondary" disabled={step===frames.length-1} onClick={()=>setStep(value=>value+1)}>Следующий шаг</button><small>Шаг {step} / {frames.length-1}</small></div></section>;
}

function ConcurrencyExperiment() {
  const [workers,setWorkers]=useState(3);
  const [size,setSize]=useState(8);
  const durations=Array.from({length:size},(_,i)=>[3,1,4,2,2,3][i%6]);
  const serial=durations.reduce((sum,d)=>sum+d,0);
  const slots=Array.from({length:workers},()=>0);
  const jobs=durations.map((duration,id)=>{
    const worker=slots.indexOf(Math.min(...slots));
    const start=slots[worker];slots[worker]+=duration;
    return {duration,id,worker,start};
  });
  const concurrent=Math.max(...slots);
  const width=serial || 1;
  return <section className="experiment concurrency-experiment"><h3>Как лимит влияет на очередь задач</h3><p>Модель независимых I/O-запросов с заданным временем ожидания. Каждый слот принимает следующий запрос после освобождения; реальная нагрузка также включает overhead и ограничения внешних сервисов.</p><div className="experiment-controls"><label>Количество запросов <b>{size}</b><input type="range" min="2" max="12" value={size} onChange={e=>setSize(Number(e.target.value))}/></label><label>Совместных запросов <b>{workers}</b><input type="range" min="1" max="6" value={workers} onChange={e=>setWorkers(Number(e.target.value))}/></label></div><div className="timeline"><div className="timeline-row"><span>Последовательно</span><div className="timeline-track">{durations.map((duration,i)=><div key={i} className="timeline-job" title={`Запрос ${i+1}: ${duration} мс`} style={{left:`${durations.slice(0,i).reduce((s,d)=>s+d,0)/width*100}%`,width:`${duration/width*100}%`}}>{i+1}</div>)}</div></div>{slots.map((_,worker)=><div className="timeline-row" key={worker}><span>Слот {worker+1}</span><div className="timeline-track">{jobs.filter(job=>job.worker===worker).map(job=><div key={job.id} className="timeline-job concurrent" title={`Запрос ${job.id+1}: ${job.duration} мс`} style={{left:`${job.start/width*100}%`,width:`${job.duration/width*100}%`}}>{job.id+1}</div>)}</div></div>)}</div><div className="experiment-result"><span>Последовательно <b>{serial} мс</b></span><span>С лимитом {workers} <b>{concurrent} мс</b></span><span>Теоретическое ускорение <b>{(serial/concurrent).toFixed(2)}×</b></span></div></section>;
}

function GradientExperiment() {
  const [rate, setRate] = useState(.2);
  const [steps, setSteps] = useState(4);
  const points = [3];
  for (let i = 0; i < steps; i++) points.push(points[i] - rate * 2 * points[i]);
  const x = (w: number) => 38 + (w + 4) * 55;
  const y = (w: number) => 186 - w * w * 10;
  const curve = Array.from({length: 81}, (_,i) => -4+i/10).map((w,i) => `${i?'L':'M'}${x(w)},${y(w)}`).join(' ');
  return <section className="experiment"><h3>Градиентный спуск на L(w) = w²</h3><p>Меняй скорость обучения и число шагов. Первоначальный вес w = 3.</p><div className="experiment-controls"><label>Скорость обучения <b>{rate.toFixed(2)}</b><input type="range" min="0.05" max="0.95" step="0.05" value={rate} onChange={e=>setRate(Number(e.target.value))}/></label><label>Число шагов <b>{steps}</b><input type="range" min="1" max="12" value={steps} onChange={e=>setSteps(Number(e.target.value))}/></label></div><svg className="experiment-svg" viewBox="0 0 510 220" role="img" aria-label="Парабола потерь и последовательность шагов градиентного спуска"><line x1="38" x2="478" y1="186" y2="186" stroke="currentColor" opacity=".4"/><line x1="258" x2="258" y1="22" y2="186" stroke="currentColor" opacity=".3"/><path d={curve} fill="none" stroke="currentColor" strokeWidth="2.5"/><polyline points={points.map(w=>`${x(w)},${y(w)}`).join(' ')} stroke="#c48145" strokeWidth="2" strokeDasharray="4 3" fill="none"/>{points.map((w,i)=><circle key={i} cx={x(w)} cy={y(w)} r={i===steps?6:4} fill="#c48145"/>)}<text x="38" y="207" fontSize="12" fill="currentColor">−4</text><text x="255" y="207" fontSize="12" fill="currentColor">0</text><text x="474" y="207" fontSize="12" fill="currentColor">4</text><text x="10" y="23" fontSize="12" fill="currentColor">L(w)</text></svg><div className="experiment-result"><span>Итоговый w <b>{points.at(-1)!.toFixed(4)}</b></span><span>Потеря <b>{(points.at(-1)!**2).toFixed(4)}</b></span></div></section>;
}

function BayesExperiment() {
  const [prior,setPrior] = useState(1);
  const [fpr,setFpr] = useState(5);
  const [tpr,setTpr] = useState(90);
  const tp = prior*tpr/100;
  const fp = (100-prior)*fpr/100;
  const precision = tp/(tp+fp)*100;
  return <section className="experiment"><h3>Редкое событие и формула Байеса</h3><p>Как базовая частота меняет вероятность мошенничества после сигнала детектора.</p><div className="experiment-controls">{([{title:'Доля мошенничества',value:prior,fn:setPrior},{title:'Чувствительность',value:tpr,fn:setTpr},{title:'Ложные срабатывания',value:fpr,fn:setFpr}]).map(v=><label key={v.title}>{v.title} <b>{v.value}%</b><input type="range" min="1" max="99" value={v.value} onChange={e=>v.fn(Number(e.target.value))}/></label>)}</div><div className="bayes-bar" aria-label={`Доля истинных положительных сигналов ${precision.toFixed(1)} процентов`}><span style={{width:`${precision}%`}}/><span style={{width:`${100-precision}%`}}/></div><div className="experiment-result"><span>Истинные срабатывания <b>{precision.toFixed(1)}%</b></span><span>Ложные срабатывания <b>{(100-precision).toFixed(1)}%</b></span></div></section>;
}
