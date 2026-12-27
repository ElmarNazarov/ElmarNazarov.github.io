// The season of the city, by the date in Moscow: snow, blossom, heat, rain and leaves, and the New Year from 15 December to 14 January.
// The pointer is a light wind: it carries what falls, clears the snow from roofs and panels and shakes the trees.
// ?season=winter, newyear, spring, summer or autumn shows any of them on any day.
(() => {
const NAMES = ['winter', 'spring', 'summer', 'autumn'];
function today() {
  const asked = new URLSearchParams(location.search).get('season');
  if (asked === 'newyear' || NAMES.includes(asked)) return asked;
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Moscow', month: 'numeric', day: 'numeric' }).formatToParts(new Date()).map(v => [v.type, +v.value]));
  if ((p.month === 12 && p.day >= 15) || (p.month === 1 && p.day <= 14)) return 'newyear';
  return NAMES[Math.floor(p.month % 12 / 3)];
}
const name = today(), winter = name === 'winter' || name === 'newyear';
// sky: from the top, place then red, green, blue; the light of the sky, of the ground and of the moon; the ground and the road
const LOOK = {
  winter: { sky: [[0, 3, 17, 28], [.4, 9, 50, 64], [.62, 58, 122, 128], [1, 30, 84, 88]], fog: 0x245a5e, light: [0xd8f4ff, 0x2b5a5c, 1.6], moon: [0xeaf8ff, 2.1], ground: 0x86b5b3, road: 0x15302f },
  spring: { sky: [[0, 6, 24, 30], [.4, 18, 66, 62], [.62, 126, 118, 118], [1, 60, 92, 78]], fog: 0x2f5c4e, light: [0xffeef4, 0x1a5a3c, 1.8], moon: [0xfff0e6, 2.4], ground: 0x1c5c36, road: 0x0a2620 },
  summer: { sky: [[0, 24, 66, 82], [.18, 78, 104, 96], [.36, 214, 128, 74], [.5, 255, 190, 98], [.62, 255, 206, 124], [1, 150, 112, 62]], fog: 0xb0824a, light: [0xffe9c0, 0x5a6a30, 2.1], moon: [0xffc070, 4], ground: 0x5c7a2c, road: 0x2a3228 },
  autumn: { sky: [[0, 9, 20, 24], [.4, 24, 48, 48], [.62, 96, 84, 62], [1, 54, 62, 48]], fog: 0x2f4640, light: [0xe6ecdc, 0x3a3a22, 1.5], moon: [0xffe2bc, 1.9], ground: 0x33401f, road: 0x0b1c1b },
};
document.documentElement.dataset.season = name;
const SEASON = window.SEASON = { name, look: LOOK[winter ? 'winter' : name] };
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
  function flock(n, { fall, sway, drift, reach = .34 }) {
    const p = new Float32Array(n * 3), v = new Float32Array(n * 3), own = new Float32Array(n), mid = [0, 0, 0]; let next = 0;
    for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) p[i * 3 + a] = R(-HALF[a], HALF[a]); own[i] = Math.random(); }
    return {
      n, p, v, own,
      burst(x, y, z, count, size, push = 2) { for (let k = 0; k < count; k++) { const i = next = (next + 1) % n; p.set([x + R(-size, size), y + R(0, size * .5), z + R(-size, size)], i * 3); v.set([wind.vx * R(.5, 1.5) + R(-push, push), R(.5, push * 1.4), R(-push, push)], i * 3); } },
      move(dt, step) {
        mid[0] = camera.position.x + FWD.x * 17; mid[1] = Math.max(HALF[1] - .2, camera.position.y + FWD.y * 10); mid[2] = camera.position.z + FWD.z * 17;
        const e = VP.elements, aspect = camera.aspect, blow = Math.hypot(wind.vx, wind.vy) > .02, back = Math.exp(-dt * 1.5), r2 = reach * reach;
        for (let i = 0; i < n; i++) {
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
          for (let a = 0; a < 3; a++) { const q = p[j + a] - mid[a], h = HALF[a]; if (q > h || q < -h) { p[j + a] = mid[a] + ((q + h) % (2 * h) + 2 * h) % (2 * h) - h; v[j + a] = 0; } }
        }
      },
    };
  }
  const soft = (f, { color, size, pulse = 0, add = false }) => { // round soft points: snow, fireflies
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(f.p, 3).setUsage(THREE.DynamicDrawUsage)).setAttribute('own', new THREE.BufferAttribute(f.own, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { scale: { value: 1 }, time: { value: 0 }, color: { value: new THREE.Color(color) } },
      vertexShader: `attribute float own; uniform float scale, time; varying float a;
        void main() { vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; float s = ${size.toFixed(3)} * (.55 + own) * scale / -q.z; gl_PointSize = clamp(s, 1.5, 26.);
        a = min(1., s / 1.5) * smoothstep(1., 4., -q.z) * smoothstep(46., 26., -q.z) * (1. - ${pulse.toFixed(2)} * (.5 + .5 * sin(time * (1.4 + own * 2.) + own * 60.))); }`,
      fragmentShader: `uniform vec3 color; varying float a; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(color, a * smoothstep(1., .25, d)); 
        #include <colorspace_fragment>
        }` });
    const o = new THREE.Points(g, m); o.frustumCulled = false; scene.add(o);
    return (dt, step) => { f.move(dt, step); g.attributes.position.needsUpdate = true; m.uniforms.time.value = clock; m.uniforms.scale.value = renderer.domElement.height / (2 * tan); };
  };
  const flutter = (f, geo, colors, size) => { // leaves and petals turn as they fall
    const o = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: .06 }), f.n); o.frustumCulled = false; scene.add(o);
    for (let i = 0; i < f.n; i++) o.setColorAt(i, COL.set(colors[i % colors.length]));
    return (dt, step) => {
      f.move(dt, step);
      for (let i = 0; i < f.n; i++) { const t = clock * (1 + f.own[i] * 2) + i, near = V.fromArray(f.p, i * 3).distanceTo(camera.position); o.setMatrixAt(i, M.compose(V, Q.setFromEuler(E.set(t, t * .7, Math.sin(t) * 1.2)), S.setScalar(size * (.7 + f.own[i] * .6) * clamp((near - 1.6) / 2.5, 0, 1)))); }
      o.instanceMatrix.needsUpdate = true;
    };
  };
  const streaks = f => { // rain
    const a = new Float32Array(f.n * 6), g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage));
    const o = new THREE.LineSegments(g, basic(0xbfe8e0, { transparent: true, opacity: .34, depthWrite: false })); o.frustumCulled = false; scene.add(o);
    return (dt, step) => { f.move(dt, step); for (let i = 0, j = 0, k = 0; i < f.n; i++, j += 3, k += 6) { a[k] = f.p[j]; a[k + 1] = f.p[j + 1]; a[k + 2] = f.p[j + 2]; a[k + 3] = f.p[j] - f.v[j] * .035; a[k + 4] = f.p[j + 1] + .75; a[k + 5] = f.p[j + 2] - f.v[j + 2] * .035 - .12; } g.attributes.position.needsUpdate = true; };
  };
  const leaf = new THREE.ShapeGeometry(new THREE.Shape().moveTo(0, -1).quadraticCurveTo(.85, -.1, 0, 1).quadraticCurveTo(-.85, -.1, 0, -1), 3);
  const air = []; let dust = null; // dust: what flies up when something is touched
  if (!calm) {
    if (winter) { dust = flock(small ? 700 : 1700, { fall: 1.5, sway: .7, drift: .22 }); air.push(soft(dust, { color: 0xffffff, size: .105 })); }
    if (name === 'spring') { dust = flock(small ? 130 : 300, { fall: .75, sway: 1.1, drift: .2 }); air.push(flutter(dust, leaf, PETALS, .11)); }
    if (name === 'summer') { dust = flock(small ? 90 : 220, { fall: 0, sway: .8, drift: .1 }); air.push(soft(dust, { color: 0xffe08a, size: .13, pulse: .9, add: true })); }
    if (name === 'autumn') { dust = flock(small ? 100 : 230, { fall: 1.3, sway: 1.5, drift: .25 }); air.push(flutter(dust, leaf, LEAVES, .19), streaks(flock(small ? 320 : 800, { fall: 24, sway: .1, drift: .3, reach: .26 }))); }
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
  const treeGeo = winter ? join([[trunk(.5), 0x3f2c20], tier(1, 1.25, 1.05, 0x14604a), tier(.8, 1.1, 1.75, 0x1a7257), tier(.56, .95, 2.4, 0x1f8263), tier(.6, .42, 1.5, 0xeafaf6), tier(.46, .38, 2.13, 0xeafaf6), tier(.3, .5, 2.68, 0xf6fffd)])
    : crown({ spring: [0xffb3d1, 0xffcfe2, 0xff96bf], summer: [0x3f9a3a, 0x57b045, 0x2f8238], autumn: [0xe07b28, 0xf0a83a, 0xc4472a] }[name]);

  // ----- trees by the road; they make room for the camera
  const T = 42, trees = [], treeMesh = new THREE.InstancedMesh(treeGeo, solid(0xffffff, { vertexColors: true, roughness: .9, metalness: 0, flatShading: true }), T); treeMesh.frustumCulled = false; scene.add(treeMesh);
  for (let i = 0; i < T; i++) trees.push({ x: (i % 2 ? 1 : -1) * (6.75 + (i * 7 % 5) * .1), z: (i >> 1) * LEN * 1.2 / (T / 2) + (i % 2) * 4 - LEN * .8, s: .95 + (i * 13 % 7) * .07, turn: i * 2.1, kick: 0 });
  const SPAN = LEN * 1.2, lights = [];
  if (name === 'newyear') {
    const bulb = (x, y, z, c, r = .06) => [new THREE.OctahedronGeometry(r).translate(x, y, z), c], sets = [[], []];
    for (let i = 0; i < 34; i++) { const q = i / 34, a = i * 1.15, r = lerp(.93, .12, q); sets[i % 2].push(bulb(Math.cos(a) * r, .62 + q * 2.1, Math.sin(a) * r, FESTIVE[i % 4])); }
    for (const s of sets) s.push(bulb(0, 3.02, 0, 0xffd75e, .2));
    for (const s of sets) { const m = new THREE.InstancedMesh(join(s), basic(0xffffff, { vertexColors: true }), T); m.frustumCulled = false; scene.add(m); lights.push(m); }
  }
  // lights along the rails for the New Year
  const rail = name === 'newyear' ? [0, 1].map(k => {
    const m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.12), basic(0xffffff), 200); m.frustumCulled = false;
    for (let i = 0; i < 200; i++) { const n = (i >> 1) * 2 + k; m.setMatrixAt(i, M.makeTranslation(i % 2 ? 5.5 : -5.5, .74 + (n % 4 === 2 ? -.02 : .04), n * 1.5 - 170)); m.setColorAt(i, COL.set(FESTIVE[n % 4])); } scene.add(m); return m;
  }) : [];

  // ----- flowers in the grass
  if (name === 'spring' || name === 'summer') {
    const petals = Array.from({ length: 5 }, (_, i) => [new THREE.SphereGeometry(.1, 5, 4).scale(1, .5, 1).translate(Math.cos(i * 1.257) * .13, .42, Math.sin(i * 1.257) * .13), 0xffffff]);
    const geo = join([[new THREE.CylinderGeometry(.018, .018, .42, 4).translate(0, .21, 0), 0x3fae5a], ...petals, [new THREE.SphereGeometry(.08, 6, 4).translate(0, .45, 0), 0xffc247]]), tint = name === 'spring' ? ['#ff9fc4', '#ffffff', '#c9a4ff', '#ffe27a'] : ['#ffd23f', '#ff8a4d', '#ffffff'];
    for (const b of blocks) { const m = new THREE.InstancedMesh(geo, solid(0xffffff, { vertexColors: true, roughness: .9, metalness: 0 }), 200); m.frustumCulled = false;
      for (let i = 0; i < 200; i++) { m.setMatrixAt(i, M.compose(V.set((i % 2 ? 1 : -1) * R(5.95, 7.8), 0, -R(0, LEN)), Q.setFromEuler(E.set(R(-.2, .2), R(0, 6), R(-.2, .2))), S.setScalar(R(.7, 1.5)))); m.setColorAt(i, COL.set(any(tint))); } b.add(m); }
  }

  // ----- what gathers: snow on the roofs and by the road, leaves and petals by the road
  const heap = new THREE.BoxGeometry(1, 1, 1, 6, 1, 6).translate(0, .5, 0), hp = heap.attributes.position;
  for (let i = 0; i < hp.count; i++) if (hp.getY(i) > .5) { const x = hp.getX(i) * 2, z = hp.getZ(i) * 2; hp.setY(i, .28 + .72 * (1 - x * x) ** .6 * (1 - z * z) ** .6 + .1 * Math.sin(x * 4 + z * 3)); }
  heap.computeVertexNormals();
  const mound = new THREE.SphereGeometry(.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 2, 1), mp = mound.attributes.position;
  for (let i = 0; i < mp.count; i++) { const k = 1 + .16 * Math.sin(Math.atan2(mp.getZ(i), mp.getX(i)) * 3 + 1); mp.setX(i, mp.getX(i) * k); mp.setZ(i, mp.getZ(i) * k); }
  mound.computeVertexNormals();
  const heaps = [], heapMat = solid(winter ? 0xeefaf8 : 0xffffff, { roughness: 1, metalness: 0 });
  if (name !== 'summer') blocks.forEach((b, k) => {
    const roofs = [], low = [];
    if (winter) { spots.forEach((s, i) => roofs.push({ i, x: s[0], z: s[1], w: 3.62, d: 3.42, max: 1.05 })); far.forEach(f => roofs.push({ x: f[0], y: f[3], z: f[1], w: f[2] * 1.05, d: f[4] * 1.05, max: 1.5 })); }
    for (let i = 0; i < 64; i++) low.push({ x: (i % 2 ? 1 : -1) * R(6.1, 7.3), y: 0, z: -(i + Math.random()) / 64 * LEN, w: R(.9, winter ? 2.1 : 1.6), d: R(1.4, 3.4), max: winter ? R(.35, .8) : R(.14, .34) });
    for (const [geo, list] of [[heap, roofs], [mound, low]]) if (list.length) { const m = new THREE.InstancedMesh(geo, heapMat, list.length); m.frustumCulled = false; b.add(m);
    list.forEach((h, i) => { h.amount = calm ? 1 : R(.35, .7); h.rest = 0; if (!winter) m.setColorAt(i, COL.set(any(name === 'spring' ? PETALS : LEAVES))); });
    heaps.push({ b, m, list }); }
  });
  function gather(dt) {
    const moving = Math.hypot(wind.vx, wind.vy) > .25;
    for (const { b, m, list } of heaps) {
      list.forEach((h, i) => {
        const y = h.i === undefined ? h.y : tall[h.i];
        if (moving && h.amount > .12) {
          const z = h.z + b.position.z, q = Math.abs(z - camera.position.z) < 95 && onScreen(h.x, y + .3, z);
          if (q && Math.hypot((q[0] - wind.x) * camera.aspect, q[1] - wind.y) < Math.max(.055, h.w * .62 / (q[2] * tan))) { dust?.burst(h.x, y + .2, z, Math.min(26, Math.ceil(26 * h.amount)), h.w * .5, 2.6); h.amount *= .25; h.rest = 3; }
        }
        h.rest = Math.max(0, h.rest - dt); if (!h.rest && !calm) h.amount = Math.min(1, h.amount + dt / 38);
        m.setMatrixAt(i, M.compose(V.set(h.x, y - .01, h.z), Q.identity(), S.set(h.w, Math.max(.001, h.max * h.amount), h.d)));
      });
      m.instanceMatrix.needsUpdate = true;
    }
  }
  function grow(dt, step) {
    const moving = Math.hypot(wind.vx, wind.vy) > .3;
    trees.forEach((t, i) => {
      t.z += step; if (t.z > SPAN * .4) t.z -= SPAN;
      const away = Math.hypot(t.x - camera.position.x, (t.z - camera.position.z) * .8), s = t.s * THREE.MathUtils.smoothstep(away, 5.5, 11);
      if (moving && t.kick < .4 && s > .3 && away < 60) { const q = onScreen(t.x, 2 * s, t.z); if (q && Math.hypot((q[0] - wind.x) * camera.aspect, (q[1] - wind.y) * .7) < 1.1 / (q[2] * tan)) { t.kick = 1; dust?.burst(t.x, 1.9 * s, t.z, 12, .9, 1.4); } }
      t.kick = Math.max(0, t.kick - dt * .8);
      M.compose(V.set(t.x, 0, t.z), Q.setFromEuler(E.set(0, t.turn, calm ? 0 : Math.sin(clock * 1.1 + i) * .025 + Math.sin(clock * 11) * .13 * t.kick * t.kick)), S.setScalar(Math.max(.001, s * 1.12)));
      treeMesh.setMatrixAt(i, M); for (const l of lights) l.setMatrixAt(i, M);
    });
    treeMesh.instanceMatrix.needsUpdate = true;
    lights.forEach((l, k) => { l.instanceMatrix.needsUpdate = true; l.material.color.setScalar(calm ? 1 : .55 + .75 * (.5 + .5 * Math.sin(clock * 2.6 + k * Math.PI))); });
    rail.forEach((m, k) => { m.position.z = (m.position.z + step) % 12; m.material.color.setScalar(calm ? 1 : .4 + .9 * (.5 + .5 * Math.sin(clock * 2.6 + k * Math.PI))); });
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

  if (name === 'autumn') { road.roughness = .22; road.metalness = .55; } // wet
  if (name === 'summer') for (const p of planets) { const { globe, ring } = p.userData; globe.material.color.set(0xffd27a); globe.material.emissive.set(0xff8a2a); globe.material.emissiveIntensity = .9; ring.material.color.set(0xffc247); }

  // ----- fireworks
  const shots = name !== 'newyear' || calm ? [] : Array.from({ length: 7 }, () => {
    const n = 110, dir = Array.from({ length: n }, () => new THREE.Vector3().randomDirection().multiplyScalar(R(.75, 1))), g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const o = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.6, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); o.frustumCulled = false; o.visible = false; scene.add(o); return { o, g, dir, t: 9, wait: 0 };
  });
  let nextShot = 2.5;
  const fire = wait => { const s = shots.find(q => q.t > 2.2); if (!s) return; s.t = -wait; s.o.material.color.set(any(FESTIVE)); s.size = R(20, 34); const to = V.copy(FWD).setY(0).normalize(); s.o.position.copy(camera.position).addScaledVector(to, 170).add(S.set(RIGHT.x * R(-85, 85), R(48, 88), RIGHT.z * R(-85, 85))); };
  function sparkle(dt) {
    if (shots.length && (nextShot -= dt) < 0) { nextShot = R(3.5, 8); fire(0); if (Math.random() < .4) fire(.35); }
    for (const s of shots) {
      s.t += dt; s.o.visible = s.t > 0 && s.t < 2.2; if (!s.o.visible) continue;
      const q = s.t / 2.2, r = s.size * (1 - (1 - q) ** 3), a = s.g.attributes.position; s.dir.forEach((d, i) => a.setXYZ(i, d.x * r, d.y * r - q * q * 13, d.z * r)); a.needsUpdate = true; s.o.material.opacity = (1 - q) ** 1.3;
    }
  }

  // ----- heat: the hot air above the road trembles, and more so around the pointer
  let render = () => renderer.render(scene, camera);
  if (name === 'summer' && !calm) {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: small ? 0 : 4 }), size = new THREE.Vector2(), flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), page = new THREE.Scene();
    const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: rt.texture }, time: { value: 0 }, line: { value: .5 }, aspect: { value: 1 }, at: { value: new THREE.Vector3(9, 9, 0) } },
      vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D map; uniform float time, line, aspect; uniform vec3 at; varying vec2 u;
        void main() { float d = u.y - line, heat = exp(-d * d * 60.) * .0015, r = length((u - at.xy) * vec2(aspect, 1.)); heat += at.z * .006 * exp(-r * r * 40.);
        vec2 w = vec2(sin(u.y * 150. - time * 5.) + .6 * sin(u.y * 83. - time * 3.1 + u.x * 22.), .5 * sin(u.x * 60. + u.y * 90. - time * 4.));
        gl_FragColor = vec4(texture2D(map, u + w * heat).rgb, 1.);
        #include <colorspace_fragment>
        }` });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); sheet.frustumCulled = false; page.add(sheet);
    render = () => {
      renderer.getDrawingBufferSize(size); if (rt.width !== size.x || rt.height !== size.y) rt.setSize(size.x, size.y);
      const h = onScreen(camera.position.x + FWD.x * 80, 1, camera.position.z + FWD.z * 80), u = mat.uniforms; u.line.value = h ? h[1] / 2 + .5 : 2; u.time.value = clock; u.aspect.value = camera.aspect; u.at.value.set(wind.x / 2 + .5, wind.y / 2 + .5, Math.min(1, wind.on));
      renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(page, flatCam);
    };
  }

  const panels = calm && !winter ? null : gatherOnPage(stirred, calm);
  if (calm) VP.identity();
  return {
    party() { for (let i = 0; i < 5; i++) fire(i * .22); },
    frame(dt, step) {
      clock += dt; tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      camera.updateMatrixWorld(); camera.updateProjectionMatrix(); VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); camera.matrixWorld.extractBasis(RIGHT, UP, FWD); FWD.negate();
      const k = 1 - Math.exp(-dt * 12); wind.vx = lerp(wind.vx, clamp(wind.dx / dt, -5, 5), k); wind.vy = lerp(wind.vy, clamp(wind.dy / dt, -5, 5), k); wind.dx = wind.dy = 0; wind.on = Math.max(wind.on * Math.exp(-dt * 1.6), Math.hypot(wind.vx, wind.vy) * .7);
      for (const f of air) f(dt, step); gather(dt); grow(dt, step); sparkle(dt); panels?.(dt); render();
    },
  };
};

// ----- the same weather on the page itself: it gathers on the upper edge of the panels and of the first buttons
function gatherOnPage(stirred, calm) {
  const ROOM = 34, STEP = 5, R = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)], dpr = Math.min(2, devicePixelRatio), kinds = name === 'autumn' ? LEAVES : PETALS;
  if (name === 'summer') return null;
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
    if (!winter) for (let i = 0; i < e.w / 34; i++) e.bits.push(bit(e, R(0, 1)));
    edges.push(e);
  }
  const curve = (e, x) => { const d = Math.max(0, e.round - Math.min(x, e.w - x)); return e.round - Math.sqrt(Math.max(0, e.round * e.round - d * d)); }; // the rounded corner
  const bit = (e, down = 0) => ({ x: R(e.round * .5, e.w - e.round * .5), y: down ? 0 : -ROOM, size: name === 'autumn' ? R(6, 9) : R(4, 6), turn: R(-1.9, -1.2), color: any(kinds) });
  for (const el of document.querySelectorAll('section:not(#top) .copy')) edge(el, el, 20, 17);
  for (const el of document.querySelectorAll('#top .row > :not(canvas)')) edge(el, el.parentElement, 26, 10);

  if (!calm) stirred.push((x, y, dx, dy) => {
    if (Math.abs(dx) + Math.abs(dy) < 1) return;
    for (const e of edges) {
      if (!e.seen) continue; const b = e.c.getBoundingClientRect(), px = x - b.left, py = y - b.top - ROOM; if (px < -20 || px > e.w + 20 || py < -30 || py > 22) continue;
      e.dirty = true;
      if (winter) for (let i = Math.max(0, Math.floor((Math.min(px, px - dx) - 13) / STEP)); i < e.h.length && i * STEP < Math.max(px, px - dx) + 13; i++) {
        const gone = e.h[i] * .55; if (gone < .03) continue; e.h[i] -= gone;
        for (let k = 0; k < 1 + gone * 4 && loose.length < 420; k++) loose.push({ x: b.left + i * STEP + R(-3, 3), y: b.top + ROOM + curve(e, i * STEP) - R(0, gone * e.max), vx: dx * R(6, 16) + R(-30, 30), vy: dy * R(3, 9) - R(30, 130), size: R(1, 2.7), life: R(.9, 2) });
      }
      e.bits = e.bits.filter(q => { if (Math.abs(q.x - px) > 24 || q.y < -4) return true; loose.push({ x: b.left + q.x, y: b.top + ROOM + curve(e, q.x) - 3, vx: dx * R(5, 13) + R(-40, 40), vy: dy * 4 - R(70, 190), size: q.size, life: R(1.6, 2.8), turn: q.turn, spin: R(-7, 7), color: q.color }); return false; });
    }
    for (const q of loose) { const d = Math.hypot(q.x - x, q.y - y); if (d < 90) { const f = (1 - d / 90) * 5; q.vx += dx * f; q.vy += dy * f; } }
  });

  let was = false;
  return dt => {
    for (const e of edges) {
      if (!e.seen || !e.w) continue; const { g, w, h } = e;
      if (winter) {
        if (!calm) { for (let i = 0; i < h.length; i++) h[i] = Math.min(1, h[i] + dt / 34 * (.7 + .6 * Math.sin(i * .37) ** 2)); for (let i = 1; i < h.length - 1; i++) h[i] += ((h[i - 1] + h[i + 1]) / 2 - h[i]) * Math.min(.5, dt * 1.2); e.slow = (e.slow || 0) + dt; if (e.slow < .12 && !e.dirty) continue; e.slow = 0; }
        else if (!e.dirty) continue;
      } else {
        if (e.bits.length < w / 24 && Math.random() < dt * .5) e.bits.push(bit(e));
        for (const q of e.bits) if (q.y < 0) q.y = Math.min(0, q.y + dt * 34);
        if (name === 'autumn') for (let k = 0; k < 2; k++) if (Math.random() < dt * w / 45) { const x = R(8, w - 8); for (const s of [-1, 1]) e.drops.push({ x, y: curve(e, x), vx: s * R(14, 34), vy: -R(50, 95), t: 0 }); }
      }
      e.dirty = false; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, ROOM + 26); g.translate(0, ROOM);
      if (winter) {
        const top = x => { const i = x / STEP, a = Math.floor(i), v = (h[a] + ((h[a + 1] ?? h[a]) - h[a]) * (i - a)), end = Math.min(1, Math.min(x, w - x) / (e.round * .9)); return curve(e, x) - v * e.max * Math.sqrt(Math.max(0, end)) * (.82 + .18 * Math.sin(x * .045 + e.max)); }, from = e.round * .12;
        const fill = g.createLinearGradient(0, -e.max, 0, 8); fill.addColorStop(0, '#ffffff'); fill.addColorStop(1, '#bfe3df'); g.fillStyle = fill; g.beginPath(); g.moveTo(from, curve(e, from));
        for (let x = from; x <= w - from; x += STEP) g.lineTo(x, top(x)); g.lineTo(w - from, curve(e, w - from)); for (let x = w - from; x >= from; x -= STEP) g.lineTo(x, curve(e, x) + 1.5 * Math.min(1, h[Math.min(h.length - 1, Math.round(x / STEP))] * 4)); g.fill();
      } else {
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
