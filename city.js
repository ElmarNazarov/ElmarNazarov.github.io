// The 3D city behind the page. A classic script on purpose: index.html also works when opened by a double click.
(async () => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
// Fresh numbers: the profile repository recounts them every day. stats.js is the saved copy for when GitHub does not answer.
const LIVE = 'https://raw.githubusercontent.com/ElmarNazarov/ElmarNazarov/main/data/stats.json';
const stats = await fetch(LIVE, { signal: AbortSignal.timeout(2500) })
  .then(r => r.ok ? r.json() : Promise.reject(r.status))
  .then(s => s.year.length && s.streak && s.contributions ? s : Promise.reject('incomplete'))
  .catch(() => window.STATS);
const put = (k, v) => { const e = $(`[data-stat=${k}]`), label = LANG.says.figures?.[k]; e.textContent = LANG.says.number(v); if (label) e.previousElementSibling.textContent = label(v); };
const numbers = () => {
  put('all', Object.values(stats.contributions).reduce((a, b) => a + b, 0)); put('streak', stats.streak.days); put('year', stats.year_total); put('repos', stats.repos);
  $('#asof').textContent = LANG.says.date(stats.updated || stats.year.at(-1)[0]);
};
numbers(); addEventListener('langchange', numbers);

// Without WebGL or the library the page stays a normal page over a still picture
let THREE, renderer;
try {
  THREE = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
  renderer = new THREE.WebGLRenderer({ canvas: $('#city'), antialias: true, powerPreference: 'high-performance' });
} catch (e) { console.warn('3D is off:', e); document.body.classList.add('flat'); return; }

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, smooth = t => t * t * (3 - 2 * t);
const C = { sky: 0x0b4537, mint: 0x4dffb0, amber: 0xffb547, red: 0xff5a4d, glass: 0x06231d, road: 0x07211c };
const PAINTS = { Mint: '#2fe39a', Lime: '#b6f24a', Teal: '#18b8a0', White: '#f4fff9', Amber: '#ffb547', Sky: '#6fd0ff' };
const RIDES = { cub: 'Kart', racer: 'Racer', truck: 'Truck', hover: 'Hovercar' };

// ----- small helpers
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, .1, 900);
const mood = window.SEASON?.look || { sky: [[0, 2, 23, 19], [.4, 7, 58, 47], [.62, 18, 112, 90], [1, 11, 69, 55]], fog: C.sky, light: [0xc8fff0, 0x0a3a2e, 1.7], moon: [0xe6fff2, 2.4], ground: 0x06302a, road: C.road }; // seasons.js
scene.fog = new THREE.Fog(mood.fog, 40, 190);
scene.add(new THREE.HemisphereLight(...mood.light));
const moon = new THREE.DirectionalLight(...mood.moon);
moon.position.set(14, 18, -16);
scene.add(moon);
const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
const solid = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .42, metalness: .15, ...o });
const glow = (color, opacity) => basic(color, { transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const scaled = (geo, mat, x, y, z, a, b = a, c = a) => { const m = mesh(geo, mat, x, y, z); m.scale.set(a, b, c); return m; };
const neon = basic(C.mint), amber = basic(C.amber), red = basic(C.red), tyre = solid(0x03100d, { roughness: .9 }), glass = solid(C.glass, { roughness: .08, metalness: .6 });
const box = new THREE.BoxGeometry(1, 1, 1), ball = new THREE.SphereGeometry(1, 24, 18), tuft = new THREE.IcosahedronGeometry(1, 1);
let seed = 7;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
// Textures are counted pixel by pixel, not drawn on a 2D canvas: Safari adds noise to canvases against tracking, and it shows as coloured dots.
const paintTexture = (w, h, pixel) => {
  const d = new Uint8Array(w * h * 4);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) d.set(pixel(x + .5, h - y - .5), i); // rows go from the bottom up
  const t = new THREE.DataTexture(d, w, h); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};

// ----- sky: gradient, stars, two planets (one for each way the camera looks), meteors
const SKY = mood.sky; // from the top: place, then red, green, blue
scene.background = paintTexture(4, 512, (x, y) => {
  const t = y / 512, n = SKY.findIndex(s => s[0] >= t), a = SKY[n - 1], b = SKY[n], k = (t - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map(c => Math.round(lerp(a[c], b[c], k))).concat(255);
});
const starPos = [];
for (let i = 0; i < 900; i++) { const a = rnd(0, Math.PI * 2), r = rnd(260, 420); starPos.push(Math.cos(a) * r, rnd(18, 300), Math.sin(a) * r); }
const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3)),
  new THREE.PointsMaterial({ color: 0xd8ffea, size: 1.7, fog: false, transparent: true, opacity: .85 }));
scene.add(stars);
const planets = [[-40, 82, 250, 23], [78, 62, -250, 21]].map(([x, y, z, r]) => {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.z = .35;
  const globe = mesh(new THREE.IcosahedronGeometry(r, 3), new THREE.MeshStandardMaterial({ color: 0xa8efce, flatShading: true, fog: false, emissive: 0x1d6b52 }));
  const ring = mesh(new THREE.RingGeometry(r * 1.4, r * 2.05, 72), basic(C.mint, { side: THREE.DoubleSide, transparent: true, opacity: .55, fog: false }));
  ring.rotation.x = 1.25; g.add(globe, ring); g.userData = { tap: 'planet', globe, ring, kick: 0 }; scene.add(g); return g;
});
const meteors = Array.from({ length: 14 }, () => {
  const m = mesh(new THREE.CylinderGeometry(0, .5, 22, 5), basic(0xe6fff2, { transparent: true, opacity: 0, fog: false }));
  m.userData.t = 9; m.visible = false; scene.add(m); return m;
});

// ----- road
const LEN = 220, flat = (w, h, mat, y) => { const m = mesh(new THREE.PlaneGeometry(w, h), mat, 0, y); m.rotation.x = -Math.PI / 2; scene.add(m); };
const roadMat = solid(mood.road, { roughness: .6 });
flat(11, 700, roadMat, 0);
flat(900, 900, solid(mood.ground, { roughness: 1 }), -.06);
for (const s of [-1, 1]) scene.add(scaled(box, neon, s * 5.5, .5, 0, .16, .16, 700), scaled(box, solid(0x0d4a3c), s * 5.5, .2, 0, .3, .42, 700));
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), COL = new THREE.Color();
const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, .02, 2.6), basic(0x8fd8bd), 140);
for (let i = 0; i < 140; i++) dashes.setMatrixAt(i, M.makeTranslation(i % 2 ? 1.83 : -1.83, .02, (i >> 1) * 6 - 210));
dashes.frustumCulled = false; scene.add(dashes);

// ----- the city: 53 weeks of real contributions, seven floors each, repeated three times along the road
const weeks = [];
for (let i = 0; i < stats.year.length; i += 7) weeks.push(stats.year.slice(i, i + 7));
const totals = weeks.map(w => w.reduce((s, d) => s + d[1], 0)), bestWeek = Math.max(1, ...totals), bestDay = Math.max(1, ...stats.year.map(d => d[1]));
const N = weeks.length, hop = new Float32Array(N).fill(9), block1 = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
const towerMat = solid(0xffffff, { roughness: .55 }), floorMat = basic(0xffffff), farMat = solid(0x0e4d3f, { roughness: .9 });
const blocks = [-1, 0, 1].map(k => {
  const g = new THREE.Group(), make = (mat, n) => { const m = new THREE.InstancedMesh(block1, mat, n); m.frustumCulled = false; g.add(m); return m; };
  const towers = make(towerMat, N), floors = make(floorMat, N * 7), far = make(farMat, 150);
  towers.userData.tap = 'tower'; g.userData = { k, towers, floors, far }; scene.add(g); return g;
});
const tall = [], spots = [], far = []; // roofs, for the snow
function raise(i, lift = 0) {
  const x = (i % 2 ? 1 : -1) * (9.6 + (i % 3) * .9), z = -(i + .5) / N * LEN, h = (4 + 19 * totals[i] / bestWeek) * (1 + lift);
  tall[i] = h; spots[i] = [x, z];
  for (const { userData: { towers, floors } } of blocks) {
    towers.setMatrixAt(i, M.compose(V.set(x, 0, z), Q, S.set(3.4, h, 3.2)));
    for (let d = 0; d < 7; d++) floors.setMatrixAt(i * 7 + d, M.compose(V.set(x, h * (d + .75) / 8, z), Q, S.set(3.48, h * .045, 3.28)));
    towers.instanceMatrix.needsUpdate = floors.instanceMatrix.needsUpdate = true;
  }
}
const wall = i => i % 2 ? 0x1a7a61 : 0x14634f;
const paintTower = (i, c) => { for (const { userData: { towers } } of blocks) { towers.setColorAt(i, COL.set(c)); towers.instanceColor.needsUpdate = true; } };
const bright = new THREE.Color(0xc9ffe6);
weeks.forEach((w, i) => {
  raise(i); paintTower(i, wall(i));
  for (let d = 0; d < 7; d++) {
    const v = w[d]?.[1] || 0; COL.set(v ? 0x2fae82 : 0x0b4235); if (v) COL.lerp(bright, Math.sqrt(v / bestDay));
    for (const b of blocks) b.userData.floors.setColorAt(i * 7 + d, COL);
  }
});
for (let i = 0; i < 150; i++) {
  M.compose(V.set((i % 2 ? 1 : -1) * rnd(19, 64), 0, -rnd(0, LEN)), Q, S.set(rnd(4, 9), rnd(4, 24), rnd(4, 9))); far.push([V.x, V.z, S.x, S.y, S.z]);
  for (const b of blocks) b.userData.far.setMatrixAt(i, M);
}

