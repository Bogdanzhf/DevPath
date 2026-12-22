let runtimePromise;
const indexURL = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';

async function getRuntime() {
  if (!runtimePromise) {
    runtimePromise = import(`${indexURL}pyodide.mjs`).then(module => module.loadPyodide({ indexURL })).catch(error => {
      runtimePromise = undefined;
      throw error;
    });
  }
  return runtimePromise;
}

self.onmessage = async ({ data }) => {
  const { code, tests, language, schema } = data;
  let output = '';
  let globals;
  try {
    self.postMessage({ status: 'loading' });
    const py = await getRuntime();
    py.setStdout({ batched: value => { output += `${value}\n`; } });
    py.setStderr({ batched: value => { output += `${value}\n`; } });
    const dict = py.globals.get('dict');
    try { globals = dict(); } finally { dict.destroy(); }
    self.postMessage({ status: 'running' });
    if (language === 'sql') {
      globals.set('query', code);
      globals.set('schema', schema);
      globals.set('expected_json', tests || 'null');
      await py.runPythonAsync(`import sqlite3, json\ncon=sqlite3.connect(':memory:')\ncon.executescript(schema)\ncur=con.execute(query)\nrows=cur.fetchall()\nprint(' | '.join(d[0] for d in cur.description) if cur.description else '')\nfor row in rows: print(' | '.join(str(x) for x in row))\nexpected=json.loads(expected_json)\nif expected is not None: assert [list(r) for r in rows] == expected, 'Результат отличается от ожидаемого'`, { globals });
    } else {
      await py.loadPackagesFromImports(code + '\n' + (tests || ''));
      await py.runPythonAsync(code, { globals });
      if (tests) await py.runPythonAsync(tests, { globals });
    }
    self.postMessage({ status: 'done', ok: true, output: output + (tests ? '\nВсе проверки пройдены.' : '') });
  } catch (error) {
    self.postMessage({ status: 'done', ok: false, output: output + String(error) });
  } finally {
    globals?.destroy();
  }
};
