// The season of the city, by the date in Moscow: snow, blossom, heat, rain and leaves, and the New Year from 15 December to 14 January.
// The pointer is a light wind: it carries what falls, clears the snow from roofs and panels and shakes the trees.
// One season turns into the next over one to three weeks: every day a little more of the new one.
// ?season=winter, newyear, spring, summer or autumn shows any of them on any day, ?day=03-04 shows the city on that date.
(() => {
const NAMES = ['newyear', 'winter', 'spring', 'summer', 'autumn'];
const date = (month, day) => Math.round((Date.UTC(2001, month - 1, day) - Date.UTC(2001, 0, 1)) / 864e5);
// when the first turns into the second: the middle of the change and how many days it takes to each side
const TURNS = [['newyear', 'winter', date(1, 15), 4], ['winter', 'spring', date(3, 1), 10], ['spring', 'summer', date(6, 1), 10], ['summer', 'autumn', date(9, 1), 10], ['autumn', 'winter', date(12, 1), 8], ['winter', 'newyear', date(12, 15), 4]];
function today() { // how much of each season there is now, from 0 to 1
  const ask = new URLSearchParams(location.search), asked = ask.get('season'), on = ask.get('day')?.match(/^(\d\d?)-(\d\d?)$/);
  if (NAMES.includes(asked)) return { [asked]: 1 };
  const p = on ? { month: +on[1], day: +on[2], hour: 12 } : Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Moscow', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map(v => [v.type, +v.value]));
  const d = date(p.month, p.day) + p.hour / 24; let now = 'newyear';
  for (const [from, to, middle, side] of TURNS) {
    if (d >= middle + side) { now = to; continue; }
    if (d > middle - side) { const t = (d - middle + side) / (2 * side), k = t * t * (3 - 2 * t); return { [from]: 1 - k, [to]: k }; }
    break;
  }
  return { [now]: 1 };
}
const MIX = today(), part = n => MIX[n] || 0, SNOW = part('winter') + part('newyear'), PETAL = part('spring'), HEAT = part('summer'), LEAF = part('autumn'), FEAST = part('newyear');
const name = Object.keys(MIX).sort((a, b) => MIX[b] - MIX[a])[0], winter = name === 'winter' || name === 'newyear'; // the main one
// sky: from the top, place then red, green, blue; the light of the sky, of the ground and of the moon; the ground and the road
const LOOK = {
  winter: { sky: [[0, 3, 17, 28], [.4, 9, 50, 64], [.62, 58, 122, 128], [1, 30, 84, 88]], fog: 0x245a5e, light: [0xd8f4ff, 0x2b5a5c, 1.6], moon: [0xeaf8ff, 2.1], ground: 0x86b5b3, road: 0x15302f },
  spring: { sky: [[0, 6, 24, 30], [.4, 18, 66, 62], [.62, 126, 118, 118], [1, 60, 92, 78]], fog: 0x2f5c4e, light: [0xffeef4, 0x1a5a3c, 1.8], moon: [0xfff0e6, 2.4], ground: 0x1c5c36, road: 0x0a2620 },
  summer: { sky: [[0, 24, 66, 82], [.18, 78, 104, 96], [.36, 214, 128, 74], [.5, 255, 190, 98], [.62, 255, 206, 124], [1, 150, 112, 62]], fog: 0xb0824a, light: [0xffe9c0, 0x5a6a30, 2.1], moon: [0xffc070, 4], ground: 0x5c7a2c, road: 0x2a3228 },
  autumn: { sky: [[0, 9, 20, 24], [.4, 24, 48, 48], [.62, 96, 84, 62], [1, 54, 62, 48]], fog: 0x2f4640, light: [0xe6ecdc, 0x3a3a22, 1.5], moon: [0xffe2bc, 1.9], ground: 0x33401f, road: 0x0b1c1b },
};
document.documentElement.dataset.season = name;
// the look of the day: the looks of its seasons, mixed
const looks = Object.entries(MIX).map(([n, k]) => [LOOK[n === 'newyear' ? 'winter' : n], k]), sum = f => looks.reduce((s, [l, k]) => s + f(l) * k, 0);
const tone = f => [16, 8, 0].reduce((c, b) => c | Math.round(sum(l => f(l) >> b & 255)) << b, 0);
const skyAt = (l, t, c) => { const n = Math.max(1, l.sky.findIndex(s => s[0] >= t)), a = l.sky[n - 1], b = l.sky[n]; return a[c] + (b[c] - a[c]) * (t - a[0]) / (b[0] - a[0]); };
const look = {
  sky: Array.from({ length: 51 }, (_, i) => [i / 50, ...[1, 2, 3].map(c => sum(l => skyAt(l, i / 50, c)))]), fog: tone(l => l.fog), ground: tone(l => l.ground), road: tone(l => l.road),
  light: [tone(l => l.light[0]), tone(l => l.light[1]), sum(l => l.light[2])], moon: [tone(l => l.moon[0]), sum(l => l.moon[1])],
};
const SEASON = window.SEASON = { name, mix: MIX, look };
const LEAVES = ['#e8842c', '#d4502a', '#f0b53c', '#a8622a'], PETALS = ['#ffc4dc', '#ffe0ec', '#ff9fc4'], FESTIVE = [0xff4d4d, 0xffc247, 0x4dffb0, 0x59b8ff];

SEASON.start = ({ THREE, scene, camera, renderer, blocks, tall, spots, far, cub, road, planets, calm, LEN, solid, basic }) => {
  const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, R = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
  const small = innerWidth < 700, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), COL = new THREE.Color(), VP = new THREE.Matrix4(), UP = new THREE.Vector3(), RIGHT = new THREE.Vector3(), FWD = new THREE.Vector3();
  let clock = 0, tan = .4;

  // ----- the wind of the pointer, in screen units (-1 to 1) a second
  const wind = { x: 9, y: 9, vx: 0, vy: 0, dx: 0, dy: 0, on: 0 }, stirred = [];
  let lastX = null, lastY = null;
  addEventListener('pointermove', e => {
    if (lastX !== null) { wind.dx += (e.clientX - lastX) / innerWidth * 2; wind.dy -= (e.clientY - lastY) / innerHeight * 2; for (const f of stirred) f(e.clientX, e.clientY, e.clientX - lastX, e.clientY - lastY); }
    lastX = e.clientX; lastY = e.clientY; wind.x = lastX / innerWidth * 2 - 1; wind.y = 1 - lastY / innerHeight * 2;
  }, { passive: true });
  const gone = () => { lastX = lastY = null; }; addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') gone(); }); addEventListener('pointercancel', gone); document.documentElement.addEventListener('pointerleave', gone);
  const onScreen = (x, y, z) => { const e = VP.elements, w = e[3] * x + e[7] * y + e[11] * z + e[15]; return w < .3 ? null : [(e[0] * x + e[4] * y + e[8] * z + e[12]) / w, (e[1] * x + e[5] * y + e[9] * z + e[13]) / w, w]; };

  // ----- things in the air: a box of them travels with the camera
  const HALF = [24, 13, 24];
  function flock(n, { fall, sway, drift, reach = .34, brief = false }) { // brief: pieces that live a second or two after a push
    const p = new Float32Array(n * 3), v = new Float32Array(n * 3), own = new Float32Array(n), life = new Float32Array(n).fill(brief ? 0 : 1), mid = [0, 0, 0]; let next = 0;
    for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) p[i * 3 + a] = R(-HALF[a], HALF[a]); own[i] = Math.random(); if (brief) p[i * 3 + 1] = -99; }
    return {
      n, p, v, own, life,
      burst(x, y, z, count, size, push = 2) { for (let k = 0; k < count; k++) { const i = next = (next + 1) % n; p.set([x + R(-size, size), y + R(0, size * .5), z + R(-size, size)], i * 3); v.set([R(-push, push), R(.2, push), R(-push, push)], i * 3); life[i] = R(.8, 1.9); } },
      move(dt, step) {
        mid[0] = camera.position.x + FWD.x * 17; mid[1] = Math.max(HALF[1] - .2, camera.position.y + FWD.y * 10); mid[2] = camera.position.z + FWD.z * 17;
        const e = VP.elements, aspect = camera.aspect, blow = Math.hypot(wind.vx, wind.vy) > .02, back = Math.exp(-dt * 1.5), r2 = reach * reach;
        for (let i = 0; i < n; i++) {
          if (brief) { if (life[i] <= 0) continue; life[i] -= dt; if (life[i] <= 0) { p[i * 3 + 1] = -99; continue; } }
          const j = i * 3, o = own[i], x = p[j], y = p[j + 1], z = p[j + 2];
          if (blow) {
            const w = e[3] * x + e[7] * y + e[11] * z + e[15];
            if (w > .5) {
              const ax = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / w - wind.x) * aspect, ay = (e[1] * x + e[5] * y + e[9] * z + e[13]) / w - wind.y, d = ax * ax + ay * ay;
              if (d < r2) {
                const f = (1 - d / r2) ** 2, k = Math.min(1, dt * 9) * f, far = Math.min(w, 22) * tan * .62, gx = clamp(wind.vx * aspect * far, -15, 15), gy = clamp(wind.vy * far, -15, 15);
                const cx = gx + ax * 5, cy = gy + ay * 5; // carried along, and a little apart
                v[j] += (RIGHT.x * cx + UP.x * cy - v[j]) * k; v[j + 1] += (RIGHT.y * cx + UP.y * cy - v[j + 1]) * k; v[j + 2] += (RIGHT.z * cx + UP.z * cy - v[j + 2]) * k;
              }
            }
          }
          v[j] *= back; v[j + 1] *= back; v[j + 2] *= back;
          const s = clock * (.6 + o) + o * 40;
          p[j] += (v[j] + Math.sin(s) * sway) * dt; p[j + 1] += (v[j + 1] - fall * (.6 + o * .8)) * dt; p[j + 2] += (v[j + 2] + Math.cos(s * .8) * sway) * dt + step * drift;
          if (!brief) for (let a = 0; a < 3; a++) { const q = p[j + a] - mid[a], h = HALF[a]; if (q > h || q < -h) { p[j + a] = mid[a] + ((q + h) % (2 * h) + 2 * h) % (2 * h) - h; v[j + a] = 0; } }
        }
      },
    };
  }
  const soft = (f, { color, size, pulse = 0, add = false }) => { // round soft points: snow, fireflies
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(f.p, 3).setUsage(THREE.DynamicDrawUsage)).setAttribute('own', new THREE.BufferAttribute(f.own, 1)).setAttribute('life', new THREE.BufferAttribute(f.life, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { scale: { value: 1 }, time: { value: 0 }, color: { value: new THREE.Color(color) } },
      vertexShader: `attribute float own, life; uniform float scale, time; varying float a;
        void main() { vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; float s = ${size.toFixed(3)} * (.55 + own) * scale / -q.z; gl_PointSize = clamp(s, 1.5, 26.);
        a = min(1., life * 1.6) * min(1., s / 1.5) * smoothstep(1., 4., -q.z) * smoothstep(46., 26., -q.z) * (1. - ${pulse.toFixed(2)} * (.5 + .5 * sin(time * (1.4 + own * 2.) + own * 60.))); }`,
      fragmentShader: `uniform vec3 color; varying float a; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(color, a * smoothstep(1., .25, d)); 
        #include <colorspace_fragment>
        }` });
    const o = new THREE.Points(g, m); o.frustumCulled = false; scene.add(o);
    return (dt, step) => { f.move(dt, step); g.attributes.position.needsUpdate = g.attributes.life.needsUpdate = true; m.uniforms.time.value = clock; m.uniforms.scale.value = renderer.domElement.height / (2 * tan); };
  };
  const flutter = (f, geo, colors, size) => { // leaves and petals turn as they fall
    const o = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: .06 }), f.n); o.frustumCulled = false; scene.add(o);
    for (let i = 0; i < f.n; i++) o.setColorAt(i, COL.set(colors[i % colors.length]));
    return (dt, step) => {
      f.move(dt, step);
      for (let i = 0; i < f.n; i++) { const t = clock * (1 + f.own[i] * 2) + i, near = V.fromArray(f.p, i * 3).distanceTo(camera.position); o.setMatrixAt(i, M.compose(V, Q.setFromEuler(E.set(t, t * .7, Math.sin(t) * 1.2)), S.setScalar(size * (.7 + f.own[i] * .6) * clamp((near - 1.6) / 2.5, 0, 1) * clamp((42 - near) / 10, 0, 1) * Math.min(1, f.life[i] * 1.6)))); }
      o.instanceMatrix.needsUpdate = true;
    };
  };
  const streaks = f => { // rain
    const a = new Float32Array(f.n * 6), g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage));
    const o = new THREE.LineSegments(g, basic(0xbfe8e0, { transparent: true, opacity: .34, depthWrite: false })); o.frustumCulled = false; scene.add(o);
    return (dt, step) => { f.move(dt, step); for (let i = 0, j = 0, k = 0; i < f.n; i++, j += 3, k += 6) { a[k] = f.p[j]; a[k + 1] = f.p[j + 1]; a[k + 2] = f.p[j + 2]; a[k + 3] = f.p[j] - f.v[j] * .035; a[k + 4] = f.p[j + 1] + .75; a[k + 5] = f.p[j + 2] - f.v[j + 2] * .035 - .12; } g.attributes.position.needsUpdate = true; };
  };
  const leaf = new THREE.ShapeGeometry(new THREE.Shape().moveTo(0, -1).quadraticCurveTo(.85, -.1, 0, 1).quadraticCurveTo(-.85, -.1, 0, -1), 3);
  const air = [], dust = {}, some = (few, many, k) => Math.ceil((small ? few : many) * k); // dust: what flies up when something is touched
  if (!calm) {
    if (SNOW) { air.push(soft(flock(some(700, 1700, SNOW), { fall: 1.5, sway: .7, drift: .22 }), { color: 0xffffff, size: .105 })); dust.snow = flock(some(500, 1100, 1), { fall: 2.6, sway: .3, drift: 1, brief: true }); air.push(soft(dust.snow, { color: 0xf4fffd, size: .17 })); }
    if (PETAL) { air.push(flutter(flock(some(130, 300, PETAL), { fall: .75, sway: 1.1, drift: .2 }), leaf, PETALS, .11)); dust.spring = flock(some(80, 160, 1), { fall: .9, sway: 1, drift: 1, brief: true }); air.push(flutter(dust.spring, leaf, PETALS, .11)); }
    if (HEAT) { const f = flock(some(90, 220, HEAT), { fall: 0, sway: .8, drift: .1 }); air.push(soft(f, { color: 0xffe08a, size: .13, pulse: .9, add: true })); }
    if (LEAF) { dust.autumn = flock(some(80, 160, 1), { fall: 1.6, sway: 1.3, drift: 1, brief: true }); air.push(flutter(flock(some(100, 230, LEAF), { fall: 1.3, sway: 1.5, drift: .25 }), leaf, LEAVES, .19), flutter(dust.autumn, leaf, LEAVES, .17), streaks(flock(some(320, 800, LEAF), { fall: 24, sway: .1, drift: .3, reach: .26 }))); }
  }

  // ----- models out of simple parts, one mesh with its own colours
  function join(parts) {
    const pos = [], nor = [], col = [];
    for (const [geo, color] of parts) { const g = geo.index ? geo.toNonIndexed() : geo; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); COL.set(color); for (let i = 0; i < g.attributes.position.count; i++) col.push(COL.r, COL.g, COL.b); }
    const f = a => new THREE.Float32BufferAttribute(a, 3); return new THREE.BufferGeometry().setAttribute('position', f(pos)).setAttribute('normal', f(nor)).setAttribute('color', f(col));
  }
  const lump = (r, x, y, z) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z), trunk = (h, r = .11) => new THREE.CylinderGeometry(r * .7, r, h, 6).translate(0, h / 2, 0);
  const crown = c => join([[trunk(1.7), 0x4a3324], [lump(.78, 0, 2.3, 0), c[0]], [lump(.56, .5, 2, .2), c[1]], [lump(.55, -.48, 2.05, -.15), c[2]], [lump(.5, .05, 2.85, .1), c[1]], [lump(.44, -.1, 1.95, .52), c[0]]]);
  const tier = (r, h, y, c) => [new THREE.ConeGeometry(r, h, 9).translate(0, y, 0), c];
  const TREES = {
    snow: () => join([[trunk(.5), 0x3f2c20], tier(1, 1.25, 1.05, 0x14604a), tier(.8, 1.1, 1.75, 0x1a7257), tier(.56, .95, 2.4, 0x1f8263), tier(.6, .42, 1.5, 0xeafaf6), tier(.46, .38, 2.13, 0xeafaf6), tier(.3, .5, 2.68, 0xf6fffd)]),
    spring: () => crown([0xffb3d1, 0xffcfe2, 0xff96bf]), summer: () => crown([0x3f9a3a, 0x57b045, 0x2f8238]), autumn: () => crown([0xe07b28, 0xf0a83a, 0xc4472a]),
  };
  const kinds = [['snow', SNOW], ['spring', PETAL], ['summer', HEAT], ['autumn', LEAF]].filter(k => k[1]);
  const kindOf = q => { for (const [k, share] of kinds) if ((q -= share) < 0) return k; return kinds.at(-1)[0]; }; // q from 0 to 1

  // ----- trees by the road; they make room for the camera
  const T = 42, trees = [], treeMat = solid(0xffffff, { vertexColors: true, roughness: .9, metalness: 0, flatShading: true });
  const groves = kinds.map(([kind]) => { const m = new THREE.InstancedMesh(TREES[kind](), treeMat, T); m.frustumCulled = false; scene.add(m); return { kind, m }; });
  for (let i = 0; i < T; i++) trees.push({ x: (i % 2 ? 1 : -1) * (6.75 + (i * 7 % 5) * .1), z: (i >> 1) * LEN * 1.2 / (T / 2) + (i % 2) * 4 - LEN * .8, s: .95 + (i * 13 % 7) * .07, turn: i * 2.1, kick: 0, kind: kindOf((i * .618) % 1), lit: (i * .618 + .3) % 1 < FEAST });
  const SPAN = LEN * 1.2, lights = [];
  if (FEAST) {
    const bulb = (x, y, z, c, r = .06) => [new THREE.OctahedronGeometry(r).translate(x, y, z), c], sets = [[], []];
    for (let i = 0; i < 34; i++) { const q = i / 34, a = i * 1.15, r = lerp(.93, .12, q); sets[i % 2].push(bulb(Math.cos(a) * r, .62 + q * 2.1, Math.sin(a) * r, FESTIVE[i % 4])); }
    for (const s of sets) s.push(bulb(0, 3.02, 0, 0xffd75e, .2));
    for (const s of sets) { const m = new THREE.InstancedMesh(join(s), basic(0xffffff, { vertexColors: true }), T); m.frustumCulled = false; scene.add(m); lights.push(m); }
  }
  // lights along the rails for the New Year
  const rail = FEAST ? [0, 1].map(k => {
    const m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.12), basic(0xffffff), 200); m.frustumCulled = false;
    for (let i = 0; i < 200; i++) { const n = (i >> 1) * 2 + k; m.setMatrixAt(i, M.makeTranslation(i % 2 ? 5.5 : -5.5, .74 + (n % 4 === 2 ? -.02 : .04), n * 1.5 - 170)); m.setColorAt(i, COL.set(FESTIVE[n % 4])); } scene.add(m); return m;
  }) : [];

  // ----- flowers in the grass
  if (PETAL + HEAT) {
    const petals = Array.from({ length: 5 }, (_, i) => [new THREE.SphereGeometry(.1, 5, 4).scale(1, .5, 1).translate(Math.cos(i * 1.257) * .13, .42, Math.sin(i * 1.257) * .13), 0xffffff]);
    const geo = join([[new THREE.CylinderGeometry(.018, .018, .42, 4).translate(0, .21, 0), 0x3fae5a], ...petals, [new THREE.SphereGeometry(.08, 6, 4).translate(0, .45, 0), 0xffc247]]), tint = [['#ff9fc4', '#ffffff', '#c9a4ff', '#ffe27a'], ['#ffd23f', '#ff8a4d', '#ffffff']], F = Math.ceil(200 * (PETAL + HEAT)), bed = Array.from({ length: F }, (_, i) => [new THREE.Matrix4().compose(V.set((i % 2 ? 1 : -1) * R(5.95, 7.8), 0, -R(0, LEN)), Q.setFromEuler(E.set(R(-.2, .2), R(0, 6), R(-.2, .2))), S.setScalar(R(.7, 1.5))), any(tint[Math.random() * (PETAL + HEAT) < PETAL ? 0 : 1])]);
    for (const b of blocks) { const m = new THREE.InstancedMesh(geo, solid(0xffffff, { vertexColors: true, roughness: .9, metalness: 0 }), F); m.frustumCulled = false;
      bed.forEach(([at, c], i) => { m.setMatrixAt(i, at); m.setColorAt(i, COL.set(c)); }); b.add(m); }
  }

  // ----- what gathers: snow on the roofs and by the road, leaves and petals by the road
  const heap = new THREE.BoxGeometry(1, 1, 1, 6, 1, 6).translate(0, .5, 0), hp = heap.attributes.position;
  for (let i = 0; i < hp.count; i++) if (hp.getY(i) > .5) { const x = hp.getX(i) * 2, z = hp.getZ(i) * 2; hp.setY(i, .28 + .72 * (1 - x * x) ** .6 * (1 - z * z) ** .6 + .1 * Math.sin(x * 4 + z * 3)); }
  heap.computeVertexNormals();
  const mound = new THREE.SphereGeometry(.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 2, 1), mp = mound.attributes.position;
  for (let i = 0; i < mp.count; i++) { const k = 1 + .16 * Math.sin(Math.atan2(mp.getZ(i), mp.getX(i)) * 3 + 1); mp.setX(i, mp.getX(i) * k); mp.setZ(i, mp.getZ(i) * k); }
  mound.computeVertexNormals();
  const heaps = [], heapMat = solid(0xffffff, { roughness: 1, metalness: 0 }), HEAPS = { snow: ['#eefaf8'], spring: PETALS, autumn: LEAVES };
  const roofs = [], low = [];
  if (SNOW) { // in a thaw some roofs are already bare
    const lies = i => (i * .618 + .2) % 1 < SNOW * 1.15, deep = .4 + .6 * SNOW;
    spots.forEach((s, i) => lies(i) && roofs.push({ i, x: s[0], z: s[1], w: 3.4, d: 3.2, max: 1.35 * deep, kind: 'snow', roof: true, bare: i % 2 ? 0x1a7a61 : 0x14634f }));
    far.forEach((f, i) => lies(i) && roofs.push({ x: f[0], y: f[3], z: f[1], w: f[2], d: f[4], max: 1.8 * deep, kind: 'snow', roof: true, bare: 0x0e4d3f }));
  }
  for (let i = 0; i < 64; i++) { const kind = kindOf((i * .618 + .1) % 1), snow = kind === 'snow'; if (kind !== 'summer') low.push({ kind, x: (i % 2 ? 1 : -1) * R(6.1, 7.3), y: 0, z: -(i + Math.random()) / 64 * LEN, w: R(.9, snow ? 2.1 : 1.6), d: R(1.4, 3.4), max: snow ? R(.35, .8) * (.4 + .6 * SNOW) : R(.14, .34) }); }
  for (const [geo, list] of [[heap, roofs], [mound, low]]) if (list.length) {
    list.forEach(h => { h.start = calm ? .8 : R(.12, .6); h.speed = R(.7, 1.3); h.color = any(HEAPS[h.kind]); });
    heaps.push(blocks.map(b => {
      const m = new THREE.InstancedMesh(geo, heapMat, list.length); m.frustumCulled = false; b.add(m); list.forEach((h, i) => m.setColorAt(i, COL.set(h.color)));
      return { b, m, list, amount: Float32Array.from(list, h => h.start), blown: new Float32Array(list.length) };
    }));
  }
  // snow leaves a roof as one piece: it slides over the edge, tips, falls and breaks up
  const SLABS = 36, slabMesh = SNOW && !calm ? new THREE.InstancedMesh(heap, heapMat, SLABS) : null, slabs = [];
  if (slabMesh) { slabMesh.frustumCulled = false; for (let i = 0; i < SLABS; i++) { slabMesh.setColorAt(i, COL.set('#eefaf8')); slabMesh.setMatrixAt(i, M.makeScale(0, 0, 0)); slabs.push({ t: 9 }); } scene.add(slabMesh); }
  const white = new THREE.Color('#eefaf8'), thick = (h, a) => h.max * a, wide = (h, a) => h.roof ? .93 + .13 * Math.min(1, thick(h, a) * 1.6) : 1;
  function slide(h, a, y, z, vx, vz) {
    const s = slabs.find(q => q.t > 3); if (!s) return false; const long = Math.hypot(vx, vz) || 1, k = wide(h, a);
    Object.assign(s, { t: 0, x: h.x, y, z, w: h.w * k, d: h.d * k, h: thick(h, a), dx: vx / long, dz: vz / long, half: Math.abs(vx) > Math.abs(vz) ? h.w / 2 : h.d / 2, gone: 0, v: R(.4, 1), fall: 0, tip: 0, trail: 0 }); return true;
  }
  function slip(dt, step) {
    slabs.forEach((s, i) => {
      if (s.t > 3) return; s.t += dt; s.z += step; s.v += dt * 7; const go = s.v * dt; s.gone += go; s.x += s.dx * go; s.z += s.dz * go;
      const over = s.gone > s.half * .85; if (over) { s.fall += 15 * dt; s.y -= s.fall * dt; s.tip = Math.min(1.5, s.tip + dt * 1.9); s.v = Math.min(s.v, 5); }
      if ((s.trail += dt) > .05) { s.trail = 0; dust.snow.burst(s.x + s.dx * s.w * .4, s.y + .15, s.z + s.dz * s.d * .4, over ? 5 : 2, s.w * .4, .9); }
      if (s.y < .2) { dust.snow.burst(s.x, .3, s.z, 34, s.w * .6, 3); s.t = 9; }
      const crumble = over ? Math.max(.25, 1 - s.fall * .045) : 1;
      slabMesh.setMatrixAt(i, s.t > 3 ? NONE : M.compose(V.set(s.x, s.y, s.z), Q.setFromAxisAngle(S.set(s.dz, 0, -s.dx), s.tip), S.set(s.w * crumble, s.h * (.6 + .4 * crumble), s.d * crumble)));
    });
    slabMesh.instanceMatrix.needsUpdate = true;
  }
  let lastZ = blocks[1].position.z, ripe = 2;
  function gather(dt) {
    // the city has moved on by one stretch: what lies on the roofs moves with it
    if (blocks[1].position.z < lastZ - LEN / 2) for (const set of heaps) { const { amount, blown } = set[2]; for (const k of [2, 1]) { set[k].amount = set[k - 1].amount; set[k].blown = set[k - 1].blown; } amount.set(set[0].list.map(h => h.start)); blown.fill(0); set[0].amount = amount; set[0].blown = blown; }
    lastZ = blocks[1].position.z;
    const moving = Math.hypot(wind.vx, wind.vy) > .25; ripe -= dt;
    for (const set of heaps) for (const { b, m, list, amount, blown } of set) {
      list.forEach((h, i) => {
        const y = h.i === undefined ? h.y : tall[h.i], z = h.z + b.position.z, a = amount[i], near = Math.abs(z - camera.position.z) < 95;
        if (!calm && near && a > .1 && !blown[i]) {
          const q = moving && onScreen(h.x, y + .3, z);
          if (q && Math.hypot((q[0] - wind.x) * camera.aspect, q[1] - wind.y) < Math.max(.055, h.w * .62 / (q[2] * tan))) {
            if (h.roof && a > .3 && slide(h, a, y, z, RIGHT.x * wind.vx + UP.x * wind.vy, RIGHT.z * wind.vx + UP.z * wind.vy)) { amount[i] = 0; blown[i] = .9; } else blown[i] = .7;
          } else if (h.roof && a >= 1 && ripe < 0 && slide(h, a, y, z, -Math.sign(h.x), 0)) { amount[i] = 0; blown[i] = .9; ripe = R(2.5, 6); } // too much of it: it comes down by itself
        }
        if (blown[i]) {
          blown[i] = Math.max(0, blown[i] - dt); if (amount[i] > .04) { amount[i] *= Math.exp(-dt * 4); if (Math.random() < dt * 28) dust[h.kind]?.burst(h.x, y + .1, z, h.kind === 'snow' ? 4 : 2, h.w * .4, 1.8); }
        } else if (!calm) amount[i] = Math.min(1, amount[i] + dt / 55 * h.speed);
        const now = amount[i], k = wide(h, now);
        m.setMatrixAt(i, M.compose(V.set(h.x, y + .005, h.z), Q.identity(), h.roof ? S.set(h.w * k, Math.max(.0001, thick(h, now)), h.d * k) : S.set(h.w, h.max * now, h.d).multiplyScalar(Math.max(.001, Math.min(1, now * 3) ** .5))));
        if (h.roof) m.setColorAt(i, COL.set(h.bare).lerp(white, THREE.MathUtils.smoothstep(now, 0, .3))); // the first snow only dusts the roof
      });
      m.instanceMatrix.needsUpdate = true; if (list[0].roof) m.instanceColor.needsUpdate = true;
    }
  }
  const NONE = new THREE.Matrix4().makeScale(0, 0, 0);
  function grow(dt, step) {
    const moving = Math.hypot(wind.vx, wind.vy) > .3;
    trees.forEach((t, i) => {
      t.z += step; if (t.z > SPAN * .4) t.z -= SPAN;
      const away = Math.hypot(t.x - camera.position.x, (t.z - camera.position.z) * .8), s = t.s * THREE.MathUtils.smoothstep(away, 5, 13) * THREE.MathUtils.smoothstep(t.z, -SPAN * .6, -SPAN * .6 + 40);
      if (moving && t.kick < .4 && s > .3 && away < 60) { const q = onScreen(t.x, 2 * s, t.z); if (q && Math.hypot((q[0] - wind.x) * camera.aspect, (q[1] - wind.y) * .7) < 1.1 / (q[2] * tan)) { t.kick = 1; dust[t.kind]?.burst(t.x, 1.9 * s, t.z, 12, .9, 1.4); } }
      t.kick = Math.max(0, t.kick - dt * .8);
      M.compose(V.set(t.x, 0, t.z), Q.setFromEuler(E.set(0, t.turn, calm ? 0 : Math.sin(clock * 1.1 + i) * .025 + Math.sin(clock * 11) * .13 * t.kick * t.kick)), S.setScalar(Math.max(.001, s * 1.12)));
      for (const g of groves) g.m.setMatrixAt(i, g.kind === t.kind ? M : NONE); for (const l of lights) l.setMatrixAt(i, t.lit ? M : NONE);
    });
    for (const g of groves) g.m.instanceMatrix.needsUpdate = true;
    lights.forEach((l, k) => { l.instanceMatrix.needsUpdate = true; l.material.color.setScalar(calm ? 1 : .55 + .75 * (.5 + .5 * Math.sin(clock * 2.6 + k * Math.PI))); });
    rail.forEach((m, k) => { m.position.z = (m.position.z + step) % 12; m.material.color.setScalar((calm ? 1 : .4 + .9 * (.5 + .5 * Math.sin(clock * 2.6 + k * Math.PI))) * FEAST); });
  }

  // ----- the cub dresses for the weather
  const head = cub.userData.head, cloth = c => solid(c, { roughness: .95, metalness: 0 }), put = (host, geo, c, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, cloth(c)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); host.add(m); return m; };
  if (winter) {
    const red = name === 'newyear', c = red ? 0xe0342f : 0x2fae82;
    put(head, new THREE.TorusGeometry(.34, .1, 8, 22).rotateX(Math.PI / 2), 0xffffff, 0, .52, 0, -.12);
    if (red) { put(head, new THREE.ConeGeometry(.33, .62, 18), c, .04, .82, .03, .1, -.16); put(head, new THREE.ConeGeometry(.15, .42, 12), c, .22, 1.06, .1, .2, -1.25); put(head, new THREE.IcosahedronGeometry(.12, 1), 0xffffff, .43, 1.02, .13); }
    else { put(head, new THREE.SphereGeometry(.35, 18, 10, 0, 6.3, 0, 1.57), c, 0, .55, 0).scale.y = .9; put(head, new THREE.IcosahedronGeometry(.13, 1), 0xffffff, 0, .92, 0); }
  }
  if (winter || name === 'autumn') { const c = name === 'autumn' ? 0xe8842c : name === 'newyear' ? 0xffffff : 0xe0342f; put(cub, new THREE.TorusGeometry(.33, .1, 8, 20).rotateX(Math.PI / 2), c, 0, .73, -.02, .1); put(cub, new THREE.CapsuleGeometry(.08, .3, 4, 8), c, .3, .66, .34, 1.1); }
  if (name === 'spring') for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; put(head, new THREE.IcosahedronGeometry(.085, 0), [0xff9fc4, 0xffffff, 0xffe27a][i % 3], Math.cos(a) * .38, .5, Math.sin(a) * .34); }
  if (name === 'summer') { put(head, new THREE.CylinderGeometry(.62, .66, .05, 24), 0xf2d28a, 0, .52, .02, -.08); put(head, new THREE.CylinderGeometry(.27, .34, .3, 20), 0xf2d28a, 0, .68, .02, -.08); put(head, new THREE.CylinderGeometry(.345, .35, .08, 20), 0xe0532f, 0, .57, .02, -.08); }

  road.roughness = lerp(road.roughness, .22, LEAF); road.metalness = lerp(road.metalness, .55, LEAF); // wet
  if (HEAT) for (const p of planets) { const { globe, ring } = p.userData; globe.material.color.lerp(COL.set(0xffd27a), HEAT); globe.material.emissive.lerp(COL.set(0xff8a2a), HEAT); ring.material.color.lerp(COL.set(0xffc247), HEAT); }

  // ----- fireworks
  const shots = !FEAST || calm ? [] : Array.from({ length: 7 }, () => {
    const n = 110, dir = Array.from({ length: n }, () => new THREE.Vector3().randomDirection().multiplyScalar(R(.75, 1))), g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const o = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.6, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); o.frustumCulled = false; o.visible = false; scene.add(o); return { o, g, dir, t: 9, wait: 0 };
  });
  let nextShot = 2.5;
  const fire = wait => { const s = shots.find(q => q.t > 2.2); if (!s) return; s.t = -wait; s.o.material.color.set(any(FESTIVE)); s.size = R(20, 34); const to = V.copy(FWD).setY(0).normalize(); s.o.position.copy(camera.position).addScaledVector(to, 170).add(S.set(RIGHT.x * R(-85, 85), R(48, 88), RIGHT.z * R(-85, 85))); };
  function sparkle(dt) {
    if (shots.length && (nextShot -= dt) < 0) { nextShot = R(3.5, 8) / FEAST; fire(0); if (Math.random() < .4) fire(.35); }
    for (const s of shots) {
      s.t += dt; s.o.visible = s.t > 0 && s.t < 2.2; if (!s.o.visible) continue;
      const q = s.t / 2.2, r = s.size * (1 - (1 - q) ** 3), a = s.g.attributes.position; s.dir.forEach((d, i) => a.setXYZ(i, d.x * r, d.y * r - q * q * 13, d.z * r)); a.needsUpdate = true; s.o.material.opacity = (1 - q) ** 1.3;
    }
  }

  // ----- heat: the hot air above the road trembles, and more so around the pointer
  let render = () => renderer.render(scene, camera);
  if (HEAT && !calm) {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: small ? 0 : 4 }), size = new THREE.Vector2(), flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), page = new THREE.Scene();
    const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: rt.texture }, time: { value: 0 }, line: { value: .5 }, aspect: { value: 1 }, at: { value: new THREE.Vector3(9, 9, 0) }, hot: { value: 1 } },
      vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D map; uniform float time, line, aspect, hot; uniform vec3 at; varying vec2 u;
        void main() { float d = u.y - line, heat = exp(-d * d * 60.) * .0015 * hot, r = length((u - at.xy) * vec2(aspect, 1.)); heat += at.z * .006 * exp(-r * r * 40.);
        vec2 w = vec2(sin(u.y * 150. - time * 5.) + .6 * sin(u.y * 83. - time * 3.1 + u.x * 22.), .5 * sin(u.x * 60. + u.y * 90. - time * 4.));
        gl_FragColor = vec4(texture2D(map, u + w * heat).rgb, 1.);
        #include <colorspace_fragment>
        }` });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); sheet.frustumCulled = false; page.add(sheet);
    render = () => {
      renderer.getDrawingBufferSize(size); if (rt.width !== size.x || rt.height !== size.y) rt.setSize(size.x, size.y);
      const h = onScreen(camera.position.x + FWD.x * 80, 1, camera.position.z + FWD.z * 80), u = mat.uniforms; u.line.value = h ? h[1] / 2 + .5 : 2; u.time.value = clock; u.aspect.value = camera.aspect; u.at.value.set(wind.x / 2 + .5, wind.y / 2 + .5, Math.min(1, wind.on) * HEAT); u.hot.value = HEAT;
      renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(page, flatCam);
    };
  }

  const panels = calm && !SNOW ? null : gatherOnPage(stirred, calm);
  if (calm) VP.identity();
  return {
    party() { for (let i = 0; i < 5; i++) fire(i * .22); },
    frame(dt, step) {
      clock += dt; tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      camera.updateMatrixWorld(); camera.updateProjectionMatrix(); VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); camera.matrixWorld.extractBasis(RIGHT, UP, FWD); FWD.negate();
      const k = 1 - Math.exp(-dt * 12); wind.vx = lerp(wind.vx, clamp(wind.dx / dt, -5, 5), k); wind.vy = lerp(wind.vy, clamp(wind.dy / dt, -5, 5), k); wind.dx = wind.dy = 0; wind.on = Math.max(wind.on * Math.exp(-dt * 1.6), Math.hypot(wind.vx, wind.vy) * .7);
      for (const f of air) f(dt, step); gather(dt); if (slabMesh) slip(dt, step); grow(dt, step); sparkle(dt); panels?.(dt); render();
    },
  };
};

// ----- the same weather on the page itself: it gathers on the upper edge of the panels and of the first buttons
function gatherOnPage(stirred, calm) {
  // Two ways to sweep the panels: the first one clears the snow at a touch, the new one takes it off in layers, most of it under the pointer.
  // ?blocks=old shows the first one; to bring it back for everybody, set OLD to true.
  const OLD = new URLSearchParams(location.search).get('blocks') === 'old';
  const ROOM = 34, STEP = 5, R = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)], dpr = Math.min(2, devicePixelRatio), BITS = PETAL + LEAF;
  if (HEAT === 1) return null;
  const canvas = host => { const c = document.createElement('canvas'); c.className = 'weather'; c.setAttribute('aria-hidden', 'true'); host.append(c); return c; };
  const sky = canvas(document.body), sg = sky.getContext('2d'); sky.classList.add('loose'); // what the pointer has swept off
  const fit = () => { sky.width = innerWidth * dpr; sky.height = innerHeight * dpr; }; fit(); addEventListener('resize', fit);
  const loose = [], shape = (g, x, y, size, turn, color) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, size); g.fillStyle = color; g.beginPath(); g.moveTo(0, -1); g.quadraticCurveTo(.95, -.1, 0, 1); g.quadraticCurveTo(-.95, -.1, 0, -1); g.fill(); g.restore(); };
  const edges = [];
  function edge(el, host, round, max) {
    const c = canvas(host), e = { el, c, g: c.getContext('2d'), round, max, h: new Float32Array(1), bits: [], drops: [], w: 0, seen: false, dirty: true };
    const place = () => {
      const w = el.offsetWidth, own = el === host; if (!w) return; c.style.cssText = `left:${own ? 0 : el.offsetLeft}px;top:${(own ? 0 : el.offsetTop) - ROOM}px;width:${w}px;height:${ROOM + 26}px`;
      if (w !== e.w) { e.w = w; c.width = w * dpr; c.height = (ROOM + 26) * dpr; const n = Math.ceil(w / STEP) + 1, was = e.h; e.h = new Float32Array(n).map((_, i) => was.length > 1 ? was[Math.min(was.length - 1, i)] : calm ? 1 : R(.3, .45)); e.bits = e.bits.filter(b => b.x < w - round * .5); }
      e.dirty = true;
    };
    place(); const size = new ResizeObserver(place); size.observe(el); size.observe(host); new IntersectionObserver(v => { e.seen = v.at(-1).isIntersecting; e.dirty = true; }).observe(c);
    if (BITS && !calm) for (let i = 0; i < e.w / 34 * BITS; i++) e.bits.push(bit(e, R(0, 1)));
    edges.push(e);
  }
  const curve = (e, x) => { const d = Math.max(0, e.round - Math.min(x, e.w - x)); return e.round - Math.sqrt(Math.max(0, e.round * e.round - d * d)); }; // the rounded corner
  const bit = (e, down = 0) => { const fall = Math.random() * BITS < LEAF; return { x: R(e.round * .5, e.w - e.round * .5), y: down ? 0 : -ROOM, size: fall ? R(6, 9) : R(4, 6), turn: R(-1.9, -1.2), color: any(fall ? LEAVES : PETALS) }; };
  for (const el of document.querySelectorAll('section:not(#top) .copy')) edge(el, el, 20, 17 * SNOW);
  for (const el of document.querySelectorAll('#top .row > :not(canvas)')) edge(el, el.parentElement, 26, 10 * SNOW);

  if (!calm) stirred.push((x, y, dx, dy) => {
    if (Math.abs(dx) + Math.abs(dy) < 1) return;
    for (const e of edges) {
      if (!e.seen) continue; const b = e.c.getBoundingClientRect(), px = x - b.left, py = y - b.top - ROOM; if (px < -20 || px > e.w + 20 || py < -30 || py > 22) continue;
      e.dirty = true;
      if (SNOW) for (let i = Math.max(0, Math.floor((Math.min(px, px - dx) - 13) / STEP)); i < e.h.length && i * STEP < Math.max(px, px - dx) + 13; i++) {
        const gone = e.h[i] * (OLD ? .55 : .3 * (1 - .6 * Math.min(1, Math.abs(i * STEP - px) / (18 + Math.abs(dx))))); if (gone < .03) continue; e.h[i] -= gone;
        for (let k = 0; k < (1 + gone * 4) * SNOW && loose.length < 420; k++) loose.push({ x: b.left + i * STEP + R(-3, 3), y: b.top + ROOM + curve(e, i * STEP) - R(0, gone * e.max), vx: dx * R(6, 16) + R(-30, 30), vy: dy * R(3, 9) - R(30, 130), size: R(1, 2.7), life: R(.9, 2) });
      }
      e.bits = e.bits.filter(q => { if (Math.abs(q.x - px) > 24 || q.y < -4) return true; loose.push({ x: b.left + q.x, y: b.top + ROOM + curve(e, q.x) - 3, vx: dx * R(5, 13) + R(-40, 40), vy: dy * 4 - R(70, 190), size: q.size, life: R(1.6, 2.8), turn: q.turn, spin: R(-7, 7), color: q.color }); return false; });
    }
    for (const q of loose) { const d = Math.hypot(q.x - x, q.y - y); if (d < 90) { const f = (1 - d / 90) * 5; q.vx += dx * f; q.vy += dy * f; } }
  });

  let was = false;
  return dt => {
    for (const e of edges) {
      if (!e.seen || !e.w) continue; const { g, w, h } = e;
      if (SNOW) {
        if (!calm) { for (let i = 0; i < h.length; i++) h[i] = Math.min(1, h[i] + dt / 34 * (.7 + .6 * Math.sin(i * .37) ** 2)); for (let i = 1; i < h.length - 1; i++) h[i] += ((h[i - 1] + h[i + 1]) / 2 - h[i]) * Math.min(.5, dt * 1.2); e.slow = (e.slow || 0) + dt; if (!BITS && e.slow < .12 && !e.dirty) continue; e.slow = 0; }
        else if (!e.dirty) continue;
      }
      if (BITS && !calm) {
        if (e.bits.length < w / 24 * BITS && Math.random() < dt * .5) e.bits.push(bit(e));
        for (const q of e.bits) if (q.y < 0) q.y = Math.min(0, q.y + dt * 34);
        if (LEAF) for (let k = 0; k < 2; k++) if (Math.random() < dt * w / 45 * LEAF) { const x = R(8, w - 8); for (const s of [-1, 1]) e.drops.push({ x, y: curve(e, x), vx: s * R(14, 34), vy: -R(50, 95), t: 0 }); }
      }
      e.dirty = false; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, ROOM + 26); g.translate(0, ROOM);
      if (SNOW) {
        const top = x => { const i = x / STEP, a = Math.floor(i), v = (h[a] + ((h[a + 1] ?? h[a]) - h[a]) * (i - a)), end = Math.min(1, Math.min(x, w - x) / (e.round * .9)); return curve(e, x) - v * e.max * Math.sqrt(Math.max(0, end)) * (.82 + .18 * Math.sin(x * .045 + e.max)); }, from = e.round * .12;
        const fill = g.createLinearGradient(0, -e.max, 0, 8); fill.addColorStop(0, '#ffffff'); fill.addColorStop(1, '#bfe3df'); g.fillStyle = fill; g.beginPath(); g.moveTo(from, curve(e, from));
        for (let x = from; x <= w - from; x += STEP) g.lineTo(x, top(x)); g.lineTo(w - from, curve(e, w - from)); for (let x = w - from; x >= from; x -= STEP) g.lineTo(x, curve(e, x) + 1.5 * SNOW * Math.min(1, h[Math.min(h.length - 1, Math.round(x / STEP))] * 4)); g.fill();
      }
      if (BITS) {
        for (const q of e.bits) shape(g, q.x + Math.sin(q.y * .12) * 7, curve(e, q.x) + q.y - 2, q.size, q.turn + q.y * .05, q.color);
        g.fillStyle = 'rgba(200,240,232,.75)'; e.drops = e.drops.filter(q => (q.t += dt) < .4); for (const q of e.drops) { q.vy += 420 * dt; q.x += q.vx * dt; q.y += q.vy * dt; g.fillRect(q.x, q.y, 1.6, 1.6); }
      }
    }
    if (!loose.length && !was) return; was = loose.length > 0;
    sg.setTransform(dpr, 0, 0, dpr, 0, 0); sg.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = loose.length - 1; i >= 0; i--) {
      const q = loose[i]; q.life -= dt; if (q.life <= 0) { loose.splice(i, 1); continue; }
      const drag = Math.exp(-dt * 1.7); q.vx *= drag; q.vy = q.vy * drag + (q.color ? 130 : 190) * dt; q.x += q.vx * dt; q.y += q.vy * dt; sg.globalAlpha = Math.min(1, q.life * 1.8);
      if (q.color) { q.turn += q.spin * dt; shape(sg, q.x, q.y, q.size, q.turn, q.color); } else { sg.fillStyle = '#fff'; sg.beginPath(); sg.arc(q.x, q.y, q.size, 0, 7); sg.fill(); }
    }
    sg.globalAlpha = 1;
  };
}
})();