// ----- vehicles, driving towards -Z
const beamGeo = new THREE.ConeGeometry(1.1, 7, 20, 1, true).translate(0, -3.5, 0).rotateX(Math.PI / 2), beamMat = glow(C.amber, .1);
const underMat = new THREE.MeshBasicMaterial({
  map: paintTexture(128, 128, (x, y) => [255, 255, 255, Math.round(255 * Math.max(0, 1 - Math.hypot(x - 64, y - 64) / 64))]),
  color: C.mint, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false });
// The bodies are skins stretched over cross-sections: place along the car (the front is at -z), half width, bottom and top.
const loft = (st, n = 4, lean = .12, rings = 30, around = 28) => {
  const pos = [], idx = [], at = f => { const i = Math.min(st.length - 2, Math.floor(f)), t = f - i, g = k => st[clamp(k, 0, st.length - 1)]; return [0, 1, 2, 3].map(c => { const a = g(i - 1)[c], b = g(i)[c], d = g(i + 1)[c], e = g(i + 2)[c]; return .5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); }); };
  const rows = Array.from({ length: rings + 1 }, (_, i) => [...at(i / rings * (st.length - 1)), 1]), first = rows[0], end = rows[rings], less = (r, dz, k) => [r[0] + dz, r[1], r[2], r[3], k];
  rows.unshift(less(first, -.07, .001), less(first, -.06, .55), less(first, -.035, .86)); rows.push(less(end, .035, .86), less(end, .06, .55), less(end, .07, .001));
  const p = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  rows.forEach(([z, w, lo, hi, k], i) => { for (let j = 0; j < around; j++) {
    const a = j / around * Math.PI * 2, up = p(Math.sin(a), 2 / n); pos.push(w * k * p(Math.cos(a), 2 / n) * (1 - lean * Math.max(0, up)), (lo + hi) / 2 + (hi - lo) / 2 * k * up, z);
    if (i) { const b = (i - 1) * around + j, c = (i - 1) * around + (j + 1) % around; idx.push(b, c, b + around, c, c + around, b + around); }
  } });
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const rbox = (w, h, d, r = .05) => { // a box with soft edges
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r; s.moveTo(-x, -y - 0).lineTo(x, -y).lineTo(x, y).lineTo(-x, y).closePath();
  return new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, d - 2 * r), bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3 }).translate(0, 0, -Math.max(.001, d - 2 * r) / 2);
};
const fuse = list => { const pos = [], nor = []; for (const q of list) { const g = q.index ? q.toNonIndexed() : q; for (const v of g.attributes.position.array) pos.push(v); for (const v of g.attributes.normal.array) nor.push(v); } return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); };
// what the paint, the chrome and the glass reflect: the sky of the day, two long lamps and the lit road
const shine = (() => {
  const t = paintTexture(256, 128, (x, y) => {
    const v = y / 128, lamp = Math.max(0, 1 - Math.abs(v - .3) / .035) * (Math.sin(x / 256 * Math.PI * 4) > -.2 ? 1 : 0), k = Math.min(1, v * 1.25), n = Math.max(1, SKY.findIndex(s => s[0] >= k)), a = SKY[n - 1], b = SKY[n], m = (k - a[0]) / (b[0] - a[0]), low = Math.max(0, (v - .5) * 5);
    return [1, 2, 3].map(c => Math.round(Math.min(255, lerp(Math.min(255, lerp(a[c], b[c], m) * 1.5 + 26), [10, 34, 28][c - 1], Math.min(1, low)) + lamp * 235))).concat(255);
  }); t.mapping = THREE.EquirectangularReflectionMapping;
  const make = new THREE.PMREMGenerator(renderer), map = make.fromEquirectangular(t).texture; make.dispose(); t.dispose(); return map;
})();
const MATTER = {
  chrome: solid(0xe4f0ec, { roughness: .16, metalness: 1, envMap: shine }), dark: solid(0x0d1715, { roughness: .55, metalness: .2, envMap: shine, envMapIntensity: .5 }), tint: solid(0x0a2621, { roughness: .06, metalness: .75, envMap: shine, envMapIntensity: 1.3 }),
  screen: solid(0xbff5e2, { roughness: .05, metalness: .3, envMap: shine, transparent: true, opacity: .26, depthWrite: false, side: THREE.DoubleSide }), seat: solid(0x4a2a1c, { roughness: .75, metalness: 0 }), white: solid(0xf4fff9, { roughness: .3, envMap: shine }),
  neon, red, lamp: basic(0xfff3cf), amber, tyre: solid(0x0b1110, { roughness: .92, metalness: 0 }),
};
const MODELS = {};
function model(kind, open) { // every part of one material becomes one mesh
  const key = kind + open; if (MODELS[key]) return MODELS[key];
  const parts = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  const put = (mat, geo, x = 0, y = 0, z = 0, r = [0, 0, 0], s = [1, 1, 1]) => (parts[mat] ??= []).push(geo.clone().applyMatrix4(M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s))));
  const both = (mat, geo, x, y, z, r, s) => { // on the right, and its mirror image on the left
    put(mat, geo, x, y, z, r, s); const a = parts[mat].at(-1), g = a.index ? a.toNonIndexed() : a.clone();
    for (const v of [g.attributes.position, g.attributes.normal]) for (let i = 0; i < v.count; i += 3) { const p = [0, 2, 1].map(k => [-v.getX(i + k), v.getY(i + k), v.getZ(i + k)]); p.forEach((c, k) => v.setXYZ(i + k, ...c)); }
    parts[mat].push(g);
  };
  const cyl = (r, h, n = 20) => new THREE.CylinderGeometry(r, r, h, n), ring = (r, t, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 8, 28, arc), bulb = new THREE.SphereGeometry(1, 18, 12);
  const pipe = (pts, r = .035) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v => new THREE.Vector3(...v))), 24, r, 8);
  const arch = (mat, z, R, y, x = .95, t = .1, wide = 1.7) => both(mat, new THREE.TorusGeometry(R, t, 8, 24, Math.PI).rotateY(Math.PI / 2), x, y, z, [0, 0, 0], [wide, 1, 1]);
  const well = (z, y, r = .5) => both('tyre', cyl(r, .3, 28).rotateZ(Math.PI / 2), .84, y, z); // the dark behind the wheel
  const lights = (x, y, z, r) => { both('chrome', ring(r, r * .2), x, y, z); both('dark', bulb, x, y, z + .02, undefined, [r, r, .05]); both('lamp', bulb, x, y, z - .02, undefined, [r * .74, r * .74, .06]); };
  const wind = (z, y, r, h, half, back = .1) => { // a curved windscreen with a chrome edge
    put('screen', new THREE.CylinderGeometry(r - back, r, h, 24, 1, true, Math.PI - half, half * 2), 0, y + h / 2, z + r);
    put('chrome', new THREE.TorusGeometry(r - back, .022, 6, 28, half * 2).rotateZ(Math.PI / 2 - half).rotateX(-Math.PI / 2), 0, y + h, z + r);
    for (const q of [-1, 1]) put('chrome', pipe([[q * Math.sin(half) * r, y - .02, z + r - Math.cos(half) * r], [q * Math.sin(half) * (r - back), y + h, z + r - Math.cos(half) * (r - back)]], .022));
  };
  const seat = (y, z, w = .92) => { put('seat', rbox(w, .72, .2, .08), 0, y + .3, z, [.16, 0, 0]); for (const q of [-1, 0, 1]) put('dark', rbox(.02, .56, .03, .008), q * w * .24, y + .32, z - .11, [.16, 0, 0]); both('seat', rbox(.16, .5, .34, .07), w / 2 - .02, y + .16, z - .12, [.16, 0, 0]); };
  const mirrors = (x, y, z) => { both('dark', cyl(.022, .4, 8), x - .1, y - .02, z, [0, 0, -1]); both('paint', bulb, x + .08, y + .08, z, undefined, [.13, .09, .08]); both('chrome', bulb, x + .08, y + .08, z + .045, undefined, [.1, .066, .045]); };
  const tail = (x, y, z, w, h) => { both('dark', rbox(w + .08, h + .07, .08, .03), x, y, z); both('red', rbox(w, h, .08, .03), x, y, z + .03); };
  const stripes = (B, w = .1, x = .17) => { const g = loft(B.map(([z, , , hi]) => [z, w, hi - .12, hi + .014]), 8, 0, 30, 16); put('white', g, -x); put('white', g, x); };
  if (kind === 'cub') { // a little roadster with separate wings
    const B = [[-2.1, .5, .42, .7], [-1.75, .7, .34, .88], [-1.2, .78, .3, 1], [-.7, .8, .3, 1.03], [-.2, .82, .3, .93], [.7, .84, .3, .95], [1.25, .84, .32, 1.06], [1.75, .76, .38, 1.02], [2.05, .56, .46, .86]];
    put('paint', loft(B)); stripes(B.slice(0, 4)); stripes(B.slice(6)); put('dark', loft(B.map(([z, w, lo]) => [z, w + .03, lo - .08, lo + .12]), 6, 0));
    put('dark', loft([[-.55, .42, .7, 1], [-.3, .6, .7, .99], [.4, .62, .7, .99], [.9, .5, .7, 1.05]], 4, 0)); seat(.9, .82); put('chrome', ring(.46, .035, Math.PI), 0, 1.06, 1.1, [.1, 0, 0]);
    for (const z of [-1.28, 1.22]) { arch('paint', z, .53, .4, .97); arch('chrome', z, .47, .4, 1.13, .016, 1); well(z, .42, .47); }
    both('paint', loft([[-.95, .1, .3, .46], [0, .13, .28, .44], [.9, .1, .3, .46]], 4, 0, 10, 14), .93); both('neon', rbox(.03, .035, 1.5, .012), 1.05, .4, -.03);
    put('dark', loft([[-2.2, .34, .5, .74], [-2.1, .36, .48, .76]], 5, 0, 4, 24)); for (let i = 0; i < 6; i++) put('chrome', rbox(.022, .2, .03, .008), (i - 2.5) * .1, .62, -2.28); put('chrome', new THREE.TorusGeometry(.3, .02, 6, 28), 0, .62, -2.27, [0, 0, 0], [1.2, .47, 1]);
    lights(.6, .82, -2.1, .17); both('paint', bulb, .6, .82, -1.84, undefined, [.185, .185, .25]); put('chrome', pipe([[-.98, .36, -2.0], [-.5, .34, -2.3], [.5, .34, -2.3], [.98, .36, -2.0]], .045)); both('amber', bulb, .9, .62, -1.86, undefined, [.06, .05, .05]);
    for (const q of [-1, 1]) for (let i = 0; i < 4; i++) put('dark', rbox(.02, .035, .16, .008), q * .795, .8, -1.25 + i * .14, [.5, 0, q * -.12]);
    wind(-.86, .98, .86, .3, .72); mirrors(.84, 1.12, -.62); tail(.5, .74, 2.07, .2, .11); put('chrome', pipe([[-.9, .42, 1.98], [-.45, .4, 2.24], [.45, .4, 2.24], [.9, .42, 1.98]], .04)); both('chrome', cyl(.07, .34).rotateX(Math.PI / 2), .3, .34, 2.12); both('tyre', cyl(.05, .35).rotateX(Math.PI / 2), .3, .34, 2.125);
    both('dark', rbox(.05, .46, .16, .02), .55, 1.22, 1.8, [-.2, 0, 0]); put('paint', loft([[1.62, .98, 1.42, 1.47], [1.82, 1, 1.42, 1.5], [2.06, .98, 1.47, 1.52]], 6, 0, 8, 28)); both('dark', rbox(.04, .26, .5, .018), 1, 1.46, 1.84); put('white', rbox(.5, .16, .03, .012), 0, .66, 2.13);
  }
  if (kind === 'racer') { // low and wide
    const B = [[-2.15, .74, .3, .5], [-1.8, .9, .26, .66], [-1.2, .95, .24, .82], [-.5, .9, .24, .88], [.2, .9, .24, .9], [.8, .95, .24, .97], [1.4, .97, .28, 1.04], [1.9, .93, .36, 1.02], [2.1, .84, .44, .94]];
    put('paint', loft(B, 4.6, .16)); put('dark', loft(B.map(([z, w, lo]) => [z, w + .02, lo - .06, lo + .1]), 6, 0)); if (open) stripes(B.slice(0, 5)); else stripes(B.slice(0, 4));
    put('dark', loft([[-2.3, .82, .2, .25], [-1.9, 1, .2, .26]], 6, 0, 4, 24)); put('dark', loft([[-2.24, .42, .32, .48], [-2.1, .44, .32, .5]], 6, 0, 4, 24)); both('dark', bulb, .68, .42, -2.13, [0, -.35, 0], [.17, .1, .08]);
    both('dark', bulb, .6, .585, -1.93, [.3, -.35, -.16], [.21, .07, .17]); both('lamp', bulb, .6, .628, -1.95, [.3, -.35, -.16], [.165, .05, .125]); both('neon', bulb, .62, .52, -2.13, [0, -.35, 0], [.2, .016, .05]);
    for (const z of [-1.28, 1.22]) { arch('paint', z, .5, .42, .93, .09, 1.5); well(z, .42, .47); }
    both('dark', loft([[-.1, .02, .5, .56], [.3, .09, .42, .76], [.72, .1, .42, .8]], 4, 0, 8, 16), .92); both('neon', rbox(.025, .03, 1.6, .01), .985, .34, -.03);
    for (let i = 0; i < 4; i++) put('dark', rbox(.9 - i * .06, .03, .09, .012), 0, 1.055 - i * .004, 1.36 + i * .15, [-.1, 0, 0]); both('dark', rbox(.2, .02, .34, .009), .5, .83, -1.25, [.14, 0, -.12]);
    put('dark', rbox(1.5, .2, .06, .03), 0, .74, 2.14); put('red', rbox(1.44, .04, .06, .015), 0, .82, 2.17); both('red', rbox(.2, .09, .06, .02), .62, .74, 2.16); for (let i = -2; i < 3; i++) put('dark', rbox(.025, .2, .4, .01), i * .25, .32, 2.04); both('chrome', cyl(.09, .2).rotateX(Math.PI / 2), .2, .5, 2.16); both('tyre', cyl(.07, .21).rotateX(Math.PI / 2), .2, .5, 2.165);
    both('dark', rbox(.05, .4, .2, .02), .56, 1.18, 1.86, [-.3, 0, 0]); put('paint', loft([[1.66, 1, 1.38, 1.42], [1.86, 1.03, 1.38, 1.46], [2.16, 1.01, 1.45, 1.49]], 6, 0, 8, 28)); both('paint', rbox(.04, .3, .58, .018), 1.03, 1.4, 1.9);
    mirrors(.9, 1.02, -.6);
    if (open) { put('dark', loft([[-.55, .42, .6, .915], [-.3, .6, .6, .925], [.4, .62, .6, .96], [.8, .5, .6, 1.0]], 4, 0)); seat(.84, .8, .86); wind(-.86, .87, .9, .34, .74, .16); both('paint', loft([[.92, .16, .8, 1.36], [1.2, .15, .8, 1.26], [1.7, .08, .8, 1.06]], 3, .1, 10, 18), .38); }
    else { const C = [[-.95, .52, .7, .86], [-.45, .7, .7, 1.24], [.05, .72, .7, 1.42], [.6, .7, .7, 1.4], [1.15, .62, .7, 1.2], [1.6, .5, .7, 1.02]]; put('tint', loft(C, 3.4, .2)); put('paint', loft([[-.3, .42, 1.26, 1.345], [.05, .5, 1.34, 1.445], [.6, .48, 1.32, 1.425], [1.1, .4, 1.14, 1.255]], 4, .1, 12, 24)); both('paint', pipe([[.66, .86, -.72], [.6, 1.16, -.38], [.5, 1.37, .02]], .03), 0, 0, 0); both('paint', pipe([[.7, .92, .62], [.62, 1.18, .62], [.52, 1.38, .5]], .035), 0, 0, 0); }
  }
  if (kind === 'truck') { // a pickup for bad roads
    const B = [[-2.05, .8, .56, 1.02], [-1.85, .9, .5, 1.14], [-1.2, .92, .46, 1.22], [-.6, .92, .46, 1.26], [.4, .92, .46, 1.22], [1.2, .92, .46, 1.2], [1.9, .92, .5, 1.2], [2.05, .88, .54, 1.16]];
    put('paint', loft(B, 7, .05)); put('dark', loft(B.map(([z, w, lo]) => [z, w - .02, lo - .1, lo + .1]), 6, 0));
    for (const z of [-1.28, 1.22]) { arch('dark', z, .56, .47, .95, .085, 2); well(z, .47, .53); }
    put('dark', rbox(1.3, .3, .1, .04), 0, .92, -2.12); for (let i = 0; i < 7; i++) put('chrome', rbox(.05, .22, .05, .015), (i - 3) * .12, .92, -2.17); lights(.66, .93, -2.15, .14);
    put('dark', rbox(1.95, .2, .26, .07), 0, .56, -2.22); both('chrome', bulb, .55, .58, -2.36, undefined, [.08, .08, .05]); both('lamp', bulb, .55, .58, -2.38, undefined, [.06, .06, .04]); put('chrome', pipe([[-.5, .6, -2.36], [-.48, 1.02, -2.4], [0, 1.1, -2.42], [.48, 1.02, -2.4], [.5, .6, -2.36]], .04));
    put('paint', loft([[-1.8, .5, 1.05, 1.2], [-1.2, .56, 1.1, 1.285], [-.75, .54, 1.1, 1.3]], 5, .1, 10, 24)); both('dark', rbox(.18, .02, .3, .009), .26, 1.29, -1.15, [.05, 0, 0]);
    both('dark', rbox(.16, .06, 1.5, .025), 1, .48, -.02); both('chrome', rbox(.05, .03, 1.3, .012), 1.05, .52, -.02); both('dark', rbox(.03, .05, .2, .015), .95, 1.02, .28); both('neon', rbox(.025, .035, 1.5, .012), .945, .84, -.02);
    put('dark', rbox(1.5, .06, 1.02, .02), 0, 1.2, 1.42); both('paint', rbox(.12, .16, 1.24, .04), .84, 1.24, 1.4); put('paint', rbox(1.72, .16, .1, .04), 0, 1.24, 2.02); for (let i = -3; i < 4; i++) put('tyre', rbox(.05, .03, .96, .01), i * .2, 1.24, 1.42);
    put('seat', rbox(.6, .36, .5, .04), -.36, 1.4, 1.6); put('seat', rbox(.46, .28, .42, .04), .34, 1.36, 1.3); for (const q of [-.5, -.22]) put('amber', rbox(.04, .37, .51, .01), q, 1.4, 1.6);
    tail(.8, .98, 2.07, .1, .26); put('dark', rbox(1.8, .16, .16, .05), 0, .56, 2.14); put('white', rbox(.44, .15, .03, .012), 0, .84, 2.12); both('chrome', cyl(.06, .3).rotateX(Math.PI / 2), .6, .44, 2.1);
    mirrors(.96, 1.36, -.62);
    if (open) { put('dark', loft([[-.55, .5, .9, 1.27], [-.3, .66, .9, 1.27], [.4, .68, .9, 1.26], [.72, .6, .9, 1.26]], 5, 0)); seat(1.12, .66); wind(-.86, 1.24, 1.5, .4, .52, .1);
      for (const z of [.86]) put('chrome', pipe([[-.8, 1.2, z], [-.76, 2, z], [-.5, 2.24, z], [.5, 2.24, z], [.76, 2, z], [.8, 1.2, z]], .05)); both('chrome', pipe([[.72, 1.9, .86], [.78, 1.5, 1.5], [.82, 1.26, 1.9]], .035), 0, 0, 0); }
    else { put('tint', loft([[-.95, .74, 1.1, 1.24], [-.6, .82, 1.1, 1.72], [-.1, .84, 1.1, 1.92], [.45, .84, 1.1, 1.9], [.76, .8, 1.1, 1.82]], 6, .12)); put('paint', loft([[-.42, .68, 1.78, 1.87], [-.1, .74, 1.86, 1.965], [.45, .74, 1.84, 1.95], [.76, .7, 1.76, 1.87]], 6, .08, 12, 24)); for (const z of [.12, .78]) both('paint', rbox(.06, .72, .09, .02), .81, 1.5, z, [0, 0, .1]); both('paint', pipe([[.8, 1.22, -.86], [.76, 1.62, -.6], [.7, 1.86, -.3]], .035), 0, 0, 0); }
    for (let i = 0; i < 4; i++) { const y = open ? 2.36 : 2.03, z = open ? .84 : -.2; put('dark', cyl(.09, .1).rotateX(Math.PI / 2), (i - 1.5) * .26, y, z); put('lamp', cyl(.07, .11).rotateX(Math.PI / 2), (i - 1.5) * .26, y, z - .01); }
  }
  if (kind === 'hover') { // no wheels: four turbines
    const B = [[-2.2, .24, .78, .92], [-1.7, .62, .66, 1.02], [-.9, .88, .56, 1.12], [0, .96, .52, 1.17], [.9, .94, .54, 1.18], [1.6, .76, .6, 1.14], [2.05, .5, .7, 1.04]];
    put('paint', loft(B, 3, .1)); put('dark', loft(B.map(([z, w, lo, hi]) => [z, w * .86, lo - .1, lerp(lo, hi, .4)]), 3, 0)); stripes(B.slice(0, 4), .07, .13);
    both('neon', pipe([[.42, .9, -1.98], [.72, .86, -1.5], [.96, .84, -.6], [1, .84, .4], [.9, .86, 1.3]], .02), 0, 0, 0); both('dark', bulb, .3, .93, -1.98, [.25, -.5, -.2], [.17, .06, .15]); both('lamp', bulb, .3, .968, -2.0, [.25, -.5, -.2], [.13, .045, .11]);
    for (const z of [-1.1, 1.1]) { both('paint', loft([[z - .62, .2, .56, .78], [z - .3, .34, .44, .86], [z + .3, .34, .44, .86], [z + .62, .2, .56, .78]], 3, 0, 14, 22), .98); both('chrome', ring(.32, .035).rotateX(Math.PI / 2), .98, .43, z); both('dark', cyl(.31, .1, 26), .98, .45, z); both('neon', ring(.24, .035).rotateX(Math.PI / 2), .98, .39, z); both('neon', cyl(.09, .06), .98, .38, z); for (let i = 0; i < 6; i++) both('chrome', rbox(.2, .015, .05, .006), .98 + Math.cos(i * 1.047) * .15, .39, z, [0, 0, 0]); }
    both('dark', loft([[-1.1, .05, .8, .98], [-.7, .12, .76, 1.02], [-.4, .08, .78, 1]], 3, 0, 8, 16), .84); both('chrome', ring(.17, .03), .34, .88, 2.1); both('neon', cyl(.15, .05).rotateX(Math.PI / 2), .34, .88, 2.09); both('dark', cyl(.17, .3).rotateX(Math.PI / 2), .34, .88, 1.96); put('red', rbox(.36, .05, .05, .02), 0, .94, 2.12);
    both('paint', loft([[1.1, .03, 1.05, 1.2], [1.6, .05, 1.05, 1.62], [2.1, .035, 1.3, 1.78]], 4, 0, 10, 14), .72, 0, 0, [0, 0, -.18]); both('red', bulb, .98, .7, 1.74, undefined, [.13, .05, .05]);
    if (open) { put('dark', loft([[-.6, .4, .9, 1.17], [-.3, .58, .9, 1.19], [.4, .62, .9, 1.2], [.85, .5, .9, 1.2]], 3.4, 0)); seat(1.06, .82, .86); wind(-.98, 1.1, .92, .4, .76, .22); put('paint', loft([[.92, .34, 1, 1.46], [1.3, .3, 1, 1.38], [1.9, .12, 1, 1.12]], 3, .1, 10, 22)); }
    else { put('tint', loft([[-1.15, .3, .95, 1.08], [-.6, .6, .95, 1.46], [0, .7, .95, 1.66], [.6, .66, .95, 1.6], [1.25, .42, .95, 1.28]], 2.6, .1)); put('chrome', new THREE.TorusGeometry(.69, .02, 6, 30, Math.PI), 0, .97, .06, [0, 0, 0], [1, 1, 1]); }
  }
  return MODELS[key] = Object.entries(parts).map(([mat, list]) => [mat, fuse(list)]);
}
const WHEELS = {};
function wheelParts(q) { // tyre, disc, five double spokes and a glowing ring; q is the side of the car
  if (WHEELS[q]) return WHEELS[q];
  const tyreGeo = new THREE.LatheGeometry([[.27, -.16], [.36, -.175], [.405, -.15], [.42, -.09], [.42, .09], [.405, .15], [.36, .175], [.27, .16]].map(v => new THREE.Vector2(...v)), 32).rotateZ(Math.PI / 2), tread = [], alloy = [], x = q * .13;
  for (let i = 0; i < 26; i++) tread.push(new THREE.BoxGeometry(.13, .02, .05).translate(i % 2 ? .08 : -.08, .422, 0).rotateX(i / 26 * Math.PI * 2));
  for (let i = 0; i < 5; i++) for (const d of [-.13, .13]) alloy.push(new THREE.BoxGeometry(.045, .23, .038).translate(x + q * .02, .165, 0).rotateX(i / 5 * Math.PI * 2 + d));
  alloy.push(new THREE.TorusGeometry(.275, .024, 8, 32).rotateY(Math.PI / 2).translate(q * .165, 0, 0), new THREE.CylinderGeometry(.07, .085, .07, 16).rotateZ(-q * Math.PI / 2).translate(x + q * .035, 0, 0), new THREE.CylinderGeometry(.2, .2, .02, 24).rotateZ(Math.PI / 2).translate(q * .06, 0, 0));
  return WHEELS[q] = [['tyre', fuse([tyreGeo, ...tread])], ['dark', new THREE.CylinderGeometry(.275, .275, .02, 24).rotateZ(Math.PI / 2).translate(q * .03, 0, 0)], ['chrome', fuse(alloy)], ['neon', fuse([new THREE.TorusGeometry(.305, .012, 6, 32).rotateY(Math.PI / 2).translate(q * .172, 0, 0), new THREE.CylinderGeometry(.03, .03, .02, 12).rotateZ(Math.PI / 2).translate(q * .2, 0, 0)])]];
}
const padGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function vehicle(kind, color, open = false) { // open: without a roof, for the cub
  const g = new THREE.Group(), body = new THREE.Group(), paint = solid(color, { roughness: .24, metalness: .35, envMap: shine, envMapIntensity: .9 }), wheels = [], big = kind === 'truck' ? 1.14 : 1;
  g.add(body); for (const [mat, geo] of model(kind, open)) { const m = new THREE.Mesh(geo, mat === 'paint' ? paint : MATTER[mat]); if (mat === 'screen') m.renderOrder = 2; body.add(m); }
  for (const s of [-1, 1]) {
    const [bx, by] = { cub: [.72, .8], racer: [.68, .62], truck: [.66, .9], hover: [.4, .92] }[kind]; body.add(mesh(beamGeo, beamMat, s * bx, by, -2.12));
    if (kind !== 'hover') for (const z of [-1.28, 1.22]) {
      const w = new THREE.Group(); w.position.set(s * .98, .42 * big, z); w.scale.setScalar(big); for (const [mat, geo] of wheelParts(s)) w.add(new THREE.Mesh(geo, MATTER[mat]));
      wheels.push(w); g.add(w);
    }
  }
  g.add(scaled(padGeo, underMat, 0, .04, 0, 4.4, 1, 7));
  g.userData = { tap: 'car', body, wheels, kind, spin: 0, hop: 9, phase: rnd(0, 6) };
  return g;
}

