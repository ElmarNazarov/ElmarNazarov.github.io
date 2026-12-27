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

// ----- vehicles: side profiles extruded to 3D, driving towards -Z
function profile(d) {
  const s = new THREE.Shape(), u = v => v / 32; let y = 0;
  for (const [, c, a] of d.matchAll(/([MLQHZ])([^MLQHZ]*)/g)) {
    const p = a.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if (c === 'M') { y = p[1]; s.moveTo(u(p[0]), -u(y)); }
    if (c === 'L') { y = p[1]; s.lineTo(u(p[0]), -u(y)); }
    if (c === 'H') s.lineTo(u(p[0]), -u(y));
    if (c === 'Q') { y = p[3]; s.quadraticCurveTo(u(p[0]), -u(p[1]), u(p[2]), -u(y)); }
  }
  return s;
}
const extrude = (d, depth) => new THREE.ExtrudeGeometry(profile(d), { depth, bevelEnabled: true, bevelSize: .07, bevelThickness: .1, bevelSegments: 3, curveSegments: 10 })
  .translate(0, 0, -depth / 2).rotateY(Math.PI / 2);
const BODY = {
  cub: ['M-62,-11L-60,-30Q-40,-36 -26,-33L-16,-24H18L26,-31Q50,-29 64,-19L65,-11Z'],
  racer: ['M-62,-11L-62,-27Q-34,-31 -20,-31L34,-29Q58,-26 65,-15L64,-11Z', 'M-26,-30Q-4,-51 18,-45Q30,-41 41,-29Z'],
  truck: ['M-62,-13L-61,-36L-10,-38L44,-34L64,-27L65,-13Z', 'M-40,-36L-8,-58L46,-33Z'],
  hover: ['M-66,-26L-52,-34Q0,-39 66,-26Q50,-17 18,-15H-42Q-58,-17 -66,-26Z', 'M-18,-35Q4,-60 28,-50Q42,-42 50,-31Z'],
};
const shells = Object.fromEntries(Object.entries(BODY).map(([k, [body, cabin]]) => [k, [extrude(body, 1.75), cabin && extrude(cabin, 1.25)]]));
const wheelGeo = new THREE.CylinderGeometry(.42, .42, .34, 20).rotateZ(Math.PI / 2), rimGeo = new THREE.TorusGeometry(.27, .035, 6, 20).rotateY(Math.PI / 2);
const beamGeo = new THREE.ConeGeometry(1.1, 7, 20, 1, true).translate(0, -3.5, 0).rotateX(Math.PI / 2), beamMat = glow(C.amber, .1);
const underMat = new THREE.MeshBasicMaterial({
  map: paintTexture(128, 128, (x, y) => [255, 255, 255, Math.round(255 * Math.max(0, 1 - Math.hypot(x - 64, y - 64) / 64))]),
  color: C.mint, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false });
const padGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), thruster = new THREE.TorusGeometry(.4, .09, 8, 24).rotateX(Math.PI / 2);
function vehicle(kind, color) {
  const g = new THREE.Group(), body = new THREE.Group(), paint = solid(color, { roughness: .3, metalness: .3 }), wheels = [];
  g.add(body); body.add(new THREE.Mesh(shells[kind][0], paint));
  if (shells[kind][1]) body.add(new THREE.Mesh(shells[kind][1], glass));
  for (const s of [-1, 1]) {
    body.add(scaled(box, amber, s * .68, .62, -2.08, .34, .13, .1), scaled(box, red, s * .68, .74, 2.02, .42, .11, .1), scaled(box, neon, s * .99, .6, 0, .03, .05, 3.2), mesh(beamGeo, beamMat, s * .68, .6, -2.12));
    if (kind === 'racer' || kind === 'cub') body.add(scaled(box, paint, s * .7, 1.15, 1.85, .08, .5, .3));
    if (kind === 'hover') {
      const fin = scaled(box, paint, s * .75, 1.35, 1.75, .07, .8, .6); fin.rotation.x = -.5;
      body.add(fin, mesh(thruster, neon, s * .72, .34, -1.1), mesh(thruster, neon, s * .72, .34, 1.1));
    } else for (const z of [-1.28, 1.22]) {
      const w = new THREE.Group(); w.position.set(s * .98, .42, z); w.add(new THREE.Mesh(wheelGeo, tyre), mesh(rimGeo, neon, s * .18), scaled(box, neon, s * .18, 0, 0, .03, .5, .05), scaled(box, neon, s * .18, 0, 0, .03, .05, .5));
      wheels.push(w); g.add(w);
    }
  }
  if (kind === 'racer' || kind === 'cub') body.add(scaled(box, paint, 0, 1.42, 1.85, 2.1, .08, .5));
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
  const chin = scaled(ball, cream, 0, -.315, -.52, .115, .1, .105); // two cheeks and a round chin, as on the avatar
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
const SEAT = { cub: [.62, .12, 1], racer: [1.12, .05, .86], truck: [1.42, .12, .86], hover: [1.2, 0, .86] }; // height, place, size: the cub rides on top, through the roof
const car = new THREE.Group(), cub = lion();
let ride, kind = 'cub', paint = 'Mint', hopT = 9, twirl = 0;
function fit() {
  if (ride) car.remove(ride);
  ride = vehicle(kind, PAINTS[paint]);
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
