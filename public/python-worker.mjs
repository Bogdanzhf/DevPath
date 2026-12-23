let runtimePromise;
let sqlSourcePromise;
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
  const { code, tests, language, schema, sqlMode, sqlPreview, sqlVariants } = data;
  let output = '';
  let globals;
  try {
    self.postMessage({ status: 'loading' });
    const py = await getRuntime();
    py.setStdout({ batched: value => { output += `${value}\n`; } });
    py.setStderr({ batched: value => { output += `${value}\n`; } });
    const dict = py.globals.get('dict');
    try { globals = dict(); } finally { dict.destroy(); }
    if (language === 'sql') {
      if (!sqlSourcePromise) sqlSourcePromise = fetch(new URL('./sql-runner.py', import.meta.url)).then(response => {
        if (!response.ok) throw Error('Не удалось загрузить SQL-исполнитель.');
        return response.text();
      }).catch(error => { sqlSourcePromise=undefined; throw error; });
      const source = await sqlSourcePromise;
      self.postMessage({ status: 'running' });
      globals.set('__name__','devpath_sql');
      globals.set('sql_request', JSON.stringify({code, schema,mode:sqlMode||'query', tests:tests?JSON.parse(tests):null,preview:sqlPreview||null,variants:sqlVariants||{}}));
      await py.runPythonAsync(source, {globals});
      const response=JSON.parse(await py.runPythonAsync('encode_response(execute_sql(**json.loads(sql_request)))', {globals}));
      self.postMessage({status:'done',ok:response.ok,output:response.message,sqlResult:response.result});
      return;
    } else {
      await py.loadPackagesFromImports(code + '\n' + (tests || ''));
      self.postMessage({ status: 'running' });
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
