import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, Braces, Brain, ChartNoAxesCombined, Check, ChevronRight, CircleCheck, Code2, Compass, Database, Download, FileCode2, GitBranch, Layers, ListChecks, Menu, Moon, Network, Play, Search, Server, Sigma, Sparkles, Sun, Terminal, Timer, Upload, X } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import '@fontsource-variable/inter';
import { areas, bootcampStages, lessonById, lessons, topics, topicById, type Topic, type Question } from './curriculum';
import { exercises, type Exercise } from './tasks';
import { isSqlDataset, sqlDatasets, sqlDatasetSchema, sqlDatasetVariants, type SqlDatasetId, type SqlMode, type SqlRow } from './content/sql/datasets';
import { answerMatches, loadProgress, saveProgress, validateProgress, type Progress } from './progress';
import { mathAnswerMatches } from './math-answer';
import { reference } from './reference';
import { LearningExperiment } from './experiments';
import { lessonDetails, loadLessonSections, type LessonSection } from './content/lesson-details';
import { coreLabGuides } from './content/python-core/exercises';
import { advancedLabGuides } from './content/advanced-python/exercises';
import { algorithmLabGuides } from './content/algorithms/exercises';
import { backendLabGuides } from './content/backend/exercises';
import { sqlLabGuides } from './content/sql/exercises';
import { finalLabGuides } from './content/practice/exercises';
import { VisualSetup } from './content/practice/demos';
import { dlLabGuides } from './content/dl/exercises';
import dlProject from '../labs/dl/pyproject.toml?raw';
import dlLock from '../labs/dl/poetry.lock?url';
import { mlLabGuides } from './content/ml/exercises';
import { dataLabGuides } from './content/data/exercises';
import { statsLabGuides } from './content/stats/exercises';
import { mathLabGuides } from './content/math/exercises';
import backendProject from '../labs/backend/pyproject.toml?raw';
import backendLock from '../labs/backend/poetry.lock?raw';
import { createLocalTaskScript, validateLocalTaskReport } from './local-execution';
import './styles.css';

const icons = { code: Code2, layers: Layers, network: Network, server: Server, database: Database, sigma: Sigma, chart: ChartNoAxesCombined, table: Database, brain: Brain, sparkles: Sparkles, terminal: Terminal };
const bootIds = [...new Set(bootcampStages.flatMap(stage => stage.ids))];
const nav = [{id:'home',label:'Главная',icon:Compass},{id:'learn',label:'Обучение',icon:BookOpen},{id:'roadmaps',label:'Роадмапы',icon:GitBranch},{id:'practice',label:'Практика',icon:Code2},{id:'interview',label:'Собеседования',icon:Timer},{id:'reference',label:'Справочник',icon:Braces},{id:'sandbox',label:'Песочница',icon:Terminal},{id:'progress',label:'Мой прогресс',icon:ChartNoAxesCombined}];
const getRoute = () => decodeURIComponent(location.hash.slice(1) || 'home');
const go = (route: string) => { location.hash = route; };
const add = (items: string[], id: string) => items.includes(id) ? items : [...items,id];
const pct = (n: number,d: number) => d ? Math.round(100*n/d) : 0;
type UpdateProgress = (fn: (p: Progress) => Progress) => void;