// ----- the lion cub
function lion() {
  const g = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(), plush = c => solid(c, { roughness: .85, metalness: 0 });
  const fur = plush(0xf7c873), mane = plush(0xcf7020), cream = plush(0xfff1d2), dark = solid(0x5a2c12);
  head.position.y = 1.18; tail.position.set(.25, .5, .5); g.add(head, tail);
  head.add(scaled(ball, fur, 0, 0, 0, .56, .53, .52), scaled(tuft, mane, 0, 0, .5, .36));
  for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2; head.add(scaled(tuft, mane, Math.cos(a) * .58, Math.sin(a) * .57, .1, .25)); }
  for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2 + .3; head.add(scaled(tuft, mane, Math.cos(a) * .42, Math.sin(a) * .42, .38, .3)); }
  for (const s of [-1, 1]) {
    head.add(scaled(ball, fur, s * .45, .56, -.1, .19, .19, .1), scaled(ball, dark, s * .45, .56, -.17, .1, .1, .06), scaled(ball, cream, s * .12, -.2, -.47, .17, .14, .14));
    const arm = mesh(new THREE.CapsuleGeometry(.1, .42, 4, 10), fur, s * .3, .56, -.28); arm.rotation.set(1.25, 0, -s * .25);
    g.add(arm, scaled(ball, cream, s * .23, .6, -.62, .12));
  }
  const chin = scaled(ball, cream, 0, -.292, -.455, .11, .1, .105); // two cheeks and a round chin, as on the avatar
  const visor = mesh(new THREE.CapsuleGeometry(.17, .62, 6, 16).rotateZ(Math.PI / 2), glass, 0, .13, -.42); visor.scale.z = .75;
  head.add(scaled(ball, dark, 0, -.09, -.6, .085, .06, .05), chin, visor, scaled(box, neon, 0, .13, -.56, .62, .045, .02), scaled(box, neon, 0, .31, -.42, .74, .03, .06));
  const wheel = mesh(new THREE.TorusGeometry(.26, .04, 8, 20), tyre, 0, .55, -.64); wheel.rotation.x = -.5;
  // spokes, a hub and the column that goes down into the car
  const column = mesh(new THREE.CylinderGeometry(.045, .07, .76, 10).translate(0, -.38, 0).rotateX(.62), tyre, 0, 0, 0); wheel.add(column, scaled(ball, neon, 0, 0, .02, .07, .07, .04));
  for (const a of [0, 2.1, 4.2]) { const spoke = mesh(new THREE.BoxGeometry(.045, .26, .035), tyre, Math.sin(a) * .13, -Math.cos(a) * .13, 0); spoke.rotation.z = a; wheel.add(spoke); }
  const rope = mesh(new THREE.CapsuleGeometry(.05, .8, 4, 8), fur, 0, .4, .3); rope.rotation.x = .65;
  tail.add(rope, scaled(tuft, mane, 0, .78, .6, .17)); g.add(scaled(ball, fur, 0, .42, .12, .42, .5, .36), wheel);
  g.userData = { tap: 'lion', head, tail }; return g;
}
const SEAT = { cub: [.56, .12, 1], racer: [.5, .12, .86], truck: [.84, 0, .86], hover: [.8, .1, .86] }; // height, place, size: the cub sits in the cockpit
const car = new THREE.Group(), cub = lion();
let ride, kind = 'cub', paint = 'Mint', hopT = 9, twirl = 0;
function fit() {
  if (ride) car.remove(ride);
  ride = vehicle(kind, PAINTS[paint], true);
  const [y, z, s] = SEAT[kind]; cub.position.set(0, y, z); cub.scale.setScalar(s);
  ride.userData.body.add(cub); car.add(ride);
}
fit(); scene.add(car);

