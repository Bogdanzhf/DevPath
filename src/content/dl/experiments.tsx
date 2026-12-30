import { useState } from 'react';

function softmax(logits: number[]) {
  const max = Math.max(...logits);
  const exp = logits.map(x => Math.exp(x-max));
  const sum = exp.reduce((a,b) => a+b,0);
  return exp.map(v => v/sum);
}
const fmt = (n: number) => n.toLocaleString('ru-RU',{maximumFractionDigits:3});
const tokens = ['купить', 'чехол', 'для', 'телефона'];
const vectors = [[1,0],[1,1],[0,1],[2,1]];
const values = [1,2,4,8];

export function AttentionDemo() {
  const [query, setQuery] = useState(1);
  const [causal, setCausal] = useState(true);
  const [scale, setScale] = useState(true);
  const divisor = scale ? Math.sqrt(2) : 1;
  const scores = vectors.map(([x,y],i) =>
    vectors.map(([u,v],j) => causal && j>i ? -Infinity : (x*u+y*v)/divisor));
  const weights = scores.map(softmax);
  const output = weights[query].reduce((sum,w,i)=>sum+w*values[i],0);
  return <section className="experiment">
    <h3>Как токен распределяет внимание</h3>
    <p>Одна голова с учебными векторами Q = K и скалярными значениями V. Выбери строку запроса. В каждом столбце показан вес ключа после softmax.</p>
    <div className="tabs">
      <button className={causal?'active':''} aria-pressed={causal} onClick={()=>setCausal(!causal)}>Скрыть будущее · {causal?'да':'нет'}</button>
      <button className={scale?'active':''} aria-pressed={scale} onClick={()=>setScale(!scale)}>Делить на √2 · {scale?'да':'нет'}</button>
    </div>
    <div className="attention-matrix"><table>
      <thead><tr><th>Запрос ↓</th>{tokens.map((t,i)=><th key={t} scope="col">{t}<br/><small>({vectors[i].join(', ')})</small></th>)}</tr></thead>
      <tbody>{weights.map((row,i)=><tr key={tokens[i]}>
        <th scope="row"><button aria-pressed={query===i} onClick={()=>setQuery(i)}>{tokens[i]}</button></th>
        {row.map((w,j)=><td key={j} style={{backgroundColor:`color-mix(in srgb,var(--accent) ${w*48}% ,transparent)`}}>{w?fmt(100*w)+'%':'скрыт'}</td>)}
      </tr>)}</tbody>
    </table></div>
    <div aria-live="polite">
      <p>Запрос «{tokens[query]}». Баллы до нормировки [{scores[query].map(v=>Number.isFinite(v)?fmt(v):'−∞').join(' · ')}].</p>
      <p>Выход = {weights[query].map((w,j)=>fmt(w)+' × '+values[j]).join(' + ')} ≈ <strong>{fmt(output)}</strong></p>
    </div>
  </section>;
}

export function SamplingDemo() {
  const [temp,setTemp] = useState(1);
  const [mass,setMass] = useState(80);
  const names = ['доставка','оплата','скидка','обмен'];
  const logits = [3,2,1,0];
  const prob = softmax(logits.map(v=>v/temp));
  let sum = 0, count = 0;
  while (count < prob.length && sum < mass/100) sum += prob[count++];
  return <section className="experiment">
    <h3>Какие продолжения останутся после top-p</h3>
    <p>Логиты 3, 2, 1, 0 уже отсортированы. Измени температуру и долю сохраняемой вероятности. Граничное слово остаётся в выборке.</p>
    <div className="experiment-controls">
      <label>Температура <b>{fmt(temp)}</b><input type="range" min=".2" max="2" step=".1" value={temp} onChange={e=>setTemp(+e.target.value)}/></label>
      <label>Top-p <b>{mass}%</b><input type="range" min="1" max="100" value={mass} onChange={e=>setMass(+e.target.value)}/></label>
    </div>
    <div className="token-bars">{prob.map((p,i)=>{
      const normalized = i<count ? p/sum : 0;
      return <div key={i}><span>{names[i]}</span><meter min={0} max={1} value={normalized} aria-label={names[i]}/><span>{fmt(100*p)}% → {fmt(100*normalized)}%</span></div>;
    })}</div>
    <p aria-live="polite">Кандидатов после отбора — {count} из 4. До повторной нормировки их общая вероятность равна {fmt(sum*100)}%.</p>
  </section>;
}
