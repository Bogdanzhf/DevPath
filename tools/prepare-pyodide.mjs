import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const root = resolve(import.meta.dirname, '..');
const source = resolve(root, 'node_modules/pyodide');
const dest = resolve(root, 'public/pyodide');
const {version} = JSON.parse(await readFile(resolve(source, 'package.json'), 'utf8'));
const cdn = `https://cdn.jsdelivr.net/pyodide/v${version}/full/`;
const lock = JSON.parse(await readFile(resolve(source, 'pyodide-lock.json'), 'utf8'));
const selected = new Set(['numpy', 'pandas', 'scipy', 'statsmodels', 'polars', 'pyarrow', 'scikit-learn', 'matplotlib']);
for (const name of selected) {
  for (const dependency of lock.packages[name].depends) selected.add(dependency);
}

await mkdir(dest, {recursive: true});
const core = ['pyodide.mjs', 'pyodide.mjs.map', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'README.md'];
await Promise.all(core.map(name => copyFile(resolve(source, name), resolve(dest, name))));

function checksum(data) {
  return createHash('sha256').update(data).digest('hex');
}

async function available(pkg) {
  try {
    return checksum(await readFile(resolve(dest, pkg.file_name))) === pkg.sha256;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return false;
  }
}

async function download(pkg) {
  if (await available(pkg)) return;
  const url = new URL(pkg.file_name, cdn);
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, {signal: AbortSignal.timeout(120000)});
      if (!response.ok) throw Error(`HTTP ${response.status}`);
      const data = Buffer.from(await response.arrayBuffer());
      if (checksum(data) !== pkg.sha256) throw Error('SHA-256 не совпадает');
      await writeFile(resolve(dest, pkg.file_name), data);
      console.log(`Pyodide: ${pkg.file_name}`);
      return;
    } catch (error) {
      if (attempt === 3) throw Error(`Не удалось загрузить ${pkg.name}: ${error.message}`);
      await delay(attempt * 2000);
    }
  }
}

await Promise.all([...selected].map(name => download(lock.packages[name])));
// Packages beyond the current curriculum remain available via the official CDN.
for (const [name, pkg] of Object.entries(lock.packages)) {
  if (!selected.has(name)) pkg.file_name = new URL(pkg.file_name, cdn).href;
}
await writeFile(resolve(dest, 'pyodide-lock.json'), JSON.stringify(lock));
console.log(`Pyodide ${version}: ядро и ${selected.size} учебных пакетов готовы.`);