// ----- traffic: kind, colour, lane, height, own speed
const traffic = [['racer', 'Sky', -2.4, 0, 9], ['truck', 'Amber', 4.5, 0, 6], ['hover', 'Lime', -7.2, 6.5, 26], ['hover', 'White', 7.4, 9, 20], ['racer', 'Lime', 2.4, 0, 13], ['hover', 'Teal', -1.5, 13, 34], ['truck', 'White', -4.5, 0, 4]]
  .map(([k, c, x, y, v], i) => { const t = vehicle(k, PAINTS[c]); t.position.set(x, y, 46 - i * 33); Object.assign(t.userData, { v, y, lane: Math.abs(x) }); scene.add(t); return t; });

// ----- holograms of the projects
const holo = new THREE.Group(), shapes = {}, add = (k, ...m) => (shapes[k] ??= new THREE.Group()).add(...m);
const wire = basic(C.mint, { wireframe: true, transparent: true, opacity: .75 });
const cone = mesh(new THREE.ConeGeometry(2.3, 3.2, 28, 1, true).rotateX(Math.PI).translate(0, -2.3, 0), glow(C.mint, .08));
holo.position.set(0, 5.4, 0); holo.add(cone); scene.add(holo);
{ // a magnifying lens with a proven crystal inside
  const handle = mesh(new THREE.CapsuleGeometry(.12, 1, 4, 10), amber, 1.35, -1.35); handle.rotation.z = .78;
  add('lens', handle, mesh(new THREE.TorusGeometry(1.35, .09, 10, 48), neon), mesh(new THREE.CircleGeometry(1.3, 40), glow(C.mint, .13)), mesh(new THREE.OctahedronGeometry(.62), solid(C.mint, { flatShading: true, emissive: 0x0b5a3e })));
}
function beetle(mat, k = 1) {
  const b = new THREE.Group(); b.add(scaled(tuft, mat, 0, 0, 0, .72 * k, .5 * k, .94 * k), scaled(tuft, mat, 0, .05, -1.05 * k, .36 * k));
  for (const q of [-1, 1]) for (const z of [-.5, 0, .5]) { const l = scaled(box, mat, q * .85 * k, -.2 * k, z * k, .7 * k, .06, .06); l.rotation.set(0, q * z * .7, -q * .5); b.add(l); }
  return b;
}
for (const s of [-1, 1]) { const b = beetle(s < 0 ? solid(0xff7a5c, { flatShading: true }) : wire); b.position.x = s * 1.15; add('bug', b); } // a bug and its clone
for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) for (let y = 0; y <= (x * 2 + z) % 3; y++) // a warehouse of boxes
  add('erp', scaled(box, (x + y + z) % 3 ? wire : solid([0x2fe39a, 0xffb547, 0x6fd0ff][x]), (x - 1) * .85, y * .72 - .9, (z - 1) * .85, .74, .62, .74));
{ // matched records as a network
  const p = Array.from({ length: 22 }, (_, i) => { const y = 1 - 2 * (i + .5) / 22, r = Math.sqrt(1 - y * y), a = i * 2.4; return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(1.5); });
  const links = []; p.forEach((a, i) => { add('data', mesh(new THREE.OctahedronGeometry(.13), i % 4 ? neon : amber, a.x, a.y, a.z)); p.slice(i + 1).forEach(b => a.distanceTo(b) < 1.05 && links.push(a, b)); });
  add('data', new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(links), new THREE.LineBasicMaterial({ color: C.mint })));
}
for (let i = 0; i < 4; i++) { // a rollout: steps climbed one at a time, the last one still a plan
  const x = (i - 1.5) * .8, h = .5 + i * .5;
  add('rollout', scaled(box, i < 3 ? solid([0x18b8a0, 0x2fe39a, 0xb6f24a][i]) : wire, x, h / 2 - 1.2, 0, .7, h, 1.1), mesh(new THREE.OctahedronGeometry(.16), i < 3 ? neon : amber, x, h - .85, 0));
}
for (const s of [-1, 1]) for (let y = 0; y < 4; y++) { // two systems side by side, one record does not match
  const odd = y === 2, d = mesh(new THREE.CylinderGeometry(.68, .68, .42, 28), odd ? (s < 0 ? amber : red) : solid(s < 0 ? 0x2fe39a : 0x6fd0ff), s * .95, y * .56 - .85, 0);
  add('state', d); if (s > 0) add('state', scaled(box, odd ? red : neon, 0, y * .56 - .85, 0, odd ? .16 : .56, .05, .05));
}
add('chat', mesh(new THREE.TorusKnotGeometry(.85, .24, 110, 12, 2, 3), wire), mesh(new THREE.IcosahedronGeometry(.42, 0), amber));
for (const s of Object.values(shapes)) { s.userData.size = 0; holo.add(s); }
holo.userData.tap = 'holo';
let shown = 'lens', holoSpin = 0, holoVel = 0;

