let runtimePromise;
let sqlSourcePromise;
const indexURL = new URL('./pyodide/', import.meta.url).href;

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
  let figures = [];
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
      const plotting = !!py.loadedPackages.matplotlib;
      if (plotting) await py.runPythonAsync(`
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
plt.close('all')
`, { globals });
      await py.runPythonAsync(code, { globals });
      if (tests) await py.runPythonAsync(tests, { globals });
      if (plotting) figures = JSON.parse(await py.runPythonAsync(`
import io, base64, json
import matplotlib.pyplot as _plt
_figures = []
try:
    for _number in _plt.get_fignums()[:4]:
        _buffer = io.BytesIO()
        _figure = _plt.figure(_number)
        _figure.savefig(_buffer, format='png', dpi=110, bbox_inches='tight')
        _figures.append(base64.b64encode(_buffer.getvalue()).decode('ascii'))
finally:
    _plt.close('all')
json.dumps(_figures)
`, { globals }));
    }
    self.postMessage({ status: 'done', ok: true, figures, output: output + (tests ? '\nВсе проверки пройдены.' : '') });
  } catch (error) {
    self.postMessage({ status: 'done', ok: false, output: output + String(error) });
  } finally {
    globals?.destroy();
  }
};
