import { createServer } from 'vite';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, readdirSync, unlinkSync, rmdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const python = process.env.DEVPATH_TEST_PYTHON || 'python';
const backendEnv = join('labs','backend','.venv',...(process.platform==='win32'?['Scripts','python.exe']:['bin','python']));
const backendPython = process.env.DEVPATH_BACKEND_PYTHON || (existsSync(backendEnv)?join(process.cwd(),backendEnv):python);
const dlEnv = join('labs','dl','.venv',...(process.platform==='win32'?['Scripts','python.exe']:['bin','python']));
const dlPython = process.env.DEVPATH_DL_PYTHON || (existsSync(dlEnv)?join(process.cwd(),dlEnv):python);
const visualEnv=join('labs','visual','.venv',...(process.platform==='win32'?['Scripts','python.exe']:['bin','python']));
const visualPython=process.env.DEVPATH_VISUAL_PYTHON || (existsSync(visualEnv)?join(process.cwd(),visualEnv):python);
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
const directory = mkdtempSync(join(tmpdir(), 'devpath-native-'));
const asyncRunner = `import ast, asyncio, sys
ns = {'__name__': '__main__'}
for source in sys.argv[1:]:
    result = eval(compile(source, '<devpath>', 'exec', flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT), ns)
    if result is not None:
        asyncio.run(result)`;

try {
  const { exercises } = await server.ssrLoadModule('/src/tasks.ts');
  const { mlDetails } = await server.ssrLoadModule('/src/content/ml/index.ts');
  const { mlReference } = await server.ssrLoadModule('/src/content/ml/reference.ts');
  const { dlDetails } = await server.ssrLoadModule('/src/content/dl/index.ts');
  const { dlReference } = await server.ssrLoadModule('/src/content/dl/reference.ts');
  const {finalDetails,finalReference}=await server.ssrLoadModule('/src/content/practice/index.ts');
  const examples = [], nativeExamples = [];
  const visualExamples=finalReference.filter(card=>!card.displayOnly).map(card=>[card.name,card.example]);
  for (const card of [...mlReference,...dlReference]) {
    (card.native ? nativeExamples : examples).push([card.name,card.example]);
  }
  for (const [id, lesson] of Object.entries({...mlDetails,...dlDetails,...finalDetails})) {
    for (const section of lesson.sections) {
      for (const match of section.markdown.matchAll(/^~~~python(-dl)?\r?\n([\s\S]*?)^~~~\s*$/gm)) {
        (match[1] ? nativeExamples : finalDetails[id] ? visualExamples : examples).push([id + '/' + section.title, match[2]]);
      }
    }
  }
  // Share the library imports, but give each example its own namespace.
  for (const [interpreter, samples] of [[python,examples],[dlPython,nativeExamples],[visualPython,visualExamples]]) {
    const result = spawnSync(interpreter, ['-X', 'utf8', '-c', `import json, sys
for name, code in json.load(sys.stdin):
    exec(compile(code, name, 'exec'), {'__name__': '__main__'})`],
      { input: JSON.stringify(samples), encoding: 'utf8', timeout: 150000, env:{...process.env,KERAS_HOME:directory,MPLBACKEND:'Agg',MPLCONFIGDIR:directory} });
    if (result.status !== 0) throw Error(result.stderr || result.error?.message);
  }
  console.log(`Примеры ML и DL: ${examples.length} общих, ${nativeExamples.length} для среды DL, ${visualExamples.length} для визуализации и инструментов`);
  const { sqlDatasetSchema, sqlDatasetVariants } = await server.ssrLoadModule('/src/content/sql/datasets.ts');
  const { createLocalTaskScript, validateLocalTaskReport } = await server.ssrLoadModule('/src/local-execution.ts');
  function runSql(task, code, options={encoding:'utf8',timeout:45000}) {
    const dataset=task.sqlDataset||'legacy';
    return spawnSync(python,['public/sql-runner.py'],{...options,input:JSON.stringify({code,schema:sqlDatasetSchema(dataset),mode:task.sqlMode||'query',tests:JSON.parse(task.tests),preview:task.sqlPreview||null,variants:sqlDatasetVariants(dataset)})});
  }
  let passed = 0;
  for (const task of exercises) {
    let result;
    const options = { encoding: 'utf8', timeout: 45000 };
    if (task.environment === 'native') {
      const file = join(directory, `${task.id}.py`);
      writeFileSync(file, createLocalTaskScript(task, task.solution));
      const interpreter = task.profile==='backend' ? backendPython : task.profile==='dl' ? dlPython : python;
      result = spawnSync(interpreter, [file], task.profile==='dl'
        ? {...options,timeout:120000,env:{...process.env,KERAS_HOME:directory}} : options);
      if (result.status === 0) {
        const report = JSON.parse(readFileSync(join(directory, `${task.id}-result.json`), 'utf8'));
        if (!validateLocalTaskReport(report, task, task.solution)) throw Error(`Invalid report: ${task.id}`);
      }
    } else if (task.language === 'sql') {
      result = runSql(task,task.solution,options);
    } else {
      result = spawnSync(finalDetails[task.topic]?visualPython:python, ['-c', asyncRunner, task.solution, task.tests],
        {...options,env:{...process.env,MPLBACKEND:'Agg',MPLCONFIGDIR:directory}});
    }
    if (result.status === 0) passed++;
    else {
      console.error(`FAIL ${task.id}\n${result.stderr || result.error?.message || result.stdout}`);
      process.exitCode = 1;
    }
  }
  console.log(`Solutions and local reports: ${passed}/${exercises.length}`);
  const incorrect = [
    ['sql-select-march',"SELECT id,user_id,amount_cents FROM orders WHERE status='paid' AND created_at >= '2025-03-01' AND created_at < '2025-04-01' AND id<=116 ORDER BY amount_cents DESC,id;"],
    ['sql-tx-rollback','SELECT 1;'],
    ['sql-ddl-constraints',"CREATE TABLE customers(id INTEGER PRIMARY KEY,email TEXT,name TEXT,age INTEGER); INSERT INTO customers VALUES(1,'a@example.test','Анна',25);"],
  ];
  for (const [id,code] of incorrect) {
    const task=exercises.find(item=>item.id===id);
    const result=runSql(task,code);
    const rejected=result.status===1&&JSON.parse(result.stdout).ok===false;
    if(!rejected)throw Error(`SQL validator did not reject incorrect solution: ${id}`);
  }
  console.log(`SQL negative checks: ${incorrect.length}/${incorrect.length}`);
} finally {
  await server.close();
  // Only remove the check files created in this process's dedicated temporary directory.
  for (const item of readdirSync(directory, { withFileTypes: true })) {
    if (item.isFile() && /\.(py|json)$/.test(item.name)) unlinkSync(join(directory, item.name));
  }
  if (!readdirSync(directory).length) rmdirSync(directory);
}