// ----- the game: collect green commits, avoid red bugs
const items = Array.from({ length: 26 }, (_, i) => {
  const bad = i % 4 === 3, g = bad ? beetle(solid(0xff5a4d, { flatShading: true, emissive: 0x5a120c }), .85) : new THREE.Group();
  if (!bad) g.add(mesh(new THREE.OctahedronGeometry(.55), neon), mesh(new THREE.TorusGeometry(.85, .04, 6, 28), neon));
  g.visible = false; g.userData.bad = bad; scene.add(g); return g;
});
const TIME = 45, game = { on: false, t: 0, score: 0, x: 0, aim: 0, hit: 0 }, keys = {};
const respawn = (g, z) => { g.position.set((Math.floor(Math.random() * 3) - 1) * 3.1, g.userData.bad ? .6 : 1.1, z); g.visible = true; };
const hud = () => { $('#score').textContent = game.score; $('#time').textContent = Math.ceil(game.t); $('#scoreUnit').textContent = LANG.says.commits(game.score); $('#timeUnit').textContent = LANG.says.seconds(Math.ceil(game.t)); };
let back = 0;
function play() {
  if (!document.body.classList.contains('driving')) back = scrollY;
  document.body.classList.add('driving'); $('#hud').hidden = $('#how').hidden = false; $('#finish').hidden = true; tip.classList.remove('on');
  Object.assign(game, { on: true, t: TIME, score: 0, aim: 0, hit: 0 }); items.forEach((g, i) => respawn(g, -50 - i * 9)); hud(); sound('start'); $('#quit').focus({ preventScroll: true });
}
function stop(done) {
  game.on = false; game.aim = 0; items.forEach(g => g.visible = false); $('#hud').hidden = true;
  if (!done) return leave();
  let best = 0;
  try { best = +localStorage.getItem('city-best') || 0; localStorage.setItem('city-best', Math.max(best, game.score)); } catch { /* private mode */ }
  $('#result').textContent = `${game.score} ${LANG.says.commits(game.score)}`;
  $('#best').textContent = LANG.says.best(game.score, best);
  $('#finish').hidden = false; $('#again').focus();
}
function leave() { $('#finish').hidden = true; document.body.classList.remove('driving'); scrollTo({ top: back, behavior: 'instant' }); $('#drive').focus({ preventScroll: true }); }
$('#drive').onclick = $('#drive2').onclick = $('#again').onclick = play;
$('#quit').onclick = () => stop(false); $('#back').onclick = leave;
addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key === 'Escape') { if (game.on) stop(false); else if (!$('#finish').hidden) leave(); }
  if (game.on && e.key.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

// ----- sound: made on the fly, only after a click. Wave, from Hz, to Hz, seconds, volume
const NOISES = { roar: ['sawtooth', 190, 55, .75, .16], honk: ['square', 420, 400, .22, .05], tower: ['triangle', 320, 960, .28, .13], coin: ['sine', 900, 1500, .12, .1], crash: ['sawtooth', 140, 40, .3, .14], planet: ['sine', 1200, 200, 1.1, .09], start: ['sawtooth', 60, 260, .9, .09] };
let audio, loud = true;
$('#sound').onclick = e => { loud = !loud; e.currentTarget.textContent = LANG.says.sound(loud); e.currentTarget.setAttribute('aria-pressed', loud); };
window.SOUND = sound; // the arcade uses the same sounds and the same switch
function sound(what) {
  if (!loud) return;
  try { audio ??= new AudioContext(); audio.resume().catch(() => {}); } catch { return; }
  const [type, from, to, len, vol] = NOISES[what], t = audio.currentTime, o = audio.createOscillator(), f = audio.createBiquadFilter(), g = audio.createGain();
  o.type = type; f.type = 'lowpass'; f.frequency.value = what === 'roar' ? 620 : 2600;
  o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  if (what === 'roar') { const l = audio.createOscillator(), d = audio.createGain(); l.frequency.value = 27; d.gain.value = 45; l.connect(d).connect(o.frequency); l.start(t); l.stop(t + len); }
  o.connect(f).connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
}

// ----- pointing, tapping, dragging
const ray = new THREE.Raycaster(), at = new THREE.Vector2(), tip = $('#tip'), el = renderer.domElement, look = { x: 0, y: 0 }, eye = { x: 0, y: 0 };
let tipTimer, boost = 0, drag = null, turn = 0, turnVel = 0, here = 0, hover = null;
function say(text, x, y) {
  tip.textContent = text; tip.classList.add('on'); const r = tip.getBoundingClientRect();
  tip.style.transform = `translate(${clamp(x - r.width / 2, 10, innerWidth - r.width - 10)}px,${clamp(y - r.height - 18, 10, innerHeight - r.height - 10)}px)`;
  clearTimeout(tipTimer); tipTimer = setTimeout(() => tip.classList.remove('on'), 3200);
}
function pick(x, y) {
  at.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(at, camera);
  for (const hit of ray.intersectObjects([car, ...traffic, ...(holo.visible ? [holo] : []), ...planets, ...blocks.map(b => b.userData.towers)], true)) {
    if (hit.object.material === beamMat || hit.object.material === underMat || hit.object === cone) continue;
    for (let o = hit.object; o; o = o.parent) if (o.userData.tap) return { what: o === ride ? 'ride' : o.userData.tap, o, i: hit.instanceId };
  }
}
function tap(x, y) {
  const p = pick(x, y), u = p?.o.userData;
  if (!p) return;
  if (p.what === 'lion') { const { cries } = LANG.says; say(cries[Math.floor(Math.random() * cries.length)], x, y); sound('roar'); hopT = 0; twirl = Math.PI * 2; boost = 1; }
  if (p.what === 'ride') { sound('start'); hopT = 0; boost = 1; }
  if (p.what === 'car') { sound('honk'); u.spin = Math.PI * 2; u.hop = 0; }
  if (p.what === 'holo') { sound('tower'); holoVel = 14; }
  if (p.what === 'planet') { sound('planet'); u.kick = 1; meteors.forEach((m, i) => { m.userData.t = -i * .13; }); weather?.party(); say(LANG.says.wish, x, y); }
  if (p.what === 'tower') {
    const w = weeks[p.i], days = w.filter(v => v[1]).length;
    hop[p.i] = 0; paintTower(p.i, C.amber); sound('tower');
    say(LANG.says.week(w[0][0], totals[p.i], days), x, y);
  }
}
el.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, last: e.clientX, moved: 0 }; });
el.addEventListener('pointermove', e => {
  if (game.on) { if (drag || e.pointerType === 'mouse') game.aim = clamp((e.clientX / innerWidth - .5) * 10, -3.6, 3.6); return; }
  if (drag) {
    const dx = e.clientX - drag.last; drag.last = e.clientX; drag.moved += Math.abs(dx);
    if (Math.round(here) === 2) holoVel = clamp(holoVel + dx * .12, -16, 16); else turnVel = clamp(turnVel + dx * .12, -16, 16);
  } else if (e.pointerType === 'mouse') { look.x = e.clientX / innerWidth - .5; look.y = e.clientY / innerHeight - .5; hover = e; }
});
addEventListener('pointerup', e => { if (drag && !game.on && drag.moved < 8 && Math.abs(e.clientY - drag.y) < 8) tap(e.clientX, e.clientY); drag = null; });
addEventListener('pointercancel', () => { drag = null; });

