import { createServer } from 'vite';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, readdirSync, unlinkSync, rmdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const python = process.env.DEVPATH_TEST_PYTHON || 'python';
const backendEnv = join('labs','backend','.venv',...(process.platform==='win32'?['Scripts','python.exe']:['bin','python']));
const backendPython = process.env.DEVPATH_BACKEND_PYTHON || (existsSync(backendEnv)?join(process.cwd(),backendEnv):python);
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
  const examples = mlReference.map(card => [card.name, card.example]);
  for (const [id, lesson] of Object.entries(mlDetails)) {
    for (const section of lesson.sections) {
      for (const match of section.markdown.matchAll(/^~~~python\r?\n([\s\S]*?)^~~~\s*$/gm)) {
        examples.push([id + '/' + section.title, match[1]]);
      }
    }
  }
  // Share the library imports, but give each example its own namespace.
  const runExamples = spawnSync(python, ['-X', 'utf8', '-c', `import json, sys
for name, code in json.load(sys.stdin):
    exec(compile(code, name, 'exec'), {'__name__': '__main__'})`],
    { input: JSON.stringify(examples), encoding: 'utf8', timeout: 90000 });
  if (runExamples.status !== 0) throw Error(runExamples.stderr || runExamples.error?.message);
  console.log(`Примеры в уроках и справочнике ML: ${examples.length}`);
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
      result = spawnSync(task.profile==='backend'?backendPython:python, [file], options);
      if (result.status === 0) {
        const report = JSON.parse(readFileSync(join(directory, `${task.id}-result.json`), 'utf8'));
        if (!validateLocalTaskReport(report, task, task.solution)) throw Error(`Invalid report: ${task.id}`);
      }
    } else if (task.language === 'sql') {
      result = runSql(task,task.solution,options);
    } else {
      result = spawnSync(python, ['-c', asyncRunner, task.solution, task.tests], options);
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
