// Takes a newer three.js from npm, if there is one: the official build, checked against its checksum and at least a week old,
// and packs it into one small file, with the licence of its authors.
//   node tools/three.mjs
// Prints nothing to do, or updates /three/<version>/, city.js, index.html and the pages. .github/workflows/three.yml runs it every week.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url)), FILES = ['build/three.module.js', 'build/three.core.js', 'LICENSE'], ESBUILD = 'esbuild@0.25.0';
const newer = (a, b) => { const [x, y] = [a, b].map(v => v.split('.').map(Number)); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
const city = readFileSync(join(ROOT, 'city.js'), 'utf8'), now = city.match(/import\('\/three\/([\d.]+)\/three\.min\.js'\)/)?.[1];
if (!now) throw new Error('city.js does not import three.js from /three/<version>/');

const about = await (await fetch('https://registry.npmjs.org/three')).json(), week = Date.now() - 7 * 864e5;
const next = Object.keys(about.versions).filter(v => /^\d+\.\d+\.\d+$/.test(v) && !about.versions[v].deprecated && Date.parse(about.time[v]) < week).reduce((a, b) => newer(b, a) ? b : a, now);
if (next === now) { console.log('three.js ' + now + ' is the newest, nothing to do'); process.exit(); }

const { tarball, integrity } = about.versions[next].dist, pack = Buffer.from(await (await fetch(tarball)).arrayBuffer());
if ('sha512-' + createHash('sha512').update(pack).digest('base64') !== integrity) throw new Error('the checksum of ' + tarball + ' is wrong');
const temp = mkdtempSync(join(tmpdir(), 'three-')); writeFileSync(join(temp, 'three.tgz'), pack);
execFileSync('tar', ['xzf', 'three.tgz', ...FILES.map(f => 'package/' + f)], { cwd: temp });
const home = join(ROOT, 'three', next); mkdirSync(home, { recursive: true }); cpSync(join(temp, 'package/LICENSE'), join(home, 'LICENSE'));
execFileSync('npx -y ' + ESBUILD + ' package/build/three.module.js --bundle --minify --format=esm --legal-comments=inline --log-level=warning --outfile=three.min.js', { cwd: temp, shell: true, stdio: 'inherit' });
cpSync(join(temp, 'three.min.js'), join(home, 'three.min.js'));
// the version before stays for the pages that are still in somebody's cache, older ones go
for (const old of readdirSync(join(ROOT, 'three'))) if (old !== next && old !== now) rmSync(join(ROOT, 'three', old), { recursive: true });

writeFileSync(join(ROOT, 'city.js'), city.replace('/three/' + now + '/', '/three/' + next + '/'));
const page = readFileSync(join(ROOT, 'index.html'), 'utf8');
writeFileSync(join(ROOT, 'index.html'), page.replaceAll('/three/' + now + '/', '/three/' + next + '/').replace(/\/city\.js\?v=(\d+)/, (_, v) => '/city.js?v=' + (+v + 1)));
execFileSync(process.execPath, [join(ROOT, 'tools/build.mjs')], { stdio: 'inherit' }); rmSync(temp, { recursive: true });
console.log('three.js ' + now + ' -> ' + next); if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'version=' + next + '\n');