// ----- controls on the page
function radios(host, name, list, html, on) {
  list.forEach((k, n) => {
    const l = document.createElement('label'); l.innerHTML = html(k); const i = l.querySelector('input');
    i.name = name; i.id = `${name}-${k.toLowerCase()}`; i.checked = !n; i.onchange = () => { on(k); fit(); hopT = 0; sound('start'); }; $(host).append(l);
  });
}
radios('#rides', 'ride', Object.keys(RIDES), k => `<input type="radio"><span data-name="${RIDES[k]}"></span>`, k => { kind = k; });
radios('#paints', 'paint', Object.keys(PAINTS), k => `<input type="radio" data-name="${k}"><span style="--c:${PAINTS[k]}"></span>`, k => { paint = k; });
const named = () => {
  const { names, sound: label } = LANG.says; $('#sound').textContent = label(loud); tip.classList.remove('on');
  $$('[data-name]').forEach(e => { const n = names[e.dataset.name] || e.dataset.name; if (e.tagName === 'INPUT') e.setAttribute('aria-label', n); else e.textContent = n; });
};
named(); addEventListener('langchange', named);
const cards = $$('#projectList article');
const choose = a => { shown = a.dataset.holo; holoVel = 9; cards.forEach(c => { c.classList.toggle('on', c === a); c.querySelector('button').setAttribute('aria-expanded', c === a); }); };
cards.forEach(a => { a.querySelector('button').onclick = () => { choose(a); sound('tower'); }; });
choose(cards[0]);

