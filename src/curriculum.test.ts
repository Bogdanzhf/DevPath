import { describe, expect, it } from 'vitest';
import { bootcampStages, lessons, topics } from './curriculum';
import { exercises } from './tasks';
import { answerMatches, emptyProgress, validateProgress } from './progress';
import { coreDetails, loadCoreSections } from './content/python-core';
import inventory from './content/python-core/api.json';
import { advancedDetails } from './content/advanced-python';
import { algorithmDetails } from './content/algorithms';
import { algorithmLabGuides } from './content/algorithms/exercises';
import { backendDetails } from './content/backend';
import { backendLabGuides } from './content/backend/exercises';
import backendInventory from './content/backend/api.json';
import { sqlDetails } from './content/sql';
import { sqlExercises, sqlLabGuides } from './content/sql/exercises';
import { sqlDatasets, sqlDatasetVariants } from './content/sql/datasets';
import { sqlReference } from './content/sql/reference';
import { mathDetails } from './content/math';
import { statsDetails } from './content/stats';
import { dataDetails } from './content/data';
import { dataLabGuides } from './content/data/exercises';
import dataReference from './content/data/reference.json';
import { mlDetails } from './content/ml';
import { finalDetails, finalReference } from './content/practice';
import { finalExercises, finalLabGuides } from './content/practice/exercises';
import { dlDetails } from './content/dl';
import { dlExercises, dlLabGuides } from './content/dl/exercises';
import { dlReference } from './content/dl/reference';
import { reference } from './reference';
import { mlLabGuides, mlExercises } from './content/ml/exercises';
import { mlReference } from './content/ml/reference';
import { lessonDetails, loadLessonSections } from './content/lesson-details';
import { statsLabGuides } from './content/stats/exercises';
import { mathExercises, mathLabGuides } from './content/math/exercises';
import { mathAnswerMatches } from './math-answer';
import { createLocalTaskScript, taskFingerprint, validateLocalTaskReport } from './local-execution';