function downloadText(filename:string, text:string, contentType='text/plain;charset=utf-8') {
  const url=URL.createObjectURL(new Blob([text],{type:contentType}));
  const anchor=document.createElement('a');
  anchor.href=url;anchor.download=filename;anchor.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function BackendEnvironmentSetup() {
  return <details className="backend-environment"><summary>Учебная среда Backend · Poetry и Python 3.14</summary><p>Создай отдельную папку, скачай оба файла конфигурации в неё, затем внутри этой папки выполни команды. Помещай скачанные задания и примеры рядом с pyproject.toml.</p><div className="actions"><Button secondary onClick={()=>downloadText('pyproject.toml',backendProject)}><Download size={15}/> pyproject.toml</Button><Button secondary onClick={()=>downloadText('poetry.lock',backendLock)}><Download size={15}/> poetry.lock</Button></div><pre className="solution">poetry install{'\n'}poetry run python --version</pre><p>Обычный пример запускай командой <code>poetry run python main.py</code>. Для ASGI-примера с переменной app сохрани файл main.py и запусти <code>poetry run uvicorn main:app --reload</code>. Документация доступна по http://127.0.0.1:8000/docs.</p></details>;
}

function DlEnvironmentSetup() {
  return <details className="backend-environment">
    <summary>Учебная среда нейросетей · Poetry и Python 3.14</summary>
    <p>Создай отдельную папку для главы. Сохрани в неё оба файла и скачанный пример или задание. Установи Python 3.14 и Poetry, затем выполни в этой папке команды ниже.</p>
    <div className="actions">
      <Button secondary onClick={()=>downloadText('pyproject.toml',dlProject)}><Download size={15}/> pyproject.toml</Button>
      <a href={dlLock} download="poetry.lock">Скачать poetry.lock</a>
    </div>
    <pre className="solution">{'poetry env use 3.14\npoetry install\npoetry run python --version'}</pre>
    <p>Примеры запускай через <code>poetry run python main.py</code>. Для заданий используй команду под редактором. В примерах Keras работает на PyTorch. Достаточно процессора, ключи API и загрузка весов не нужны.</p>
  </details>;
}

function MarkdownExample({ code, native, version='3.14', backend=false, dl=false }: { code: string; native?:boolean; version?:string; backend?:boolean; dl?:boolean }) {
  const [open, setOpen] = useState(false);
  return <div className="markdown-example">
    <div className="example-bar"><span>{dl?'Нейросети · Poetry':backend?'Backend · Poetry':native?`Локальный Python ${version}`:'Python'}</span>{native?<button className="link" onClick={()=>downloadText(backend||dl?'main.py':`example-python${version.replace('.','')}.py`,code+'\n')}>Скачать .py</button>:<button className="link" onClick={() => setOpen(v => !v)}>{open ? 'Свернуть редактор' : 'Открыть в редакторе'}</button>}</div>
    {open&&!native ? <CodeEditor initial={code}/> : <pre>{code}</pre>}
    {backend&&<BackendEnvironmentSetup/>}
    {dl&&<DlEnvironmentSetup/>}
  </div>;
}

type SqlResult = { columns:string[]; rows:SqlRow[] };

function SqlResultTable({ columns, rows, limit=100 }:SqlResult&{limit?:number}) {
  return <div className="sql-result"><div className="sql-table-scroll"><table><thead><tr>{columns.map((column,index)=><th key={index}>{column}</th>)}</tr></thead><tbody>{rows.slice(0,limit).map((row,index)=><tr key={index}>{row.map((value,cell)=><td key={cell} className={value===null?'sql-null':undefined}>{value===null?'NULL':String(value)}</td>)}</tr>)}</tbody></table></div><small>{rows.length===0?'Нет строк':`Строк: ${rows.length}${rows.length>limit?` · показано ${limit}`:''}`}</small></div>;
}

function SqlDataPanel({dataset}: {dataset:SqlDatasetId}) {
  const data=sqlDatasets[dataset];
  return <details className="sql-data-panel"><summary>Схема и данные · {data.title} ({data.tables.length} таблиц)</summary><p>{data.description}</p><div className="actions"><Button secondary onClick={()=>downloadText(`${dataset}.sql`,sqlDatasetSchema(dataset))}><Download size={15}/> Скачать учебную БД (.sql)</Button></div>{data.tables.map(entry=><details key={entry.name} className="sql-table-detail"><summary><code>{entry.name}</code><span>{entry.rows.length} строк</span></summary><p>{entry.description}</p><pre className="solution">{entry.definition}</pre><SqlResultTable columns={entry.columns} rows={entry.rows}/></details>)}<details><summary>Полный SQL создания и заполнения</summary><pre className="solution">{sqlDatasetSchema(dataset)}</pre></details></details>;
}

function SqlExample({code,dataset,mode}:{code:string;dataset:SqlDatasetId;mode:SqlMode}) {
  const [open,setOpen]=useState(false);
  const [preview,setPreview]=useState('');
  return <div className="markdown-example"><div className="example-bar"><span>SQL · {sqlDatasets[dataset].title}</span><button className="link" onClick={()=>setOpen(value=>!value)}>{open?'Свернуть редактор':'Открыть в SQL-редакторе'}</button></div>{open?<><SqlDataPanel dataset={dataset}/>{mode==='script'&&<label className="sql-preview-label">Запрос показа результата после скрипта (необязательно)<input value={preview} onChange={event=>setPreview(event.target.value)} placeholder="SELECT * FROM table_name ORDER BY id"/></label>}<CodeEditor initial={code} language="sql" sqlDataset={dataset} sqlMode={mode} sqlPreview={mode==='script'?preview.trim()||undefined:undefined}/></>:<pre>{code}</pre>}</div>;
}

function TheoryMarkdown({ markdown, renderMath=false }: {markdown:string;renderMath?:boolean}) {
  return <div className="markdown"><ReactMarkdown remarkPlugins={renderMath?[remarkGfm,remarkMath]:[remarkGfm]} rehypePlugins={renderMath?[rehypeKatex]:[]} components={{
    pre: ({children}) => {
      const code = React.Children.toArray(children)[0];
      if (React.isValidElement<{className?:string;children?:React.ReactNode}>(code) && code.props.className === 'language-python') {
        return <MarkdownExample code={String(code.props.children ?? '').replace(/\n$/, '')}/>;
      }
      if (React.isValidElement<{className?:string;children?:React.ReactNode}>(code) && ['language-python-local','language-python315','language-python-dl','language-python-backend'].includes(code.props.className||'')) {
        return <MarkdownExample native dl={code.props.className==='language-python-dl'} backend={code.props.className==='language-python-backend'} version={code.props.className==='language-python315'?'3.15':'3.14'} code={String(code.props.children ?? '').replace(/\n$/, '')}/>;
      }
      if (React.isValidElement<{className?:string;children?:React.ReactNode}>(code)) {
        const label=code.props.className||'';
        const match=/^language-sql-(script-)?([a-z]+)$/.exec(label);
        if(match&&isSqlDataset(match[2]))return <SqlExample dataset={match[2]} mode={match[1]?'script':'query'} code={String(code.props.children??'').replace(/\n$/,'')}/>;
      }
      return <pre>{children}</pre>;
    },
  }}>{markdown}</ReactMarkdown></div>;
}

function DetailedTheory({ id, progress, update }: {id:string;progress:Progress;update:UpdateProgress}) {
  const detail = lessonDetails[id];
  const [sections, setSections] = useState<LessonSection[]>(detail.sections);
  const [loadError, setLoadError] = useState(false);
  useEffect(() => {
    let active = true;
    loadLessonSections(id).then(loaded => { if (active) setSections(loaded); }).catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [id]);
  const sectionKey = (index:number) => `${id}:${index}`;
  const firstUnread = detail.sections.findIndex((_, i) => !progress.readSections.includes(sectionKey(i)));
  const [selected, setSelected] = useState(firstUnread < 0 ? 0 : firstUnread);
  const pendingScroll = useRef(false);
  const count = detail.sections.filter((_, i) => progress.readSections.includes(sectionKey(i))).length;
  const isRead = progress.readSections.includes(sectionKey(selected));
  const section = sections[selected];
  useEffect(() => {
    if (pendingScroll.current) {
      pendingScroll.current = false;
      document.getElementById('core-section-content')?.scrollIntoView({block:'start'});
    }
  }, [selected]);
  function navigate(index:number) {
    if (index === selected) {
      document.getElementById('core-section-content')?.scrollIntoView({block:'start'});
      return;
    }
    pendingScroll.current = true;
    setSelected(index);
  }
  function finish() {
    update(p=>({...p, readSections:add(p.readSections, sectionKey(selected))}));
    if (selected < detail.sections.length - 1) navigate(selected + 1);
  }
  return <div className="core-theory">
    <div className="core-intro"><span className="status ready">Подробная глава · {detail.version || 'Python 3.14'}</span><h2>Что будет освоено</h2><ul>{detail.objectives.map(goal => <li key={goal}>{goal}</li>)}</ul><div className="core-progress"><span>{count} из {detail.sections.length} разделов прочитано</span><Meter value={pct(count, detail.sections.length)}/></div></div>
    <div className="chapter-sections"><h3>Содержание урока</h3><div className="chapter-section-grid" role="navigation" aria-label="Разделы урока">{detail.sections.map((item, index)=><button key={index} aria-current={index===selected?'step':undefined} className={`chapter-section ${index===selected?'selected':''}`} onClick={()=>navigate(index)}><span className="chapter-number">{progress.readSections.includes(sectionKey(index))?<Check size={14}/>:index+1}</span><span>{item.title}</span></button>)}</div></div>
    <section key={`${id}:${selected}`} id="core-section-content" className="core-section-content"><div className="section-heading"><h2>{section.title}</h2><span className="status">{selected+1} / {detail.sections.length}</span></div>{section.markdown?<TheoryMarkdown markdown={section.markdown} renderMath={['math','stats','ml','dl'].includes(topicById[id].area)}/>:<p>{loadError?'Не удалось загрузить конспект. Обнови страницу.':'Загрузка раздела…'}</p>}<div className="section-controls"><Button secondary disabled={selected===0} onClick={()=>navigate(selected-1)}><ArrowLeft size={16}/> Предыдущий раздел</Button><Button disabled={!section.markdown||(isRead&&selected===detail.sections.length-1)} onClick={finish}>{isRead?(selected===detail.sections.length-1?'Раздел прочитан':'Следующий раздел'):'Прочитано'} {selected===detail.sections.length-1?<Check size={16}/>:<ArrowRight size={16}/>}</Button></div></section>
    <LearningExperiment topic={id}/>{['seaborn','plotly','dashboards'].includes(id)&&<VisualSetup/>}<details className="lesson-sources"><summary>Источники и документация</summary>{detail.provenance&&<p>Конспект пользователя из {detail.provenance}. Кодовые ячейки перенесены как редактируемые примеры и могут использовать результаты предыдущих ячеек.</p>}<ul>{detail.sources.map(source=><li key={source.href}><a href={source.href} target="_blank" rel="noreferrer">{source.label} ↗</a></li>)}</ul></details>
  </div>;
}
function Button({ children, onClick, secondary=false, disabled=false }: {children: React.ReactNode; onClick:()=>void; secondary?:boolean; disabled?:boolean}) { return <button className={`button ${secondary?'secondary':''}`} disabled={disabled} onClick={onClick}>{children}</button>; }
function Meter({ value }: {value:number}) { return <div className="meter" role="progressbar" aria-label="Прогресс" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><span style={{width:`${value}%`}}/></div>; }
function PageTitle({ title, children }: {title:string;children?:React.ReactNode}) { return <header className="page-title"><h1>{title}</h1>{children&&<p>{children}</p>}</header>; }
function Status({ topic, progress }: {topic:Topic;progress:Progress}) { return progress.studied.includes(topic.id) ? <span className="status complete"><CircleCheck size={14}/> Изучено</span> : lessonDetails[topic.id] ? <span className="status ready">Подробно</span> : lessonById[topic.id] ? <span className="status ready">Доступно</span> : <span className="status planned">В программе</span>; }
function TopicRow({ topic, progress }: {topic:Topic;progress:Progress}) {
  const detail = lessonDetails[topic.id];
  const read = detail?.sections.filter((_,i)=>progress.readSections.includes(`${topic.id}:${i}`)).length ?? 0;
  return <button className="topic-row" onClick={()=>go(`lesson/${topic.id}`)}><span><strong>{topic.title}</strong><small>{topic.description}</small>{detail&&<small className="topic-detail">{read}/{detail.sections.length} разделов · {exercises.filter(e=>e.topic===topic.id).length} задач · ~{topic.minutes} мин</small>}</span><Status topic={topic} progress={progress}/><ChevronRight size={18}/></button>;
}

function Dashboard({ progress }: {progress:Progress}) {
  const completed = bootIds.filter(id=>progress.studied.includes(id)).length;
  const last = [...progress.readSections].reverse().map(key=>key.split(':')[0])
    .find(id=>topicById[id]&&!progress.studied.includes(id));
  const next = last || bootIds.find(id=>!progress.studied.includes(id)) || bootIds[0];
  return <><PageTitle title="Твоя траектория">{areas.length} глав · {topics.length} тем · {exercises.length} задач</PageTitle><section className="hero"><div className="hero-main"><div className="hero-label"><Brain size={16}/> ПРИОРИТЕТНЫЙ МАРШРУТ</div><h2>Подготовка<br/>к Avito DS Bootcamp</h2><p>Classic ML + LLM. Python, математический фундамент, задачи на кодинг и теория машинного обучения.</p><div className="actions"><Button onClick={()=>go('roadmaps/bootcamp')}>Открыть маршрут <ArrowRight size={17}/></Button><Button secondary onClick={()=>go(`lesson/${next}`)}>{last?'Продолжить · '+topicById[next].title:'Перейти к уроку'}</Button></div></div><div className="hero-progress"><div className="orbit"><span>{pct(completed,bootIds.length)}<small>%</small></span><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="53" fill="none" stroke="currentColor" strokeWidth="6" opacity=".17"/><circle cx="60" cy="60" r="53" fill="none" stroke="currentColor" strokeWidth="6" strokeDasharray={`${pct(completed,bootIds.length)*3.33} 333`} strokeLinecap="round" transform="rotate(-90 60 60)"/></svg></div><strong>{completed} из {bootIds.length} тем</strong><small>План на 2 часа в день</small></div></section><div className="stats-grid"><div className="stat"><Braces/><span><b>{progress.studiedApi.length}</b><small>Изучено API</small></span></div><div className="stat"><BookOpen/><span><b>{progress.studied.length}</b><small>Изучено тем</small></span></div><div className="stat"><Code2/><span><b>{progress.solved.length}</b><small>Решено задач</small></span></div><div className="stat"><ListChecks/><span><b>{Object.values(progress.answers).filter(Boolean).length}</b><small>Верных ответов</small></span></div></div><div className="section-heading"><h2>Направления обучения</h2><button className="link" onClick={()=>go('learn')}>Все направления <ArrowRight size={16}/></button></div><div className="area-grid">{areas.map(a=>{const Icon=icons[a.icon];const list=topics.filter(t=>t.area===a.id);const study=list.filter(t=>progress.studied.includes(t.id)).length;return <button key={a.id} className="area-card" onClick={()=>go(`learn/${a.id}`)}><div className={`area-icon ${a.id}`}><Icon size={22}/></div><strong>{a.title}</strong><p>{a.description}</p><div className="area-bottom"><small>{study} / {list.length} тем</small><ArrowRight size={16}/></div><Meter value={pct(study,list.length)}/></button>})}</div></>;
}

function Learning({ area, progress }: {area?:string;progress:Progress}) {
  const selected=areas.find(a=>a.id===area);
  return <><PageTitle title={selected?.title||'Обучение'}>{selected?.description||'Выбирай направление и переходи к нужным темам.'}</PageTitle>
    <div className="chips chapter-navigation" role="navigation" aria-label="Учебные главы"><button className={`chip ${!area?'selected':''}`} onClick={()=>go('learn')}>Все главы</button>{areas.map(a=><button key={a.id} className={`chip ${area===a.id?'selected':''}`} onClick={()=>go(`learn/${a.id}`)}>{a.title}</button>)}</div>
    {areas.filter(a=>!area||a.id===area).map(a=>{
      const chapter=topics.filter(t=>t.area===a.id);
      const detailed=chapter.filter(t=>lessonDetails[t.id]);
      const sections=detailed.reduce((n,t)=>n+lessonDetails[t.id].sections.length,0);
      const tasks=exercises.filter(e=>chapter.some(t=>t.id===e.topic));
      const completed=chapter.filter(t=>progress.studied.includes(t.id)).length;
      return <section className="panel topic-section" key={a.id}>
        <div className="section-heading"><h2>{a.title}</h2><small>{completed} из {chapter.length} изучено</small></div>
        <Meter value={pct(completed,chapter.length)}/>
        <div className="chapter-metrics"><span><b>{chapter.filter(t=>lessonById[t.id]).length}</b> уроков доступны</span>{sections>0&&<span><b>{sections}</b> подробных разделов</span>}<span><b>{tasks.length}</b> практических задач</span>{tasks.some(t=>t.kind==='Лабораторная')&&<span><b>{tasks.filter(t=>t.kind==='Лабораторная').length}</b> лабораторных</span>}</div>
        {chapter.map(t=><TopicRow key={t.id} topic={t} progress={progress}/>)}
      </section>;
    })}</>;
}
function Quiz({question,id,progress,onAnswer}: {question:Question;id:string;progress:Progress;onAnswer:(id:string,correct:boolean)=>void}) { const [answer,setAnswer]=useState('');const [result,setResult]=useState<boolean|null>(null);const input=useRef<HTMLInputElement>(null);function submit(){const correct=question.options?answer===question.answer:question.math?mathAnswerMatches(answer,question.answer,question.tolerance):answerMatches(answer,question.answer);setResult(correct);onAnswer(id,correct);}function symbol(s:string){const el=input.current;const start=el?.selectionStart??answer.length;const end=el?.selectionEnd??start;setAnswer(answer.slice(0,start)+s+answer.slice(end));setResult(null);requestAnimationFrame(()=>{el?.focus();el?.setSelectionRange(start+s.length,start+s.length);});}return <div className="question"><p>{question.prompt}</p>{question.options?<div className="options">{question.options.map(opt=><button key={opt} className={`option ${answer===opt?'chosen':''}`} onClick={()=>{setAnswer(opt);setResult(null)}}>{opt}</button>)}</div>:<><input ref={input} className="answer-input" placeholder="Введи ответ" value={answer} onChange={e=>{setAnswer(e.target.value);setResult(null)}} onKeyDown={e=>{if(e.key==='Enter'&&answer.trim())submit()}}/>{question.math&&<div className="math-keys" aria-label="Математическая клавиатура">{['−','+','×','÷','/','^','²','sqrt(','π','e','ln(','exp(',';', '|','(',')'].map(s=><button key={s} onClick={()=>symbol(s)}>{s}</button>)}</div>}{question.math&&<p className="math-input-hint">Можно вводить обычными символами: 1/2, 2^3, sqrt(2), ln(2), pi. Вектор: 1;2. Матрица: 1;2 | 3;4.</p>}</>}<div className="actions"><Button secondary disabled={!answer.trim()} onClick={submit}>Проверить</Button>{progress.answers[id]&&<span className="status complete"><Check size={14}/> Засчитано</span>}</div>{result!==null&&<div className={`feedback ${result?'correct':'wrong'}`}><strong>{result?'Верно!':'Проверь решение'}</strong><p>{question.explanation}</p></div>}</div> }

function CodeEditor({initial,language='python',exercise,onSolved,draft,onDraft,sqlDataset,sqlMode,sqlPreview}: {initial:string;language?:'python'|'sql';exercise?:Exercise;onSolved?:()=>void;draft?:string;onDraft?:(code:string)=>void;sqlDataset?:SqlDatasetId;sqlMode?:SqlMode;sqlPreview?:string}) {
  const [code,setCode]=useState(draft??initial);
  const [figures,setFigures]=useState<string[]>([]);
  const [output,setOutput]=useState(''),[status,setStatus]=useState('idle');
  const [sqlResult,setSqlResult]=useState<SqlResult|null>(null);
  const [revealed,setRevealed]=useState(false),[hint,setHint]=useState(false);
  const worker=useRef<Worker|null>(null),timeout=useRef<number|null>(null);
  const dataset=exercise?.sqlDataset??sqlDataset??'legacy';
  const mode=exercise?.sqlMode??sqlMode??'query';
  useEffect(()=>()=>{worker.current?.terminate();if(timeout.current!==null)clearTimeout(timeout.current)},[]);
  function updateCode(value:string){setCode(value);onDraft?.(value)}
  function stop(){
    worker.current?.terminate();worker.current=null;
    if(timeout.current!==null)clearTimeout(timeout.current);
    timeout.current=null;
    setStatus('idle');setOutput('Выполнение остановлено.');
  }
  function startTimeout(loading:boolean){
    if(timeout.current!==null)clearTimeout(timeout.current);
    timeout.current=window.setTimeout(()=>{
      stop();
      setOutput(loading?'Загрузка Python и библиотек заняла слишком много времени. Проверь подключение к интернету и повтори запуск.':'Превышено время выполнения. Можно повторить запуск.');
    },loading?300000:120000);
  }
  function run(check=false){
    if(!worker.current)worker.current=new Worker(`${import.meta.env.BASE_URL}python-worker.mjs`,{type:'module'});
    setStatus('loading');setOutput('');setFigures([]);setSqlResult(null);
    worker.current.onmessage=({data})=>{
      setStatus(data.status);
      if(data.status==='running')startTimeout(false);
      if(data.status==='done'){
        if(timeout.current!==null)clearTimeout(timeout.current);
        timeout.current=null;
        setOutput(data.output||'Выполнение завершено.');
        setFigures(data.figures??[]);
        setSqlResult(data.sqlResult??null);
        if(check&&data.ok)onSolved?.();
      }
    };
    worker.current.onerror=e=>{
      if(timeout.current!==null)clearTimeout(timeout.current);
      timeout.current=null;
      setOutput(`Ошибка среды выполнения. ${e.message||'Проверь подключение к интернету и попробуй снова.'}`);
      setStatus('done');worker.current?.terminate();worker.current=null;
    };
    worker.current.postMessage({code,language,tests:check?exercise?.tests:undefined,schema:language==='sql'?sqlDatasetSchema(dataset):undefined,sqlMode:mode,sqlPreview:exercise?.sqlPreview??sqlPreview,sqlVariants:language==='sql'&&check?sqlDatasetVariants(dataset):undefined});
    startTimeout(true);
  }
  const busy=status==='loading'||status==='running';
  return <div className="editor-wrap">
    <div className="editor-header"><span><FileCode2 size={16}/>{language==='sql'?(mode==='script'?'script.sql':'query.sql'):'solution.py'}</span><button className="link" onClick={()=>updateCode(initial)}>Сбросить код</button></div>
    <textarea className="code-editor" spellCheck={false} aria-label="Редактор кода" value={code} onChange={event=>updateCode(event.target.value)} onKeyDown={event=>{if(event.key==='Tab'){event.preventDefault();const el=event.currentTarget;const start=el.selectionStart;updateCode(code.slice(0,start)+'    '+code.slice(el.selectionEnd));requestAnimationFrame(()=>{el.selectionStart=el.selectionEnd=start+4})}}}/>
    {language==='sql'&&<div className="sql-editor-note">SQLite · {mode==='script'?'SQL-скрипт с несколькими командами':'Один запрос SELECT/CTE/EXPLAIN'} · свежая база при каждом запуске</div>}
    <div className="editor-actions"><Button disabled={busy} onClick={()=>run()}><Play size={16}/> Запустить</Button>{exercise&&<Button secondary disabled={busy} onClick={()=>run(true)}><Check size={16}/> Проверить решение</Button>}{busy&&<Button secondary onClick={stop}>Остановить</Button>}</div>
    <div className="console"><div className="console-title">Вывод {busy&&<span>{status==='loading'?'Загрузка Python и библиотек…':'Выполнение…'}</span>}</div><pre role="status">{output||'Результат выполнения появится здесь.'}</pre></div>
    {figures.map((png,i)=><figure className="plot-output" key={i}>
      <img src={'data:image/png;base64,'+png} alt={'График Python '+(i+1)}/>
      <figcaption><a download={'devpath-'+(i+1)+'.png'} href={'data:image/png;base64,'+png}>Скачать график {i+1} · PNG</a></figcaption>
    </figure>)}
    {sqlResult&&<div className="sql-output"><h3>{mode==='script'?'Состояние после скрипта':'Результат запроса'}</h3><SqlResultTable {...sqlResult}/>{sqlResult.rows.length>0&&<button className="link" onClick={()=>{const csv=[sqlResult.columns,...sqlResult.rows].map(row=>row.map(value=>'"'+String(value??'').replaceAll('"','""')+'"').join(',')).join('\n');downloadText('result.csv','\ufeff'+csv,'text/csv;charset=utf-8')}}>Скачать результат CSV</button>}</div>}
    {exercise&&<div className="task-help"><button className="link" onClick={()=>setHint(!hint)}>{hint?'Скрыть подсказку':'Подсказка'}</button><button className="link" onClick={()=>setRevealed(!revealed)}>{revealed?'Скрыть решение':'Посмотреть решение'}</button>{hint&&<p className="note">{exercise.hint}</p>}{revealed&&<><pre className="solution">{exercise.solution}</pre>{exercise.analysis&&<p className="note"><strong>Разбор. </strong>{exercise.analysis}</p>}</>}</div>}
  </div>;
}
function LessonPage({ id, progress, update }: {id:string;progress:Progress;update:UpdateProgress}) {
  const [tab, setTab] = useState<'theory'|'practice'|'quiz'>('theory');
  const topic = topicById[id];
  if (!topic) return <PageTitle title="Тема отсутствует"/>;
  const lesson = lessonById[id];
  const related = exercises.filter(e => e.topic === id);
  const nextIds = topics.filter(t => t.prerequisites.includes(id));
  const chapter = topics.filter(t => t.area === topic.area);
  const index = chapter.findIndex(t => t.id === id);
  const correctAnswers = lesson?.questions.filter((_, i) => progress.answers[`${id}:${i}`]).length || 0;
  return <>
    <div className="lesson-breadcrumb"><button className="back" onClick={()=>go(`learn/${topic.area}`)}><ArrowLeft size={17}/> {areas.find(a=>a.id===topic.area)?.title}</button><span>Тема {index+1} из {chapter.length}</span></div>
    <PageTitle title={topic.title}>{topic.description}</PageTitle>
    <div className="lesson-layout">
      <article className="panel lesson-content">
        <div className="lesson-top"><Status topic={topic} progress={progress}/><span><Timer size={15}/> ~{topic.minutes} мин</span></div>
        {lesson ? <>
          <div className="tabs lesson-tabs" role="navigation" aria-label="Режим урока"><button className={tab==='theory'?'active':''} onClick={()=>setTab('theory')}>Теория</button><button className={tab==='practice'?'active':''} onClick={()=>setTab('practice')}>Практика <span>{related.length}</span></button><button className={tab==='quiz'?'active':''} onClick={()=>setTab('quiz')}>Проверка понимания <span>{correctAnswers}/{lesson.questions.length}</span></button></div>
          {tab==='theory' && <>{lessonDetails[id] ? <DetailedTheory id={id} progress={progress} update={update}/> : <><TheoryMarkdown markdown={lesson.theory}/><LearningExperiment topic={id}/><a className="source" href={lesson.source} target="_blank" rel="noreferrer">Первоисточник ↗</a>{lesson.example&&<><h2>Интерактивный пример</h2><CodeEditor initial={lesson.example}/></>}</>}<div className="actions lesson-end"><Button secondary onClick={()=>setTab('practice')}>К практическим заданиям <ArrowRight size={16}/></Button><Button onClick={()=>setTab('quiz')}>Проверить понимание</Button></div></>}
          {tab==='practice' && <><h2>Задачи по теме</h2>{related.length ? related.map(e => <button key={e.id} className="exercise-row" onClick={()=>go(`task/${e.id}`)}><span className="area-icon"><Code2 size={20}/></span><span className="grow"><strong>{e.title}</strong><small>{e.kind} · {e.difficulty}</small></span>{progress.solved.includes(e.id)&&<CircleCheck size={18} className="green"/>}<ChevronRight size={18}/></button>) : <p className="note">Для экспериментов открой песочницу.</p>}</>}
          {tab==='quiz' && <><h2>Проверка понимания</h2>{lesson.questions.map((question,index)=><Quiz key={index} id={`${id}:${index}`} question={question} progress={progress} onAnswer={(qid,correct)=>update(p=>({...p,answers:{...p.answers,[qid]:p.answers[qid]||correct},mistakes:correct?p.mistakes:{...p.mistakes,[qid]:(p.mistakes[qid]||0)+1}}))}/>)}</>}
          <div className="lesson-complete-row"><Button disabled={progress.studied.includes(id)} onClick={()=>update(p=>({...p,studied:add(p.studied,id)}))}><CircleCheck size={17}/>{progress.studied.includes(id)?'Тема изучена':'Отметить тему изученной'}</Button>{index+1<chapter.length&&<Button secondary onClick={()=>go(`lesson/${chapter[index+1].id}`)}>Следующая тема <ArrowRight size={16}/></Button>}</div>
        </> : <div className="note">Тема включена в учебную программу. Подробный урок будет добавлен на следующем этапе. Доступны связанные темы и их зависимости.</div>}
      </article>
      <aside className="lesson-aside">
        <div className="panel"><h3>Перед этой темой</h3>{topic.prerequisites.length ? topic.prerequisites.map(key=><button key={key} className="side-topic" onClick={()=>go(`lesson/${key}`)}>{progress.studied.includes(key)?<Check size={16}/>:<span className="dot"/>}{topicById[key]?.title}<ChevronRight size={14}/></button>) : <small>Тема доступна с начала обучения.</small>}</div>
        {related.length>0&&<div className="panel"><h3>Практика к теме</h3>{related.map(e=><button className="side-topic" key={e.id} onClick={()=>go(`task/${e.id}`)}><Code2 size={16}/>{e.title}<ChevronRight size={14}/></button>)}</div>}
        {nextIds.length>0&&<div className="panel"><h3>Куда двигаться дальше</h3>{nextIds.map(t=><button className="side-topic" key={t.id} onClick={()=>go(`lesson/${t.id}`)}>{t.title}<ChevronRight size={14}/></button>)}</div>}
      </aside>
    </div>
  </>;
}
function Roadmaps({mode,progress}:{mode?:string;progress:Progress}){const boot=mode==='bootcamp';const [selection,setSelection]=useState('linear');const selected=topicById[selection];return <><PageTitle title="Роадмапы">Планируй обучение по зависимостям и цели.</PageTitle><div className="tabs"><button className={!boot?'active':''} onClick={()=>go('roadmaps')}>Основной маршрут</button><button className={boot?'active':''} onClick={()=>go('roadmaps/bootcamp')}>Avito DS Bootcamp</button></div>{boot?<><div className="panel roadmap-overview"><div><h2>Classic ML + LLM</h2><p>Резервный трек NLP + LLM. Сначала Python и математический фундамент, затем Classic ML и пробное интервью.</p><small>Дедлайн подготовки — до 15 января · 2 часа в рабочий день, больше на праздниках.</small></div><div><b>{pct(bootIds.filter(id=>progress.studied.includes(id)).length,bootIds.length)}%</b><Meter value={pct(bootIds.filter(id=>progress.studied.includes(id)).length,bootIds.length)}/></div></div><div className="roadmap-list">{bootcampStages.map((stage,index)=><section className="road-stage" key={stage.title}><div className="stage-index">{index+1}</div><div className="panel"><h2>{stage.title}</h2><p>{stage.description}</p><Meter value={pct(stage.ids.filter(id=>progress.studied.includes(id)).length,stage.ids.length)}/><div className="road-topics">{stage.ids.map(id=><TopicRow key={id} topic={topicById[id]} progress={progress}/>)}</div></div></section>)}</div><Button onClick={()=>go('interview')}>К тренировке интервью <ArrowRight size={17}/></Button></>:<><div className="panel"><h2>Как связаны направления</h2><p>Выбери тему в схеме, чтобы увидеть необходимые знания и продолжение маршрута.</p><div className="dependency-map">{[['Основы',['syntax','objects','algebra','git']],['Фундамент',['numbers','strings','collections','functions','functions-graphs','combinatorics','linear']],['Математический аппарат',['matrix-analysis','linear-systems','linear-advanced','svd-pca','limits','calculus','integrals','probability']],['Анализ и вычисления',['complexity','patterns','multivariate','optimization','numerical-optimization','distributions','joint-distributions','sql-basics','http']],['Прикладные навыки',['limit-theorems','information','sampling','descriptive','estimation','hypotheses','test-selection','resampling','power','experiments','multiple','cuped','product','retention','numpy','fastapi']],['Специализация',['pandas','joins-data','group-data','eda','features','time-data','feature-store','ml-foundations','regression','classification','unsupervised']],['Дальнейшее развитие',['metrics','trees','boosting','neural','transformers']]].map(([label,ids],i)=><div className="map-lane" key={String(label)}><h4>{label}</h4>{(ids as string[]).map(id=><button className={`map-node ${selection===id?'active':''} ${progress.studied.includes(id)?'finished':''}`} key={id} onClick={()=>setSelection(id)}>{topicById[id].title}{progress.studied.includes(id)&&<Check size={16}/>}</button>)}{i<6&&<ArrowDown className="lane-arrow" size={18}/>}</div>)}</div><div className="selected-node"><div><h3>{selected.title}</h3><small>{selected.description}</small><div className="related-links">{selected.prerequisites.map(id=><button key={id} className="chip" onClick={()=>setSelection(id)}>← {topicById[id].title}</button>)}{topics.filter(t=>t.prerequisites.includes(selection)).map(t=><button className="chip" key={t.id} onClick={()=>setSelection(t.id)}>{t.title} →</button>)}</div></div><Button onClick={()=>go(`lesson/${selection}`)}>Открыть тему <ArrowRight size={16}/></Button></div></div><div className="section-heading"><h2>Полная карта</h2></div><div className="area-grid">{areas.map(a=><button className="area-card" key={a.id} onClick={()=>go(`learn/${a.id}`)}><strong>{a.title}</strong><p>{a.description}</p><small>{topics.filter(t=>t.area===a.id).length} тем</small></button>)}</div></>}</>}

function Practice({progress}:{progress:Progress}) {
  const [filter,setFilter]=useState('Все');
  const [area,setArea]=useState('Все');
  const [query,setQuery]=useState('');
  const options=['Все','Учебная','Рабочая','Лайвкодинг','Лабораторная','SQL','Локальный Python'];
  const list=exercises.filter(e=>(filter==='Все'||filter===e.kind||filter==='SQL'&&e.language==='sql'||filter==='Локальный Python'&&e.environment==='native')&&(area==='Все'||topicById[e.topic].area===area)&&`${e.title} ${e.prompt} ${topicById[e.topic].title}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <><PageTitle title="Практика">Решай учебные упражнения и задачи из разработки.</PageTitle><div className="filterbar"><div className="chips">{options.map(o=><button className={`chip ${filter===o?'selected':''}`} key={o} onClick={()=>setFilter(o)}>{o}</button>)}</div><input className="search-input" placeholder="Найти задачу" value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="practice-chapter"><label>Глава<select value={area} onChange={e=>setArea(e.target.value)}><option value="Все">Все главы</option>{areas.filter(a=>exercises.some(e=>topicById[e.topic].area===a.id)).map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</select></label><small>Найдено {list.length} задач</small></div><div className="panel">{list.length?list.map(e=><button key={e.id} onClick={()=>go(`task/${e.id}`)} className="exercise-row"><span className="area-icon"><Code2 size={21}/></span><span className="grow"><strong>{e.title}</strong><small>{topicById[e.topic].title} · {e.kind}{e.environment==='native'?' · Локальный Python':''}</small></span><span className="status">{e.difficulty}</span>{progress.solved.includes(e.id)&&<CircleCheck className="green" size={20}/>}<ChevronRight size={18}/></button>):<p>Задач не найдено.</p>}</div></>;
}
function NativeTaskEditor({ task, draft, onDraft, onSolved }: {task:Exercise;draft?:string;onDraft:(code:string)=>void;onSolved:()=>void}) {
  const [code,setCode]=useState(draft??task.starter);
  const [message,setMessage]=useState('');
  const [hint,setHint]=useState(false);
  const [solution,setSolution]=useState(false);
  const reportInput=useRef<HTMLInputElement>(null);
  function change(value:string) { setCode(value);onDraft(value);setMessage(''); }
  async function importReport(event:React.ChangeEvent<HTMLInputElement>) {
    try {
      const file=event.target.files?.[0];
      if (!file) return;
      const value=JSON.parse(await file.text());
      if (!validateLocalTaskReport(value,task,code)) throw new Error('Отчёт не соответствует этой задаче или текущей версии решения. Скачай файл заново и повтори запуск.');
      setMessage('Проверки пройдены. Решение засчитано.');
      onSolved();
    } catch (error) { setMessage(error instanceof Error?error.message:String(error)); }
    finally { event.target.value=''; }
  }
  return <div className="native-task">
    <div className="note"><strong>{task.profile==='dl'?'Нейросети · Poetry и CPython 3.14':task.profile==='backend'?'Backend · Poetry и CPython 3.14':'Локальный CPython 3.14+'}</strong><p>{task.profile==='dl'?'Для этой задачи нужна учебная среда нейросетей.':task.profile==='backend'?'Задача выполняется с настоящими серверными библиотеками и тестами.':'Здесь требуются возможности операционной системы.'} Напиши решение, скачай проверочный .py и запусти его командой ниже в папке задания. Успешный запуск создаст JSON-отчёт. Импортируй его, чтобы засчитать задачу.</p></div>
    {task.profile==='dl'&&<DlEnvironmentSetup/>}{task.profile==='backend'&&<BackendEnvironmentSetup/>}<div className="editor-wrap"><div className="editor-header"><span><FileCode2 size={16}/> {task.id}.py</span><button className="link" onClick={()=>change(task.starter)}>Сбросить код</button></div><textarea className="code-editor" aria-label="Редактор локального решения" value={code} spellCheck={false} onChange={event=>change(event.target.value)} onKeyDown={event=>{if(event.key!=='Tab')return;event.preventDefault();const el=event.currentTarget;const start=el.selectionStart;change(code.slice(0,start)+'    '+code.slice(el.selectionEnd));requestAnimationFrame(()=>{el.selectionStart=el.selectionEnd=start+4})}}/>
      <div className="editor-actions"><Button onClick={()=>downloadText(`${task.id}.py`,createLocalTaskScript(task,code))}><Download size={16}/> Скачать решение с тестами</Button><Button secondary onClick={()=>reportInput.current?.click()}><Upload size={16}/> Импортировать отчёт</Button><input type="file" accept="application/json,.json" hidden ref={reportInput} onChange={importReport}/></div>
    </div>
    <div className="panel native-command"><h3>Команда запуска</h3><code>{task.profile?'poetry run python':'python'} {task.id}.py</code><p>Ожидаемый файл {task.id}-result.json. Тесты должны выполниться без исключений. Это локальная самопроверка.</p>{message&&<div className="feedback" role="status">{message}</div>}</div>
    <div className="task-help"><button className="link" onClick={()=>setHint(v=>!v)}>{hint?'Скрыть подсказку':'Подсказка'}</button><button className="link" onClick={()=>setSolution(v=>!v)}>{solution?'Скрыть решение':'Посмотреть решение'}</button>{hint&&<p className="note">{task.hint}</p>}{solution&&<><pre className="solution">{task.solution}</pre>{task.analysis&&<p className="note"><strong>Разбор. </strong>{task.analysis}</p>}</>}</div>
  </div>;
}

function LiveCodingTimer() {
  const [minutes,setMinutes]=useState(25);
  const [elapsed,setElapsed]=useState(0);
  const [startedAt,setStartedAt]=useState<number|null>(null);
  const [now,setNow]=useState(0);
  useEffect(()=>{
    if(startedAt===null)return;
    const timer=window.setInterval(()=>setNow(Date.now()),250);
    return ()=>window.clearInterval(timer);
  },[startedAt]);
  const seconds=Math.floor((elapsed+(startedAt===null?0:Math.max(0,now-startedAt)))/1000);
  const remaining=minutes*60-seconds;
  const time=Math.abs(remaining);
  function toggle(){
    const timestamp=Date.now();
    if(startedAt===null){setNow(timestamp);setStartedAt(timestamp);}
    else {setElapsed(value=>value+timestamp-startedAt);setStartedAt(null);}
  }
  return <section className="panel"><div className="section-heading"><h2>Тренировка лайвкодинга</h2><span className="status"><Timer size={16}/> <span aria-label="Время таймера">{remaining<0?'+':''}{Math.floor(time/60)}:{String(time%60).padStart(2,'0')}</span></span></div>
    <p>Перед написанием кода сформулируй идею и ограничения. После реализации проверь граничные случаи, объясни корректность и сложность.</p>
    <div className="actions live-timer-controls"><label>Лимит <select value={minutes} onChange={event=>setMinutes(Number(event.target.value))} disabled={startedAt!==null}>{[15,25,35,45].map(value=><option key={value} value={value}>{value} мин</option>)}</select></label><Button onClick={toggle}>{startedAt!==null?'Пауза':elapsed?'Продолжить':'Запустить таймер'}</Button><Button secondary onClick={()=>{setStartedAt(null);setElapsed(0)}}>Сбросить таймер</Button></div>
    {remaining<=0&&<p role="status">Лимит исчерпан. Можно закончить решение и оценить затраченное время.</p>}
  </section>;
}

function TaskPage({ id, progress, update }: {id:string;progress:Progress;update:UpdateProgress}) {
  const task = exercises.find(t=>t.id===id);
  if (!task) return <PageTitle title="Задача отсутствует"/>;
  const guide=coreLabGuides[id]||advancedLabGuides[id]||algorithmLabGuides[id]||backendLabGuides[id]||sqlLabGuides[id as keyof typeof sqlLabGuides]||mathLabGuides[id]||statsLabGuides[id]||dataLabGuides[id]||mlLabGuides[id]||dlLabGuides[id]||finalLabGuides[id];
  return <>
    <button className="back" onClick={()=>go('practice')}><ArrowLeft size={16}/> Практика</button>
    <PageTitle title={task.title}>{task.kind} · {task.difficulty} · {task.language.toUpperCase()}{guide&&` · ~${guide.minutes} мин`}</PageTitle>
    {task.kind==='Лайвкодинг'&&<LiveCodingTimer key={id}/>}
    {guide&&<div className="panel lab-guide"><h2>Рабочий сценарий</h2><p>{guide.context}</p><div className="lab-guide-grid"><section><h3>Этапы реализации</h3><ol>{guide.stages.map(stage=><li key={stage}>{stage}</li>)}</ol></section><section><h3>Критерии приёмки</h3><ul>{guide.acceptance.map(item=><li key={item}>{item}</li>)}</ul></section></div><details><summary>Пример входных данных и результата</summary><pre className="solution">{guide.sample}</pre></details></div>}
    <div className="panel"><h2>Условие задачи</h2><p>{task.prompt}</p>{task.language==='sql'&&<SqlDataPanel dataset={task.sqlDataset??'legacy'}/>}<p><button className="link" onClick={()=>go(`lesson/${task.topic}`)}>Связанная тема: {topicById[task.topic].title}</button></p>{progress.solved.includes(id)&&<p className="status complete"><CircleCheck size={16}/> Задача решена</p>}{task.environment==='native'?<NativeTaskEditor key={id} task={task} draft={progress.drafts[id]} onDraft={code=>update(p=>({...p,drafts:{...p.drafts,[id]:code}}))} onSolved={()=>update(p=>({...p,solved:add(p.solved,id)}))}/>:<CodeEditor key={id} initial={task.starter} language={task.language} exercise={task} draft={progress.drafts[id]} onDraft={code=>update(p=>({...p,drafts:{...p.drafts,[id]:code}}))} onSolved={()=>update(p=>({...p,solved:add(p.solved,id)}))}/>}</div>
  </>;
}
function Interview({progress,update}:{progress:Progress;update:UpdateProgress}) {
  const [scope,setScope]=useState<'all'|'sql'|'python'>('all');
  const [started,setStarted]=useState(false),[index,setIndex]=useState(0),[seconds,setSeconds]=useState(0);
  const relevant=(id:string)=>scope==='sql'?topicById[id]?.area==='sql':scope==='python'?['python','advanced','algorithms'].includes(topicById[id]?.area):bootIds.includes(id);
  const list=lessons.filter(lesson=>relevant(lesson.id)).flatMap(lesson=>lesson.questions.map((q,i)=>({q,id:`${lesson.id}:${i}`,topic:lesson.id})));
  const coding=exercises.filter(exercise=>exercise.kind==='Лайвкодинг'&&(scope==='all'||scope==='sql'&&exercise.language==='sql'||scope==='python'&&relevant(exercise.topic)));
  useEffect(()=>{if(!started)return;const timer=setInterval(()=>setSeconds(value=>value+1),1000);return()=>clearInterval(timer)},[started]);
  const current=list[index];
  function selectScope(value:typeof scope){setScope(value);setStarted(false);setIndex(0);setSeconds(0)}
  return <><PageTitle title="Собеседования">Теоретические вопросы и задачи с таймером.</PageTitle><div className="panel"><div className="actions"><Button secondary={scope!=='all'} onClick={()=>selectScope('all')}>Avito DS Bootcamp</Button><Button secondary={scope!=='sql'} onClick={()=>selectScope('sql')}>SQL-собеседование</Button><Button secondary={scope!=='python'} onClick={()=>selectScope('python')}>Python и алгоритмы</Button></div></div><div className="panel interview-banner"><Timer size={34}/><div><h2>{scope==='sql'?'SQL · пробная секция':scope==='python'?'Python · пробная секция':'Avito DS Bootcamp · пробная секция'}</h2><p>{list.length} вопросов из доступных уроков. Отвечай без подсказок, а затем переходи к лайвкодингу.</p></div><Button onClick={()=>{setStarted(!started);if(!started){setIndex(0);setSeconds(0)}}}>{started?'Завершить':'Начать тренировку'}</Button></div>{started&&current&&<section className="panel"><div className="section-heading"><h2>Вопрос {index+1} / {list.length}</h2><span className="status"><Timer size={15}/>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</span></div><p>{topicById[current.topic].title}</p><Quiz key={current.id} question={current.q} id={current.id} progress={progress} onAnswer={(id,ok)=>update(p=>({...p,answers:{...p.answers,[id]:p.answers[id]||ok},mistakes:ok?p.mistakes:{...p.mistakes,[id]:(p.mistakes[id]||0)+1}}))}/><div className="actions"><Button secondary disabled={index===0} onClick={()=>setIndex(i=>i-1)}>Назад</Button><Button onClick={()=>index===list.length-1?setStarted(false):setIndex(i=>i+1)}>{index===list.length-1?'Завершить':'Следующий вопрос'} <ArrowRight size={16}/></Button></div></section>}<section className="panel"><div className="section-heading"><h2>Лайвкодинг</h2><small>{coding.length} задач</small></div>{coding.map(e=><button key={e.id} className="topic-row" onClick={()=>go(`task/${e.id}`)}><span><strong>{e.title}</strong><small>{e.language.toUpperCase()} · {e.difficulty}</small></span><ArrowRight size={18}/></button>)}</section></>;
}
type InventoryEntry = { name:string; library:string; topic:string; url:string; description:string; signature:string; kind:string; category:string; version:string };
type ReferenceEntry = InventoryEntry & { example?:string; authored?:boolean; displayOnly?:string; native?:boolean; sqlDataset?:SqlDatasetId; sqlMode?:SqlMode; sqlDialect?:string };
function ReferencePage({progress,update}:{progress:Progress;update:UpdateProgress}) {
  const [inventory, setInventory] = useState<InventoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [library, setLibrary] = useState('Все');
  const [kind, setKind] = useState('Все');
  const [mode, setMode] = useState<'all'|'authored'|'studied'|'unread'>('all');
  const [page, setPage] = useState(0);
  const pageSize = 30;
  useEffect(() => {
    let mounted = true;
    Promise.all([import('./content/python-core/api.json'),import('./content/backend/api.json')]).then(([python,backend])=>{if(mounted)setInventory([...python.default,...backend.default])}).catch(()=>{if(mounted)setError('Не удалось загрузить каталог. Обнови страницу.')}).finally(()=>{if(mounted)setLoading(false)});
    return () => { mounted = false; };
  }, []);
  const all = useMemo(()=>{
    const byName=new Map<string,ReferenceEntry>(inventory.map(entry=>[entry.name,entry]));
    for (const card of reference) {
      const indexed=byName.get(card.name);
      byName.set(card.name,{...card,library:indexed?.library||card.library,kind:indexed?.kind||'API',category:indexed?.category||card.library,version:indexed?.version||'',authored:true});
    }
    return [...byName.values()].sort((a,b)=>Number(!!b.authored)-Number(!!a.authored)||a.name.localeCompare(b.name));
  },[inventory]);
  const studiedApi=useMemo(()=>new Set(progress.studiedApi),[progress.studiedApi]);
  const studiedCount=all.filter(entry=>studiedApi.has(entry.name)).length;
  const queryLower = query.toLowerCase().trim();
  const matching = useMemo(()=>all.filter(entry => (mode==='all'||mode==='authored'&&entry.authored||mode==='studied'&&studiedApi.has(entry.name)||mode==='unread'&&!studiedApi.has(entry.name)) && (library==='Все'||entry.library===library) && (kind==='Все'||kind===entry.kind) && `${entry.name} ${entry.description} ${entry.category}`.toLowerCase().includes(queryLower)),[all,mode,studiedApi,library,kind,queryLower]);
  const pageCount = Math.max(1,Math.ceil(matching.length/pageSize));
  const currentPage = Math.min(page,pageCount-1);
  const change = (fn:()=>void) => { fn(); setPage(0); };
  return <>
    <PageTitle title="Справочник API">Поиск по функциям, классам, методам Python, SQL, Git и Poetry.</PageTitle>
    <div className="panel reference-summary"><div><h2>Каталог библиотек и команд</h2><p>{all.length.toLocaleString('ru-RU')} карточек из {new Set(all.map(r=>r.library)).size} групп. Изучено тобой {studiedCount.toLocaleString('ru-RU')} из {all.length.toLocaleString('ru-RU')} карточек.</p>{loading&&<small>Загрузка каталога…</small>}{error&&<p role="alert">{error}</p>}</div><div className="actions"><Button secondary={mode!=='all'} onClick={()=>change(()=>setMode('all'))}>Весь каталог</Button><Button secondary={mode!=='authored'} onClick={()=>change(()=>setMode('authored'))}>С подробными примерами</Button><Button secondary={mode!=='studied'} onClick={()=>change(()=>setMode('studied'))}>Изученные</Button><Button secondary={mode!=='unread'} onClick={()=>change(()=>setMode('unread'))}>Не изученные</Button></div></div>
    <div className="panel reference-filter-panel"><input className="search-input reference-search" aria-label="Поиск по API" placeholder="Например: DataFrame.merge, str.split, deque" value={query} onChange={e=>change(()=>setQuery(e.target.value))}/><label>Библиотека<select value={library} onChange={e=>change(()=>setLibrary(e.target.value))}><option value="Все">Все библиотеки</option>{[...new Set(all.map(r=>r.library))].sort().map(l=><option key={l}>{l}</option>)}</select></label><label>Тип API<select value={kind} onChange={e=>change(()=>setKind(e.target.value))}><option value="Все">Все типы</option>{[...new Set(all.map(r=>r.kind))].sort().map(k=><option key={k}>{k}</option>)}</select></label></div>
    <div className="section-heading"><h2>Найдено {matching.length.toLocaleString('ru-RU')}</h2><span className="status">Страница {currentPage+1} / {pageCount}</span></div>
    {matching.slice(currentPage*pageSize,(currentPage+1)*pageSize).map(entry=><details className="panel reference" key={entry.name}><summary><span className="status">{entry.library}</span> <b>{entry.name}</b> {entry.authored&&<span className="status">С примером</span>}{studiedApi.has(entry.name)&&<span className="chapter-tag"><Check size={13}/> Изучено</span>}</summary><div className="reference-details"><div className="reference-meta"><span className="status">{entry.kind}</span>{entry.version&&<span className="status">{entry.version}</span>}<span className="status">{entry.category}</span></div>{entry.signature?<code className="reference-signature">{entry.signature}</code>:<p>Сигнатуру уточни в официальной документации.</p>}{entry.description&&<><small>{entry.authored?'Описание и применение':'Описание из документации объекта (автоматический перевод)'}</small><p>{entry.description}</p></>}{entry.example&&(entry.sqlDataset?<SqlExample code={entry.example} dataset={entry.sqlDataset} mode={entry.sqlMode??'query'}/>:(entry.sqlDialect||entry.displayOnly)?<div className="markdown-example"><div className="example-bar">{entry.sqlDialect||entry.displayOnly}</div><pre>{entry.example}</pre></div>:<MarkdownExample code={entry.example} dl={entry.native&&topicById[entry.topic]?.area==='dl'} native={entry.native||topicById[entry.topic]?.area==='backend'} backend={topicById[entry.topic]?.area==='backend'}/>)}<div className="actions"><a href={entry.url} target="_blank" rel="noreferrer">Документация ↗</a><button className="link" onClick={()=>go(`lesson/${entry.topic}`)}>К уроку</button><Button secondary={studiedApi.has(entry.name)} onClick={()=>update(p=>({...p,studiedApi:p.studiedApi.includes(entry.name)?p.studiedApi.filter(name=>name!==entry.name):[...p.studiedApi,entry.name]}))}>{studiedApi.has(entry.name)?'Снять отметку':'Отметить изученной'}</Button></div></div></details>)}
    {!loading&&!matching.length&&<div className="panel"><p>По выбранным условиям ничего не найдено.</p></div>}
    <div className="section-controls"><Button secondary disabled={currentPage===0} onClick={()=>{setPage(currentPage-1);window.scrollTo(0,0)}}><ArrowLeft size={16}/> Предыдущая</Button><Button secondary disabled={currentPage+1>=pageCount} onClick={()=>{setPage(currentPage+1);window.scrollTo(0,0)}}>Следующая <ArrowRight size={16}/></Button></div>
  </>;
}
function ProgressPage({progress,update}:{progress:Progress;update:(fn:(p:Progress)=>Progress)=>void}) { const file=useRef<HTMLInputElement>(null),[message,setMessage]=useState('');function download(){const url=URL.createObjectURL(new Blob([JSON.stringify(progress,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='devpath-progress.json';a.click();URL.revokeObjectURL(url);}async function upload(e:React.ChangeEvent<HTMLInputElement>){try{const selected=e.target.files?.[0];if(selected){const data=validateProgress(JSON.parse(await selected.text()));update(()=>data);setMessage('Прогресс восстановлен.')}}catch(error){setMessage(String(error));}finally{e.target.value='';}}return <><PageTitle title="Мой прогресс">Обзор освоенных тем, практики и результатов.</PageTitle><div className="stats-grid"><div className="stat"><Braces/><span><b>{progress.studiedApi.length}</b><small>Изучено API</small></span></div><div className="stat"><BookOpen/><span><b>{progress.studied.length}</b><small>Изучено тем</small></span></div><div className="stat"><Code2/><span><b>{progress.solved.length}</b><small>Решено задач</small></span></div><div className="stat"><Check/><span><b>{Object.values(progress.answers).filter(Boolean).length}</b><small>Верных ответов</small></span></div></div><section className="panel"><h2>По направлениям</h2>{areas.map(a=>{const total=topics.filter(t=>t.area===a.id),done=total.filter(t=>progress.studied.includes(t.id)).length;return <div className="progress-row" key={a.id}><span>{a.title}</span><Meter value={pct(done,total.length)}/><small>{done}/{total.length}</small></div>})}</section><section className="panel"><h2>Повторение ошибок</h2>{Object.keys(progress.mistakes).length?Object.keys(progress.mistakes).map(id=><button className="topic-row" key={id} onClick={()=>go(`lesson/${id.split(':')[0]}`)}><span>{topicById[id.split(':')[0]]?.title||id}</span><span>{progress.mistakes[id]} ошибок</span></button>):<p>После выполнения заданий здесь появятся темы для повторения.</p>}</section><section className="panel"><h2>Резервная копия</h2><p>Прогресс сохраняется в этом браузере. Экспортируй файл, чтобы перенести данные или сохранить копию.</p><div className="actions"><Button onClick={download}><Download size={17}/> Экспорт</Button><Button secondary onClick={()=>file.current?.click()}><Upload size={17}/> Импорт</Button><input type="file" accept="application/json,.json" hidden ref={file} onChange={upload}/></div>{message&&<p role="status">{message}</p>}</section></>}

function Sandbox({progress,update}:{progress:Progress;update:UpdateProgress}) {
  const [language,setLanguage]=useState<'python'|'sql'>('python');
  const [dataset,setDataset]=useState<SqlDatasetId>('market');
  const [mode,setMode]=useState<SqlMode>('query');
  const [preview,setPreview]=useState('');
  const draftKey=language==='python'?'sandbox':`sandbox:sql:${dataset}:${mode}`;
  const firstTable=sqlDatasets[dataset].tables[0]?.name;
  const initial=language==='python'?'# Python 3.14\nprint("Hello, DevPath!")':mode==='script'?'-- Напиши SQL-скрипт\n':firstTable?`SELECT * FROM ${firstTable} LIMIT 10;`:'SELECT 1;';
  return <><PageTitle title="Песочница">Свободные эксперименты с Python и SQL в браузере.</PageTitle><div className="panel"><div className="actions sandbox-controls"><Button secondary={language!=='python'} onClick={()=>setLanguage('python')}>Python</Button><Button secondary={language!=='sql'} onClick={()=>setLanguage('sql')}>SQL</Button>{language==='sql'&&<><label>Данные<select value={dataset} onChange={event=>setDataset(event.target.value as SqlDatasetId)}>{Object.entries(sqlDatasets).map(([id,item])=><option key={id} value={id}>{item.title}</option>)}</select></label><label>Режим<select value={mode} onChange={event=>setMode(event.target.value as SqlMode)}><option value="query">Запрос</option><option value="script">SQL-скрипт</option></select></label></>}</div>{language==='sql'&&<><SqlDataPanel dataset={dataset}/>{mode==='script'&&<label className="sql-preview-label">Запрос показа результата после скрипта (необязательно)<input value={preview} onChange={event=>setPreview(event.target.value)} placeholder="SELECT * FROM table_name ORDER BY id"/></label>}</>}<CodeEditor key={draftKey} initial={initial} language={language} sqlDataset={dataset} sqlMode={mode} sqlPreview={mode==='script'?preview.trim()||undefined:undefined} draft={progress.drafts[draftKey]} onDraft={value=>update(p=>({...p,drafts:{...p.drafts,[draftKey]:value}}))}/><p className="note">При первом запуске требуется интернет для загрузки среды Pyodide.</p></div></>;
}

function App() {
  const [route, setRoute] = useState(getRoute);
  const [progress, setProgress] = useState(loadProgress);
  const [query, setQuery] = useState('');
  const [storageError, setStorageError] = useState(false);
  const update = (fn: (p: Progress) => Progress) => setProgress(fn);

  useEffect(() => {
    try { saveProgress(progress); setStorageError(false); }
    catch { setStorageError(true); }
    document.documentElement.dataset.theme = progress.theme;
  }, [progress]);
  useEffect(() => {
    const listener = () => { setRoute(getRoute()); setQuery(''); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', listener);
    return () => window.removeEventListener('hashchange', listener);
  }, []);

  const [page, arg] = route.split('/');
  const active = page === 'lesson' ? 'learn' : page === 'task' ? 'practice' : page;
  const searchTerm = query.trim().toLowerCase();
  const results = searchTerm ? topics.filter(topic =>
    [topic.title, topic.description, ...(lessonDetails[topic.id]?.sections.map(section => section.title) ?? [])]
      .some(text => text.toLowerCase().includes(searchTerm))
  ).slice(0, 8) : [];
  let content: React.ReactNode;
  switch (page) {
    case 'learn': content = <Learning area={arg} progress={progress}/>; break;
    case 'lesson': content = <LessonPage key={arg} id={arg} progress={progress} update={update}/>; break;
    case 'roadmaps': content = <Roadmaps mode={arg} progress={progress}/>; break;
    case 'practice': content = <Practice progress={progress}/>; break;
    case 'task': content = <TaskPage id={arg} progress={progress} update={update}/>; break;
    case 'interview': content = <Interview progress={progress} update={update}/>; break;
    case 'reference': content = <ReferencePage progress={progress} update={update}/>; break;
    case 'sandbox': content = <Sandbox progress={progress} update={update}/>; break;
    case 'progress': content = <ProgressPage progress={progress} update={update}/>; break;
    default: content = <Dashboard progress={progress}/>;
  }
  return <div className="app top-layout">
    <header className="site-header">
      <div className="header-inner">
        <button className="brand" onClick={() => go('home')}><img className="brand-mark" src="./icons/devpath.svg" alt="" /><span>DevPath<span>.</span></span></button>
        <div className="global-search"><Search size={19}/><input aria-label="Поиск по темам" placeholder="Поиск по темам и технологиям" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button aria-label="Очистить поиск" onClick={()=>setQuery('')}><X size={15}/></button>}{query.trim()&&<div className="search-results">{results.length?results.map(t=><button key={t.id} onClick={()=>go(`lesson/${t.id}`)}><span>{t.title}</span><ChevronRight size={16}/></button>):<span>Ничего не найдено</span>}</div>}</div>
        <div className="header-tools"><span className="version">Python 3.14</span><button className="theme-toggle" title={progress.theme==='light'?'Тёмная тема':'Светлая тема'} aria-label={progress.theme==='light'?'Тёмная тема':'Светлая тема'} onClick={()=>update(p=>({...p,theme:p.theme==='light'?'dark':'light'}))}>{progress.theme==='light'?<Moon size={20}/>:<Sun size={20}/>}</button><button className="profile" title="Личный прогресс" onClick={()=>go('progress')}>БЖ</button></div>
      </div>
      <nav className="main-navigation" aria-label="Основная навигация">{nav.map(n=><button key={n.id} className={`nav-item ${active===n.id?'active':''}`} aria-current={active===n.id?'page':undefined} onClick={()=>go(n.id)}><n.icon size={18}/>{n.label}</button>)}</nav>
    </header>
    <div className="workspace">
      <main className="main">{storageError&&<p className="feedback wrong">Браузер не смог сохранить прогресс. Экспортируй резервную копию.</p>}{content}</main>
      <footer>DevPath 1.0 <span>·</span> Bogdanzhf</footer>
    </div>
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
