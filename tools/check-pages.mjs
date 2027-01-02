import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../dist');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.py':'text/plain; charset=utf-8','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.svg':'image/svg+xml','.png':'image/png','.json':'application/json','.wasm':'application/wasm','.zip':'application/zip'};

mime['.webmanifest']='application/manifest+json';

// Mimic a GitHub Pages project site: only static files at a non-root prefix.
export async function servePages(prefix='/DevPath/') {
  const server=createServer(async (request,response)=>{
    try {
      const pathname=decodeURIComponent(new URL(request.url,'http://localhost').pathname);
      if(!pathname.startsWith(prefix)){response.writeHead(404).end();return;}
      const target=resolve(root,pathname.slice(prefix.length)||'index.html');
      if(!target.startsWith(root+sep)){response.writeHead(404).end();return;}
      const data=await readFile(target);
      response.writeHead(200,{'Content-Type':mime[extname(target)]||'application/octet-stream'}).end(data);
    }catch{response.writeHead(404).end();}
  });
  await new Promise((resolveListen,reject)=>{
    server.once('error',reject);server.listen(0,'127.0.0.1',resolveListen);
  });
  return {url:`http://127.0.0.1:${server.address().port}${prefix}`,close:()=>new Promise(resolveClose=>server.close(resolveClose))};
}

async function checkPages() {
  const pages=await servePages();
  const checked=new Set();
  async function get(reference, base=pages.url) {
    const url=new URL(reference,base);
    if(url.origin!==new URL(pages.url).origin)return null;
    if(!url.pathname.startsWith(new URL(pages.url).pathname))throw Error(`Asset escapes project path: ${url}`);
    const response=await fetch(url);
    if(!response.ok)throw Error(`Missing static resource ${url}: ${response.status}`);
    checked.add(url.pathname);
    return response;
  }
  try {
    const html=await (await get('./')).text();
    for (const [,reference] of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)) {
      if(reference.startsWith('#'))continue;
      const response=await get(reference);
      if(!response)continue;
      if(response.headers.get('content-type')==='application/manifest+json'){
        const manifest=await response.json();
        for(const key of ['start_url','scope']){
          if(new URL(manifest[key],response.url).href!==pages.url)throw Error(`Invalid manifest ${key}`);
        }
        for(const icon of manifest.icons){
          const resource=await get(icon.src,response.url);
          const png=Buffer.from(await resource.arrayBuffer());
          if(png.toString('ascii',1,4)!=='PNG'||icon.sizes!==`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`){
            throw Error(`Invalid manifest icon: ${icon.src}`);
          }
        }
      }else if(new URL(response.url).pathname.endsWith('.css')){
        const css=await response.text();
        for(const [,asset] of css.matchAll(/url\(\s*["']?([^\s"')]+)["']?\s*\)/g)){
          if(!asset.startsWith('data:'))await get(asset,response.url);
        }
      }else await response.arrayBuffer();
    }
    const assets=await readdir(resolve(root,'assets'));
    const locks=[];
    for(const name of assets.filter(name=>/^poetry-[\w-]+\.lock$/.test(name))) {
      locks.push(Buffer.from(await (await get('assets/'+name)).arrayBuffer()));
    }
    for(const lab of ['dl','visual']){
      const original=await readFile(resolve(root,'../labs/'+lab+'/poetry.lock'));
      if(!locks.some(file=>original.equals(file)))throw Error('Poetry lockfile mismatch: '+lab);
    }
    const worker=await (await get('python-worker.mjs')).text();
    if(!worker.includes('sql-runner.py'))throw Error('SQL worker resource reference missing');
    for (const name of ['pyodide.mjs','pyodide.asm.mjs','pyodide.asm.wasm','python_stdlib.zip']) {
      const resource = await get(`pyodide/${name}`);
      await resource.arrayBuffer();
    }
    const lock=await (await get('pyodide/pyodide-lock.json')).json();
    for (const name of ['numpy','pandas','scipy','statsmodels','polars','pyarrow','scikit-learn','matplotlib']) {
      if(lock.packages[name].file_name.startsWith('https://'))throw Error(`Package ${name} is missing from static distribution`);
    }
    for (const pkg of Object.values(lock.packages)) {
      if (!pkg.file_name.startsWith('https://')) {
        const resource=await get(`pyodide/${pkg.file_name}`);
        await resource.arrayBuffer();
      }
    }
    const sql=await (await get('sql-runner.py')).text();
    if(!sql.includes('execute_sql'))throw Error('SQL runner missing');
    // Hash navigation needs no server route rewrite, even for an individual lesson.
    await (await get('./#learn/math')).text();
    console.log(`Статическая сборка /DevPath/: ${checked.size} ресурсов доступны.`);
  }finally{await pages.close();}
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)await checkPages();
