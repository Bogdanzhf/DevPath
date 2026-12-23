import { createServer } from 'vite';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, readdirSync, unlinkSync, rmdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const python = process.env.DEVPATH_TEST_PYTHON || 'python';
const backendEnv = join('labs','backend','.venv',...(process.platform==='win32'?['Scripts','python.exe']:['bin','python']));
const backendPython = process.env.DEVPATH_BACKEND_PYTHON || (existsSync(backendEnv)?join(process.cwd(),backendEnv):python);
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
const directory = mkdtempSync(join(tmpdir(), 'devpath-native-'));
const asyncRunner = `import ast, asyncio, sys
ns = {'__name__': '__main__'}
for source in sys.argv[1:]:
    result = eval(compile(source, '<devpath>', 'exec', flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT), ns)
    if result is not None:
        asyncio.run(result)`;

try {
  const { exercises, sqlSchema } = await server.ssrLoadModule('/src/tasks.ts');
  const { createLocalTaskScript, validateLocalTaskReport } = await server.ssrLoadModule('/src/local-execution.ts');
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
      const script = `import sqlite3,json
con=sqlite3.connect(':memory:')
con.executescript(${JSON.stringify(sqlSchema)})
rows=con.execute(${JSON.stringify(task.solution)}).fetchall()
assert [list(r) for r in rows] == json.loads(${JSON.stringify(task.tests)})`;
      result = spawnSync(python, ['-c', script], options);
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
} finally {
  await server.close();
  // Only remove the check files created in this process's dedicated temporary directory.
  for (const item of readdirSync(directory, { withFileTypes: true })) {
    if (item.isFile() && /\.(py|json)$/.test(item.name)) unlinkSync(join(directory, item.name));
  }
  if (!readdirSync(directory).length) rmdirSync(directory);
}
