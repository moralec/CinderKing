import * as D from '../../../tests/lib/driver.mjs';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const dir = path.dirname(new URL(import.meta.url).pathname);
const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, {'Content-Type': f.endsWith('.html') ? 'text/html' : 'image/png'}); r.end(b); } }); }).listen(0);
const b = await D.launch({ width: 1100, height: 1600 });
const p = await D.openPage(b, `http://127.0.0.1:${srv.address().port}/`);
await D.wait(1500); await D.screenshot(p, process.argv[2]);
await D.close(b); srv.close();
