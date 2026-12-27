// Opens the site in a real Chrome and makes sure that the city is drawn in every season, without errors.
//   node tools/check.mjs [folder for screenshots]       CHROME is the path to the browser
import http from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url)), SHOTS = process.argv[2], wait = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => { let f = join(ROOT, normalize(decodeURIComponent(q.url.split('?')[0]))); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'text/plain' }); r.end(readFileSync(f)); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const SITE = 'http://127.0.0.1:' + server.address().port;
const home = mkdtempSync(join(tmpdir(), 'chrome-')), chrome = spawn(process.env.CHROME || 'google-chrome', ['--headless=new', '--no-sandbox', '--remote-debugging-port=0', '--user-data-dir=' + home, '--enable-unsafe-swiftshader', '--mute-audio', '--window-size=1000,640', 'about:blank'], { stdio: 'ignore' });
let port; for (let i = 0; i < 150 && !port; i++) { await wait(200); try { port = readFileSync(join(home, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { /* not yet */ } }
if (!port) throw new Error('Chrome did not start');
const tab = (await (await fetch('http://127.0.0.1:' + port + '/json')).json()).find(t => t.type === 'page'), ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
let id = 0, errors = []; const calls = {};
ws.onmessage = ({ data }) => { const m = JSON.parse(data), p = m.params; if (m.id) calls[m.id](m.result); else if (m.method === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled' && p.type === 'error') errors.push(p.args.map(a => a.value ?? a.description).join(' ')); };
const send = (method, params = {}) => new Promise(r => { calls[++id] = r; ws.send(JSON.stringify({ id, method, params })); }), ask = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
await send('Page.enable'); await send('Runtime.enable'); let bad = 0;
for (const season of ['winter', 'newyear', 'carnival', 'spring', 'summer', 'city', 'autumn']) {
  errors = []; await send('Page.navigate', { url: SITE + '/?season=' + season }); let drawn = false;
  for (let i = 0; i < 120 && !drawn; i++) { await wait(500); drawn = await ask("document.readyState === 'complete' && !document.body.classList.contains('flat') && document.querySelector('#city').width !== 300"); if (await ask("document.body.classList.contains('flat')")) break; }
  await wait(4000); const shot = Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'); if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); writeFileSync(join(SHOTS, season + '.png'), shot); }
  const fine = drawn && !errors.length && shot.length > 90000; if (!fine) bad++; // an empty picture is a small file
  console.log(fine ? 'ok  ' : 'FAIL', season, Math.round(shot.length / 1024) + ' KB', drawn ? '' : 'the city is not drawn', errors.slice(0, 3).join(' | '));
}
chrome.kill(); server.close(); console.log(bad ? bad + ' seasons are broken' : 'the city works'); process.exit(bad ? 1 : 0);