// ----- camera: one stop per section (position, then target); scrolling flies between them
const sections = $$('section'), STOPS = [[-5.6, 2.5, -8.6, 0, 1.5, 0], [15, 17, 22, 0, 3, -20], [6.4, 4.6, -12.4, 0, 3.3, 0], [-5.4, 2.2, -5.6, 0, 1.15, 0], [-6.6, 2.7, -6.4, 0, 1.5, 0], [-2.4, 3.1, 9.5, 0, 2.2, -10], [3.6, 1.5, -6.4, 0, 1.6, 0]];
const pos = new THREE.Vector3(), aim = new THREE.Vector3(), toPos = new THREE.Vector3(), toAim = new THREE.Vector3();
let shiftX = 0, shiftY = 0, zoom = 42, first = true, W = 0, H = 0, view = 0;
// On a phone the canvas also reaches under the browser's bars, which come and go while scrolling: that must not rebuild the picture.
// The view is composed for the part above the bars (tall by view), the rest is more road below it.
let sharp = Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 1.8), scrolled = -1e4, slow = 0, counted = 0;
addEventListener('scroll', () => { scrolled = performance.now(); }, { passive: true });
const touch = matchMedia('(pointer: coarse)').matches;
function size(force) {
  const w = innerWidth;
  if (force !== true) {
    if (touch && w === W && innerHeight <= H) return;
    el.style.height = ''; const h = touch ? Math.max(el.clientHeight, innerHeight) + 90 : el.clientHeight; if (w === W && h === H) return;
    if (touch) el.style.height = h + 'px'; H = h; view = touch ? innerHeight : h;
  }
  W = w; renderer.setPixelRatio(sharp); renderer.setSize(W, H, false); camera.aspect = W / view;
}
size(); addEventListener('resize', size);
// A device that cannot keep up gets a slightly softer picture, never in the middle of a scroll
function pace(ms) {
  if (ms > 200) return; slow += ms; counted++;
  if (counted < 45 || performance.now() - scrolled < 400) return;
  if (slow / counted > 21 && sharp > 1) { sharp = Math.max(1, sharp - .25); size(true); }
  slow = counted = 0;
}
function stage(dt) {
  const mid = scrollY + view / 2; let i = 0;
  while (i < sections.length - 1 && sections[i + 1].offsetTop <= mid) i++;
  const into = (mid - sections[i].offsetTop) / sections[i].offsetHeight; let a = i, b = i, t = 0;
  if (into > .75 && i < sections.length - 1) { b = i + 1; t = (into - .75) * 2; } else if (into < .25 && i > 0) { a = i - 1; t = .5 + into * 2; }
  t = smooth(clamp(t, 0, 1)); here = lerp(a, b, t);
  const narrow = W <= 860, side = k => ({ left: -1, right: 1 })[sections[k].dataset.side] || 0, low = k => side(k) ? 0 : .22, mix = n => lerp(STOPS[a][n], STOPS[b][n], t);
  let sx = narrow ? 0 : .21 * lerp(side(a), side(b), t), sy = narrow ? .23 : lerp(low(a), low(b), t), fov = narrow ? 54 : 42;
  if (document.body.classList.contains('driving')) { toPos.set(game.x * .55, 4.1, 9.4); toAim.set(game.x * .45, 1.2, -13); sx = sy = 0; fov = narrow ? 66 : 54; }
  else { toPos.set(mix(0) + eye.x * 1.6, Math.max(.8, mix(1) - eye.y), mix(2)); toAim.set(mix(3), mix(4), mix(5)); }
  const k = first ? 1 : 1 - Math.exp(-dt * 5); first = false;
  pos.lerp(toPos, k); aim.lerp(toAim, k); shiftX = lerp(shiftX, sx, k); shiftY = lerp(shiftY, sy, k); zoom = lerp(zoom, fov + (calm ? 0 : boost * 12), k);
  camera.position.copy(pos); if (!calm) camera.position.x += Math.sin(game.hit * 70) * game.hit * .5;
  camera.lookAt(aim); camera.fov = zoom; camera.setViewOffset(W, view, shiftX * W, shiftY * view, W, H);
}