describe('учебная карта', () => {
  it('все двенадцать глав содержат читаемые уроки и практику для каждой темы', async () => {
    expect(Object.keys(lessonDetails).sort()).toEqual(topics.map(t=>t.id).sort());
    for (const {id} of topics) {
      const sections = await loadLessonSections(id);
      expect(sections.length, id).toBeGreaterThanOrEqual(5);
      expect(sections.every(section => section.title.trim() && section.markdown.trim()), id).toBe(true);
      expect(lessonDetails[id].sources.length, id).toBeGreaterThan(0);
      expect(exercises.filter(task => task.topic === id).length, id).toBeGreaterThanOrEqual(2);
      const prompts = lessons.find(lesson => lesson.id === id)!.questions.map(q => q.prompt);
      expect(prompts.length, id).toBeGreaterThanOrEqual(3);
      expect(new Set(prompts).size, id).toBe(prompts.length);
    }
  });
  it('проверяет обе заключительные главы и режим запуска карточек', () => {
    const ids=topics.filter(t=>['visual','tools'].includes(t.area)).map(t=>t.id);
    expect(Object.keys(finalDetails).sort()).toEqual(ids.sort());
    for (const id of ids) {
      expect(finalDetails[id].sources.length).toBeGreaterThanOrEqual(2);
      expect(finalReference.some(card=>card.topic===id),id).toBe(true);
      expect(finalExercises.filter(t=>t.topic===id).length,id).toBeGreaterThanOrEqual(2);
    }
    for (const card of finalReference) {
      expect(reference.filter(c=>c.name===card.name),card.name).toHaveLength(1);
      expect(card.description).toMatch(/[А-Яа-яЁё]/);
      expect('displayOnly' in card).toBe(card.library!=='Matplotlib');
    }
    for(const task of finalExercises.filter(t=>t.kind==='Лабораторная')) {
      expect(finalLabGuides[task.id].stages).toHaveLength(3);
      expect(finalLabGuides[task.id].acceptance).toHaveLength(3);
    }
  });
  it('для каждой темы нейросетей доступны практика в браузере, расчёты и примеры API', () => {
    const route = bootcampStages.flatMap(stage => stage.ids);
    const chapter = topics.filter(t => t.area === 'dl');
    expect(Object.keys(dlDetails).sort()).toEqual(chapter.map(t => t.id).sort());
    for (const {id,priority} of chapter) {
      const {sections,sources,questions} = dlDetails[id];
      expect(sources.length,id).toBeGreaterThanOrEqual(2);
      expect(sections.some(s=>/^~~~python\r?$/m.test(s.markdown)),id).toBe(true);
      expect(questions.filter(q=>q.math).length,id).toBeGreaterThanOrEqual(2);
      expect(dlExercises.filter(t=>t.topic===id&&!t.environment).length,id).toBeGreaterThanOrEqual(2);
      expect(dlReference.some(c=>c.topic===id),id).toBe(true);
      if (priority) expect(route,id).toContain(id);
    }
    for (const card of dlReference) {
      expect(reference.filter(c=>c.name===card.name),card.name).toHaveLength(1);
      expect(card.description).toMatch(/[А-Яа-яЁё]/);
      expect(card.native).toBe(['PyTorch','Keras','Hugging Face Tokenizers'].includes(card.library));
    }
    for (const task of dlExercises) {
      expect(dlDetails[task.topic],task.id).toBeDefined();
      expect(task.tests).toContain('assert ');
      if (task.kind==='Лабораторная') {
        expect(dlLabGuides[task.id].stages.length).toBeGreaterThanOrEqual(3);
        expect(dlLabGuides[task.id].acceptance.length).toBeGreaterThanOrEqual(3);
      }
      if (task.environment==='native') {
        expect(task.profile).toBe('dl');
        expect(createLocalTaskScript(task,task.starter)).toContain('poetry run python '+task.id+'.py');
      }
    }
  });
  it('связывает модели с расчётами, проверяемыми примерами и маршрутом', () => {
    const route = bootcampStages.flatMap(stage => stage.ids);
    const mlTopics = topics.filter(t => t.area === 'ml');
    expect(Object.keys(mlDetails).sort()).toEqual(mlTopics.map(t => t.id).sort());
    for (const {id,priority} of mlTopics) {
      const {sections, sources, questions} = mlDetails[id];
      expect(sections.some(s => s.markdown.includes('~~~python')), id).toBe(true);
      expect(sources.length, id).toBeGreaterThanOrEqual(2);
      expect(questions.filter(q => q.math).length, id).toBeGreaterThanOrEqual(2);
      expect(mlReference.some(card => card.topic === id), id).toBe(true);
      if (priority) expect(route).toContain(id);
    }
    expect(new Set(mlReference.map(card => card.name)).size).toBe(mlReference.length);
    for (const card of mlReference) {
      expect(mlDetails[card.topic]).toBeDefined();
      expect(card.description).toMatch(/[А-Яа-яЁё]/);
      expect(card.example).toContain('from sklearn.');
    }
    for (const task of mlExercises) {
      expect(mlDetails[task.topic], task.id).toBeDefined();
      expect(task.tests).toContain('assert ');
      if (task.kind === 'Лабораторная') {
        expect(mlLabGuides[task.id].stages.length).toBeGreaterThanOrEqual(3);
        expect(mlLabGuides[task.id].acceptance.length).toBeGreaterThanOrEqual(3);
      }
    }
  });
  it('практика и справочник Data Science привязаны к урокам с примерами', () => {
    for (const detail of Object.values(dataDetails)) {
      expect(detail.sections.some(section => section.markdown.includes('~~~python'))).toBe(true);
    }
    for (const entry of dataReference) {
      expect(dataDetails[entry.topic]).toBeDefined();
      expect(entry.description).toMatch(/[А-Яа-яЁё]/);
    }
    for (const task of exercises.filter(task => dataDetails[task.topic] && task.kind === 'Лабораторная')) {
      expect(dataLabGuides[task.id].stages.length).toBeGreaterThanOrEqual(3);
    }
  });
  it('связывает статистику с практикой, расчётами и маршрутом буткемпа', () => {
    const route = bootcampStages.flatMap(stage => stage.ids);
    for (const topic of topics.filter(topic => topic.area === 'stats')) {
      const detail = statsDetails[topic.id];
      expect(detail.sections.length).toBeGreaterThanOrEqual(6);
      expect(detail.sections.some(section => section.markdown.includes('~~~python'))).toBe(true);
      expect(detail.questions.filter(question => question.math).length).toBeGreaterThanOrEqual(2);
      expect(route).toContain(topic.id);
      const tasks = exercises.filter(task => task.topic === topic.id);
      expect(tasks.length).toBeGreaterThanOrEqual(2);
      for (const task of tasks.filter(task => task.kind === 'Лабораторная')) {
        expect(statsLabGuides[task.id].acceptance.length).toBeGreaterThanOrEqual(3);
      }
    }
  });
  it('математическая глава содержит теорию, ручные расчёты и проверяемую практику',()=>{
    for (const topic of topics.filter(t=>t.area==='math')) {
      const detail=mathDetails[topic.id];
      expect(detail.sections.length).toBeGreaterThanOrEqual(5);
      expect(detail.questions.filter(q=>q.math).length).toBeGreaterThanOrEqual(4);
      expect(detail.sources.length).toBeGreaterThanOrEqual(2);
      expect(mathExercises.filter(task=>task.topic===topic.id).length).toBeGreaterThanOrEqual(2);
      for (const question of detail.questions.filter(q=>q.math)) expect(mathAnswerMatches(question.answer,question.answer,question.tolerance)).toBe(true);
    }
    for(const id of Object.keys(mathLabGuides)) expect(mathExercises.find(task=>task.id===id)?.kind).toBe('Лабораторная');
  });
  it('математический ввод понимает выражения, векторы и матрицы без исполнения кода',()=>{
    expect(mathAnswerMatches('0,5','1/2')).toBe(true);
    expect(mathAnswerMatches('-2^2','-4')).toBe(true);
    expect(mathAnswerMatches('2^3^2','512')).toBe(true);
    expect(mathAnswerMatches('sqrt(2)^2','2')).toBe(true);
    expect(mathAnswerMatches('exp(ln(4))','4')).toBe(true);
    expect(mathAnswerMatches('[1,2]','1;2')).toBe(true);
    expect(mathAnswerMatches('1;2|3;4','[[1,2],[3,4]]')).toBe(true);
    expect(mathAnswerMatches('1;2|3;4','1;2|4;3')).toBe(false);
    expect(mathAnswerMatches('1/0','0')).toBe(false);
    expect(mathAnswerMatches('sqrt(-1)','0')).toBe(false);
    expect(mathAnswerMatches('1;alert(1)','1;2')).toBe(false);
    expect(mathAnswerMatches('100000000001','100000000000')).toBe(false);
    for (const lesson of lessons) for(const question of lesson.questions.filter(q=>q.math&&!q.options)) expect(mathAnswerMatches(question.answer,question.answer,question.tolerance)).toBe(true);
  });
  it('SQL содержит подробные занятия, проверяемые задачи на нескольких наборах и лабораторные',()=>{
    for (const topic of topics.filter(t=>t.area==='sql')) {
      const detail=sqlDetails[topic.id];
      expect(detail.sections.length).toBeGreaterThanOrEqual(5);
      expect(detail.questions.length).toBeGreaterThanOrEqual(5);
      expect(sqlExercises.filter(task=>task.topic===topic.id).length).toBeGreaterThanOrEqual(3);
    }
    for(const exercise of sqlExercises) {
      expect(exercise.sqlDataset&&sqlDatasets[exercise.sqlDataset]).toBeTruthy();
      const {cases}=JSON.parse(exercise.tests);
      expect(cases.length).toBeGreaterThanOrEqual(exercise.sqlDataset==='empty'?1:2);
      for(const test of cases) {
        if(test.variant)expect(sqlDatasetVariants(exercise.sqlDataset!)[test.variant]).toBeTruthy();
        expect(exercise.sqlMode==='script'?test.checks.length>0:Array.isArray(test.expected)).toBe(true);
      }
    }
    for(const id of Object.keys(sqlLabGuides)) expect(sqlExercises.find(exercise=>exercise.id===id)?.kind).toBe('Лабораторная');
    expect(new Set(sqlReference.map(entry=>entry.name)).size).toBe(sqlReference.length);
    expect(sqlReference.every(entry=>sqlDetails[entry.topic]&&entry.example)).toBe(true);
  });
  it('Backend содержит подробные занятия, проверяемые задачи и реальные локальные лабораторные',()=>{
    for (const topic of topics.filter(t=>t.area==='backend')) {
      const detail=backendDetails[topic.id];
      expect(detail.sections.length).toBeGreaterThanOrEqual(5);
      expect(detail.sections.every(section=>section.markdown.trim())).toBe(true);
      expect(detail.questions.length).toBeGreaterThanOrEqual(5);
      expect(detail.sources.length).toBeGreaterThanOrEqual(2);
      expect(exercises.filter(task=>task.topic===topic.id).length).toBeGreaterThanOrEqual(2);
    }
    for (const id of Object.keys(backendLabGuides)) expect(exercises.find(e=>e.id===id)?.kind).toBe('Лабораторная');
    expect(exercises.find(e=>e.id==='be-lab-capstone')?.profile).toBe('backend');
  });
  it('обе части справочника содержат русские описания и уникальные имена',()=>{
    const all=[...inventory,...backendInventory];
    expect(new Set(all.map(entry=>entry.name)).size).toBe(all.length);
    expect(all.every(entry=>/[А-Яа-яЁё]/.test(entry.description))).toBe(true);
    for(const entry of backendInventory) {
      expect(topics.some(t=>t.id===entry.topic&&t.area==='backend')).toBe(true);
      expect(entry.url.startsWith('https://')).toBe(true);
      expect(entry.version).toBeTruthy();
    }
    expect(backendInventory.some(entry=>entry.name==='fastapi.FastAPI.get')).toBe(true);
    expect(backendInventory.some(entry=>entry.name==='pydantic.BaseModel.model_validate')).toBe(true);
  });
  it('в алгоритмах все учебные темы подробно раскрыты и имеют проверяемую практику',()=>{
    for (const topic of topics.filter(t=>t.area==='algorithms')) {
      const detail=algorithmDetails[topic.id];
      expect(detail.sections.length).toBeGreaterThanOrEqual(5);
      expect(detail.questions.length).toBeGreaterThanOrEqual(4);
      expect(detail.sources.length).toBeGreaterThanOrEqual(2);
      expect(exercises.filter(e=>e.topic===topic.id).length).toBeGreaterThanOrEqual(2);
    }
    for (const id of Object.keys(algorithmLabGuides)) expect(exercises.find(e=>e.id===id)?.kind).toBe('Лабораторная');
    expect(inventory.some(entry=>entry.name==='graphlib.TopologicalSorter.static_order')).toBe(true);
  });
  it('содержит уникальные темы, совместимые ссылки и ациклические зависимости', () => {
    const ids = new Set(topics.map(t => t.id));
    expect(ids.size).toBe(topics.length);
    function visit(id: string, path: string[]) {
      expect(path).not.toContain(id);
      const topic = topics.find(t => t.id === id);
      expect(topic).toBeDefined();
      for (const dep of topic!.prerequisites) visit(dep, [...path, id]);
    }
    for (const id of ids) visit(id, []);
    for (const l of lessons) expect(ids.has(l.id)).toBe(true);
    for (const task of exercises) expect(ids.has(task.topic)).toBe(true);
    for (const stage of bootcampStages) for (const id of stage.ids) expect(ids.has(id)).toBe(true);
    expect(new Set(exercises.map(e => e.id)).size).toBe(exercises.length);
  });
  it('содержит корректные варианты вопросов', () => {
    for (const { questions } of lessons) for (const q of questions) {
      if (q.options) expect(q.options.filter(a => a === q.answer)).toHaveLength(1);
    }
  });
  it('в первой главе каждой теме соответствуют подробные разделы, вопросы и практические задачи', async () => {
    for (const topic of topics.filter(t=>t.area==='python')) {
      const detail=coreDetails[topic.id];
      expect(detail).toBeDefined();
      expect(detail.sections.length).toBeGreaterThanOrEqual(5);
      const sections=await loadCoreSections(topic.id);
      expect(sections.map(s=>s.title)).toEqual(detail.sections.map(s=>s.title));
      expect(sections.every(s=>s.title.trim()&&s.markdown.trim())).toBe(true);
      expect(detail.sources.length).toBeGreaterThanOrEqual(1);
      expect(detail.questions.length).toBeGreaterThanOrEqual(3);
      expect(exercises.some(e=>e.topic===topic.id)).toBe(true);
    }
    expect(bootcampStages.flatMap(s=>s.ids).every(id=>lessons.some(l=>l.id===id))).toBe(true);
  });
  it('индекс API содержит уникальные имена с версией и существующей учебной темой', () => {
    expect(new Set(inventory.map(r=>r.name)).size).toBe(inventory.length);
    for (const entry of inventory) {
      expect(entry.version.startsWith('3.14.')).toBe(true);
      expect(topics.some(t=>t.id===entry.topic)).toBe(true);
      expect(entry.url.startsWith('https://docs.python.org/3.14/')).toBe(true);
    }
    expect(inventory.some(r=>r.name==='str.split')).toBe(true);
    expect(inventory.some(r=>r.name==='collections.deque.append')).toBe(true);
    expect(inventory.some(r=>r.name==='asyncio.TaskGroup.create_task')).toBe(true);
    expect(inventory.some(r=>r.name==='concurrent.futures.ProcessPoolExecutor.submit')).toBe(true);
  });
  it('в Advanced Python каждая тема имеет подробные разделы, теоретическую проверку и практику',()=>{
    for (const topic of topics.filter(t=>t.area==='advanced')) {
      const detail=advancedDetails[topic.id];
      expect(detail.sections.length).toBeGreaterThanOrEqual(5);
      expect(detail.sections.every(s=>s.title.trim()&&s.markdown.trim())).toBe(true);
      expect(detail.questions.length).toBeGreaterThanOrEqual(4);
      expect(detail.sources.length).toBeGreaterThanOrEqual(2);
      expect(exercises.filter(e=>e.topic===topic.id).length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('прогресс и математический ввод', () => {
  it('валидирует экспорт и отвергает поврежденные файлы', () => {
    expect(validateProgress(JSON.parse(JSON.stringify(emptyProgress)))).toEqual(emptyProgress);
    expect(() => validateProgress({ version: 1, studied: ['a'] })).toThrow();
    expect(validateProgress({ ...emptyProgress, studied: ['a', 'a'] }).studied).toEqual(['a']);
    const { readSections: _, ...old } = emptyProgress;
    expect(validateProgress({ ...old, studied: ['objects'] }).readSections).toEqual([]);
    expect(validateProgress({ ...emptyProgress, readSections: ['objects:0', 'objects:0'] }).readSections).toEqual(['objects:0']);
    const { studiedApi: _api, ...legacy }=emptyProgress;
    expect(validateProgress({...legacy,studied:['fastapi']}).studiedApi).toEqual([]);
    expect(validateProgress({...emptyProgress,studiedApi:['str.split','str.split']}).studiedApi).toEqual(['str.split']);
    expect(()=>validateProgress({...emptyProgress,studiedApi:[4]})).toThrow();
  });
  it('понимает запятую, унарный минус, дробь и пробелы', () => {
    expect(answerMatches('0,5', '0.5')).toBe(true);
    expect(answerMatches('1 / 2', '0.5')).toBe(true);
    expect(answerMatches('−3', '-3')).toBe(true);
    expect(answerMatches(' ', '0')).toBe(false);
    expect(answerMatches('1/0', '0')).toBe(false);
  });
});

describe('локальный исполнитель',()=>{
  it('привязывает отчёт к конкретной задаче, тестам и версии решения',()=>{
    const task=exercises.find(e=>e.id==='ap-process-squares')!;
    const report={schema:1,task:task.id,fingerprint:taskFingerprint(task,task.solution),passed:true};
    expect(validateLocalTaskReport(report,task,task.solution)).toBe(true);
    expect(validateLocalTaskReport(report,task,task.starter)).toBe(false);
    expect(validateLocalTaskReport(report,{...task,tests:task.tests+'\nassert False'},task.solution)).toBe(false);
    expect(validateLocalTaskReport({...report,passed:false},task,task.solution)).toBe(false);
    expect(validateLocalTaskReport({...report,task:'other'},task,task.solution)).toBe(false);
    const script=createLocalTaskScript(task,task.solution);
    expect(script.indexOf('def square')).toBeLessThan(script.indexOf("if __name__ == '__main__':"));
    expect(script).toContain(`${task.id}-result.json`);
  });
});
