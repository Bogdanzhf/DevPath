import { useState } from 'react';

export function LearningExperiment({ topic }: { topic: string }) {
  if (topic === 'optimization') return <GradientExperiment/>;
  if (topic === 'probability') return <BayesExperiment/>;
  if (topic === 'concurrency' || topic === 'async-resilience') return <ConcurrencyExperiment/>;
  return null;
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