const weather = window.SEASON?.start({ THREE, scene, camera, renderer, blocks, tall, spots, far, cub, road: roadMat, planets, calm, LEN, solid, basic });

// ----- every frame
let travel = 30, last = 0, clock = 0;
const ease = (dt, k) => 1 - Math.exp(-dt * k), alive = v => calm ? 0 : v;
function frame(now) {
  if (last) pace(now - last);
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; clock += dt;
  boost = Math.max(0, boost - dt * .55);
  const speed = game.on ? 34 + (TIME - game.t) * .55 : alive(13 + boost * 46), step = speed * dt;
  travel = (travel + step) % LEN; for (const b of blocks) b.position.z = travel + b.userData.k * LEN;
  dashes.position.z = (dashes.position.z + step) % 6;
  eye.x = lerp(eye.x, alive(look.x), .05); eye.y = lerp(eye.y, alive(look.y), .05);
  for (let i = 0; i < N; i++) if (hop[i] < 1.2) { hop[i] += dt; raise(i, alive(Math.sin(hop[i] * 16) * .28 * Math.max(0, 1 - hop[i] / 1.2))); if (hop[i] >= 1.2) { raise(i); paintTower(i, wall(i)); } }

  // the car and the cub
  if (game.on) game.aim = clamp(game.aim + ((keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0)) * dt * 11, -3.6, 3.6);
  const was = game.x; game.x = lerp(game.x, game.aim, ease(dt, 9)); const lean = (game.x - was) / dt;
  hopT += dt; twirl = Math.max(0, twirl - dt * 8.4); turn += turnVel * dt; turnVel *= Math.exp(-dt * (drag ? 14 : 2.2));
  if (!drag) { if (Math.abs(here - 3) > .5 || document.body.classList.contains('driving')) turn = lerp(turn, Math.round(turn / (Math.PI * 2)) * Math.PI * 2, ease(dt, Math.abs(turnVel) > .4 ? .3 : 3)); else turn += alive(dt * .35); }
  car.position.set(game.x, (hopT < .75 ? alive(Math.sin(hopT / .75 * Math.PI) * 1.5) : 0) + (kind === 'hover' ? .45 + alive(Math.sin(clock * 2.4) * .12) : 0), 0);
  car.rotation.set(0, turn + alive(twirl) - lean * .018, -lean * .012);
  ride.userData.body.position.y = alive(Math.sin(clock * 9) * .012); for (const w of ride.userData.wheels) w.rotation.x -= step / .42;
  cub.userData.head.rotation.set(alive(Math.sin(clock * 1.7) * .05), (game.on ? -lean * .03 : alive(Math.sin(clock * .8) * .22)) + eye.x * .6, alive(Math.sin(clock * 2.3) * .05));
  cub.userData.tail.rotation.z = alive(Math.sin(clock * 3.2) * .45);

  for (const t of traffic) {
    const u = t.userData; t.position.z += (speed - alive(u.v)) * dt; if (t.position.z > 95) t.position.z -= 260; if (t.position.z < -165) t.position.z += 260;
    const road = u.y === 0, away = t.position.distanceTo(camera.position); // cars on the road keep to the side away from the camera
    if (road && Math.abs(t.position.z) > 8) t.position.x = lerp(t.position.x, camera.position.x > 0 ? -u.lane : u.lane, ease(dt, 2.5));
    t.visible = !(road && (away < 4.5 || document.body.classList.contains('driving'))); u.hop += dt; u.spin = Math.max(0, u.spin - dt * 8);
    t.position.y = u.y + (u.hop < .8 ? alive(Math.sin(u.hop / .8 * Math.PI) * 2.4) : 0) + (u.kind === 'hover' ? alive(Math.sin(clock * 2 + u.phase) * .25) : 0);
    t.rotation.z = alive(u.spin); for (const w of u.wheels) w.rotation.x -= alive((u.v + 4) * dt / .42);
  }

  // hologram, planets, meteors
  const near = clamp(1 - Math.abs(here - 2) * 1.6, 0, 1); holo.visible = near > .02 && !document.body.classList.contains('driving');
  holoVel = lerp(holoVel, drag ? 0 : alive(.7), ease(dt, drag ? 14 : 1.6)); holoSpin += holoVel * dt; cone.material.opacity = .08 * near;
  for (const [k, s] of Object.entries(shapes)) {
    s.userData.size = lerp(s.userData.size, k === shown ? 1 : 0, ease(dt, 8)); s.visible = s.userData.size > .02; s.scale.setScalar(Math.max(.001, s.userData.size * near));
    s.rotation.y = holoSpin; s.position.y = alive(Math.sin(clock * 1.4) * .15);
  }
  for (const p of planets) { const u = p.userData; u.kick = Math.max(0, u.kick - dt * .4); u.globe.rotation.y += alive(dt * (.12 + u.kick * 5)); u.ring.rotation.z += alive(dt * .1); p.scale.setScalar(1 + Math.sin(u.kick * Math.PI) * .18); }
  meteors.forEach((m, i) => {
    const q = (m.userData.t += dt) / 1.3; m.visible = q > 0 && q < 1; if (!m.visible) return;
    m.position.set(-150 + i * 27 + q * 110, 150 - q * 90 + (i % 4) * 10, (camera.position.z < 0 ? 1 : -1) * 215); m.rotation.z = .88; m.material.opacity = Math.sin(q * Math.PI);
  });
  stars.rotation.y += alive(dt * .004);

  if (game.on) {
    game.t -= dt; if (game.t < TIME - 6) $('#how').hidden = true;
    for (const g of items) {
      g.position.z += step; g.rotation.y += dt * (g.userData.bad ? .8 : 3);
      if (g.visible && Math.abs(g.position.z) < 2.1 && Math.abs(g.position.x - game.x) < 1.6) {
        g.visible = false;
        if (g.userData.bad) { game.score = Math.max(0, game.score - 5); game.hit = .5; sound('crash'); } else { game.score++; sound('coin'); }
      }
      if (g.position.z > 14) respawn(g, g.position.z - 234);
    }
    hud(); if (game.t <= 0) stop(true);
  }
  game.hit = Math.max(0, game.hit - dt);
  stage(dt);
  if (hover && !drag && !game.on) { el.style.cursor = pick(hover.clientX, hover.clientY) ? 'pointer' : ''; hover = null; }
  if (weather) weather.frame(dt, step); else renderer.render(scene, camera);
}
let arcade = false; // the city stands still while a game is open
const run = () => renderer.setAnimationLoop(document.hidden || arcade ? null : frame);
await renderer.compileAsync(scene, camera).catch(() => {}); // everything is ready before the first scroll, also what is not in sight yet
run(); document.addEventListener('visibilitychange', run); addEventListener('arcade', e => { arcade = e.detail; run(); });
})();
