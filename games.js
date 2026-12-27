// The arcade: six small games on one 2D canvas. Works without WebGL too.
(() => {
const $ = s => document.querySelector(s), dlg = $('#arcade'), view = $('#gameView'), panel = $('#gamePanel'), playBtn = $('#gamePlay');
const INK = '#eafff4', MINT = '#4dffb0', AMBER = '#ffb547', RED = '#ff5a4d', DEEP = '#04201b', TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hash = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); };
const play = what => window.SOUND?.(what);
let g, W = 0, H = 0, clock = 0, floats = [], sparks = [];

// ----- drawing shared by the games
const dot = (x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); };
const slab = (x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const poly = (pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
const within = (x, y, turn, k, draw) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(k, k); draw(); g.restore(); };
function backdrop(shift, ground, moon = true) {
  const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#021713'); l.addColorStop(.6, '#0d5442'); l.addColorStop(1, '#0b4537'); g.fillStyle = l; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) dot(hash(i) * W, hash(i + 50) * ground * .7, .6 + hash(i + 90), 'rgba(216,255,234,.7)');
  if (moon) dot(W * .8, H * .15, Math.min(W, H) * .07, '#a8efce');
  for (const [speed, size, tall, fill] of [[.25, .16, .5, '#0a4034'], [.5, .13, .32, '#0e5443']]) {
    const w = W * size, off = shift * speed;
    for (let i = Math.floor(off / w); i * w - off < W; i++) { const h = ground * tall * (.35 + .65 * hash(i + size * 999)); g.fillStyle = fill; g.fillRect(i * w - off, ground - h, w * .88, h); }
  }
}
function lion(x, y, r, turn = 0) {
  within(x, y, turn, r, () => {
    for (let i = 0; i < 12; i++) dot(Math.cos(i / 12 * TAU) * .92, Math.sin(i / 12 * TAU) * .92, .42, i % 2 ? '#cf7020' : '#b95f16');
    for (const s of [-1, 1]) { dot(s * .74, -.82, .34, '#f7c873'); dot(s * .74, -.82, .18, '#5a2c12'); }
    dot(0, 0, .95, '#f7c873'); for (const s of [-1, 1]) dot(s * .2, .42, .27, '#fff1d2');
    g.strokeStyle = '#5a2c12'; g.lineWidth = .07; g.beginPath(); g.arc(0, .5, .2, .3, Math.PI - .3); g.stroke();
    slab(-.8, -.42, 1.6, .5, .25, '#06231d'); slab(-.6, -.26, 1.1, .1, .05, MINT); dot(0, .24, .14, '#5a2c12');
  });
}
function beetle(x, y, r, color = RED, wiggle = 0) {
  within(x, y, 0, r, () => {
    g.strokeStyle = color; g.lineWidth = .13; g.lineCap = 'round'; g.beginPath();
    for (const s of [-1, 1]) for (let i = -1; i < 2; i++) { g.moveTo(s * .5, i * .35 + .1); g.lineTo(s * 1.05, i * .5 + .1 + Math.sin(wiggle + i * 2) * .12); }
    for (const s of [-1, 1]) { g.moveTo(s * .18, -.75); g.lineTo(s * .42, -1.12); }
    g.stroke(); dot(0, -.55, .42, color); g.fillStyle = color; g.beginPath(); g.ellipse(0, .15, .68, .8, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(4,32,27,.55)'; g.lineWidth = .08; g.beginPath(); g.moveTo(0, -.4); g.lineTo(0, .9); g.stroke();
    for (const s of [-1, 1]) { dot(s * .33, .1, .13, 'rgba(4,32,27,.5)'); dot(s * .18, -.62, .15, '#fff'); dot(s * .18, -.6, .07, DEEP); }
  });
}
const commit = (x, y, r) => { poly([[x, y - r], [x + r * .75, y], [x, y + r], [x - r * .75, y]], MINT); g.strokeStyle = MINT; g.lineWidth = r * .14; g.beginPath(); g.arc(x, y, r * 1.45, 0, TAU); g.stroke(); };
const float = (x, y, text, color = MINT) => floats.push({ x, y, text, color, t: 0 });
const burst = (x, y, color, n = 12) => { for (let i = 0; i < n; i++) sparks.push({ x, y, vx: rnd(-170, 170), vy: rnd(-230, 60), r: rnd(2, 5), color, t: 0 }); };
function effects(dt) {
  floats = floats.filter(f => (f.t += dt) < .9); sparks = sparks.filter(s => (s.t += dt) < .7);
  for (const s of sparks) { s.vy += 520 * dt; s.x += s.vx * dt; s.y += s.vy * dt; g.globalAlpha = 1 - s.t / .7; dot(s.x, s.y, s.r, s.color); }
  g.textAlign = 'center'; g.font = '700 24px ' + getComputedStyle(document.body).fontFamily;
  for (const f of floats) { g.globalAlpha = 1 - f.t / .9; g.fillStyle = f.color; g.fillText(f.text, clamp(f.x, 60, W - 60), f.y - f.t * 50); }
  g.globalAlpha = 1;
}

// ----- 1. Skyscraper: drop each floor on the one below, whatever hangs over is cut off
const FLOOR = .26;
const tower = {
  start() { this.floors = [{ x: 0, z: 0, w: 1, d: 1 }]; this.chips = []; this.top = 0; this.zoom = 1; this.streak = 0; this.next(); },
  next() { const p = this.floors.at(-1); this.axis = this.floors.length % 2 ? 'x' : 'z'; this.cur = { ...p }; this.t = -Math.PI / 2 / this.speed(); this.slide(); },
  speed() { return Math.min(3.1, 1.5 + this.floors.length * .035); },
  slide() { this.cur[this.axis] = this.floors.at(-1)[this.axis] + 1.25 * Math.sin(this.t * this.speed()); },
  press() {
    const p = this.floors.at(-1), c = this.cur, a = this.axis, side = a === 'x' ? 'w' : 'd', off = c[a] - p[a], n = this.floors.length, [x, y] = this.at(p.x, n * FLOOR, p.z);
    if (Math.abs(off) >= p[side]) { this.chips.push({ ...c, n, v: 0, y: n * FLOOR, front: off > 0 }); this.cur = null; play('crash'); return end(); }
    if (Math.abs(off) < .055) {
      c[a] = p[a]; this.streak++; float(x, y - 30, LANG.says.perfect + (this.streak > 1 ? ' ×' + this.streak : ''), AMBER); burst(x, y, AMBER, 8); play('coin');
      if (this.streak > 2) c[side] = Math.min(1, c[side] + .07); // three clean floors in a row win some width back
    } else {
      const cut = Math.abs(off), s = Math.sign(off); this.streak = 0; c[side] = p[side] - cut;
      c[a] = p[a] + off / 2; this.chips.push({ ...c, [side]: cut, [a]: p[a] + s * (p[side] + cut) / 2, n, v: 0, y: n * FLOOR, front: s > 0 }); play('tower');
    }
    this.floors.push(c); score(n); this.next();
  },
  at(x, y, z) { const A = Math.min(W / 4.7, H / 5) * this.zoom; return [W / 2 + (x - z) * A, H * .62 + (x + z) * A * .5 - (y - this.top) * A]; },
  floor({ x, z, w, d }, y, n, h = FLOOR) {
    const hue = 152 + 34 * Math.sin(n * .3), r = x + w / 2, l = x - w / 2, f = z + d / 2, b = z - d / 2, p = (...v) => this.at(...v), t = y + h;
    poly([p(l, y, f), p(r, y, f), p(r, t, f), p(l, t, f)], `hsl(${hue} 55% 24%)`); poly([p(r, y, f), p(r, y, b), p(r, t, b), p(r, t, f)], `hsl(${hue} 52% 34%)`);
    poly([p(l, t, f), p(r, t, f), p(r, t, b), p(l, t, b)], `hsl(${hue} 62% 60%)`);
    const lo = t - FLOOR * .72, hi = t - FLOOR * .3, a = Math.max(1, Math.round(w * 5)), c = Math.max(1, Math.round(d * 5));
    for (let i = 0; i < a; i++) { const u = l + w * (i + .22) / a, v = l + w * (i + .78) / a; poly([p(u, lo, f), p(v, lo, f), p(v, hi, f), p(u, hi, f)], hash(n * 9 + i) > .35 ? '#ffdf9a' : '#0b3a30'); }
    for (let i = 0; i < c; i++) { const u = b + d * (i + .22) / c, v = b + d * (i + .78) / c; poly([p(r, lo, u), p(r, lo, v), p(r, hi, v), p(r, hi, u)], hash(n * 7 + i + 40) > .35 ? '#c9ffe6' : '#0f4a3c'); }
  },
  tick(dt, over) {
    const high = this.floors.length * FLOOR, k = 1 - Math.exp(-dt * 5);
    if (!over) { this.t += dt; this.slide(); }
    this.top += ((over ? high * .5 : high) - this.top) * k; // at the end the camera steps back to show the whole tower
    this.zoom += ((over ? clamp(H * .6 / (high * Math.min(W / 4.7, H / 5)), .12, 1) : 1) - this.zoom) * k;
    for (const c of this.chips) { c.v += 9 * dt; c.y -= c.v * dt; } this.chips = this.chips.filter(c => c.y > this.top - 9);
  },
  draw() {
    backdrop(this.top * 14, H * .95);
    for (const c of this.chips) if (!c.front) this.floor(c, c.y, c.n);
    this.floors.forEach((f, n) => { if (!n) this.floor(f, FLOOR - 12, 0, 12); else if (this.zoom < .99 || n * FLOOR > this.top - 5) this.floor(f, n * FLOOR, n); });
    for (const c of this.chips) if (c.front) this.floor(c, c.y, c.n);
    if (this.cur) this.floor(this.cur, this.floors.length * FLOOR, this.floors.length);
  },
  demo() { this.start(); this.floors.push({ x: .04, z: 0, w: .92, d: 1 }, { x: .04, z: -.05, w: .92, d: .9 }, { x: 0, z: -.05, w: .84, d: .9 }); this.next(); this.cur.z = .55; this.cur.x = 0; this.top = .75; this.zoom = 1.15; },
};

// ----- 2. Bug hunt: bugs look out of the windows for half a minute
const bugs = {
  start() { this.cells = Array.from({ length: 12 }, () => ({ what: null, t: 0, life: 1, hit: 0 })); this.left = 30; this.wait = .5; this.cursor = -1; },
  box(i) { const c = Math.min(W / 3.5, H / 4.75), x = W / 2 + (i % 3 - 1) * c, y = H * .53 + (Math.floor(i / 3) - 1.5) * c; return [x, y, c]; },
  press(x, y) {
    let i = this.cursor;
    if (x !== undefined) { this.cursor = -1; i = this.cells.findIndex((_, n) => { const [a, b, c] = this.box(n); return Math.abs(x - a) < c / 2 && Math.abs(y - b) < c / 2; }); }
    const c = this.cells[i]; if (!c?.what || c.hit) return;
    const [a, b] = this.box(i), n = { bug: 1, gold: 3, lion: -3 }[c.what];
    c.hit = .001; score(Math.max(0, points + n)); float(a, b - 20, (n > 0 ? '+' : '−') + Math.abs(n), n > 0 ? c.what === 'gold' ? AMBER : MINT : RED);
    if (n > 0) burst(a, b, c.what === 'gold' ? AMBER : RED); play(n < 0 ? 'roar' : 'coin');
  },
  key(k) { const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k] || []; if (dx === undefined) return false; const i = this.cursor < 0 ? 4 : this.cursor; this.cursor = this.cursor < 0 ? 4 : (i % 3 + dx + 3) % 3 + (Math.floor(i / 3) + dy + 4) % 4 * 3; return true; },
  tick(dt, over) {
    if (over) return;
    const pace = 1 - this.left / 30; this.left -= dt; this.wait -= dt; $('#gameTime').textContent = '0:' + String(Math.max(0, Math.ceil(this.left))).padStart(2, '0');
    for (const c of this.cells) if (c.what) { c.t += dt; if (c.hit) c.hit += dt; if (c.t > c.life || c.hit > .22) { c.what = null; c.hit = 0; } }
    const free = this.cells.filter(c => !c.what);
    if (this.wait < 0 && free.length) { const c = free[Math.floor(rnd(0, free.length))], r = Math.random(); Object.assign(c, { what: r < .1 ? 'gold' : r < .3 ? 'lion' : 'bug', t: 0, hit: 0 }); c.life = (c.what === 'gold' ? .95 : 1.5) - pace * .5; this.wait = .62 - pace * .3; }
    if (this.left <= 0) { this.left = 0; play('planet'); end(); }
  },
  draw() {
    backdrop(0, H); const [x0, y0, c] = this.box(0);
    slab(x0 - c * .62, y0 - c * .68, c * 3.24, H, c * .16, '#14634f'); g.fillStyle = MINT; g.fillRect(x0 - c * .4, y0 - c * .68, c * 2.8, 3);
    this.cells.forEach((s, i) => {
      const [x, y] = this.box(i), w = c * .84, lit = s.what && !s.hit, up = s.what ? Math.sin(clamp(Math.min(s.t, s.life - s.t) / .16, 0, 1) * Math.PI / 2) : 0;
      slab(x - w / 2, y - w / 2, w, w, c * .1, s.what === 'lion' ? '#2f7f68' : lit ? '#1d6b52' : '#06302a');
      g.save(); g.beginPath(); g.roundRect(x - w / 2, y - w / 2, w, w, c * .1); g.clip();
      const yy = y + c * .06 + (1 - up) * c * .9, r = c * .27 * (s.hit ? Math.max(0, 1 - s.hit / .22) : 1);
      if (s.what === 'lion') lion(x, yy, c * .26, Math.sin(clock * 5) * .12); else if (s.what) beetle(x, yy, r * 1.05, s.what === 'gold' ? AMBER : RED, clock * 18);
      g.restore(); g.strokeStyle = this.cursor === i ? AMBER : 'rgba(125,255,196,.35)'; g.lineWidth = this.cursor === i ? 4 : 2; g.beginPath(); g.roundRect(x - w / 2, y - w / 2, w, w, c * .1); g.stroke();
    });
  },
  demo() { this.start(); [[0, 'bug'], [4, 'lion'], [2, 'gold'], [6, 'bug'], [8, 'bug']].forEach(([i, what]) => Object.assign(this.cells[i], { what, t: .5, life: 1 })); },
};

// ----- 3. Lion dash: jump over bugs and boxes, a second tap in the air jumps again
const KART = new Path2D('M-62,-11L-60,-30Q-40,-36 -26,-33L-16,-24H18L26,-31Q50,-29 64,-19L65,-11Z');
const dash = {
  start() { this.x = 0; this.y = 0; this.v = 0; this.jumps = 0; this.turn = 0; this.things = []; this.until = 7; this.bonus = 0; },
  speed() { return Math.min(9.6, 5.4 + this.x * .011); }, // in kart lengths per second; the view is nine wide on every screen
  press() { if (this.jumps > 1) return; this.v = this.jumps ? 8.2 : 9.6; this.jumps++; play('tower'); },
  key: k => k === 'ArrowUp' && (dash.press(), true),
  tick(dt, over) {
    if (over) { this.v -= 26 * dt; this.y = Math.max(0, this.y + this.v * dt); this.turn = Math.min(TAU, this.turn + dt * 11); return; } // one somersault, back on the wheels
    const step = this.speed() * dt; this.x += step; this.until -= step;
    this.v -= 26 * dt; this.y += this.v * dt; if (this.y <= 0) { this.y = 0; this.v = 0; this.jumps = 0; }
    if (this.until < 0) {
      const r = Math.random(), kind = r < .5 ? 'bug' : r < .8 ? 'box' : this.x > 90 ? 'boxes' : 'box';
      this.things.push({ kind, x: this.x + 9.5, h: { bug: .62, box: .8, boxes: 1.5 }[kind] });
      if (Math.random() < .55) this.things.push({ kind: 'commit', x: this.x + 9.5 + rnd(-.3, .3), h: rnd(2.1, 2.7) });
      this.until = this.speed() * rnd(1.05, 1.9);
    }
    for (const o of this.things) {
      const dx = Math.abs(o.x - this.x);
      if (o.kind === 'commit') { if (!o.got && dx < .95 && Math.abs(this.y + .7 - o.h) < 1) { o.got = true; this.bonus += 10; const [x, y] = this.spot(o); float(x, y, '+10'); burst(x, y, MINT, 8); play('coin'); } }
      else if (dx < .78 && this.y < o.h * .82) { const [x, y] = this.spot(o); burst(x, y, AMBER, 18); this.v = 7; this.y = Math.max(this.y, .01); play('crash'); return end(); }
    }
    this.things = this.things.filter(o => o.x > this.x - 4 && !o.got); score(Math.floor(this.x) + this.bonus);
  },
  spot(o) { const U = W / 9; return [W * .22 + (o.x - this.x) * U, this.ground() - o.h * U]; },
  ground: () => H - Math.max(H * .2, 40),
  draw() {
    const U = W / 9, y = this.ground(); backdrop(this.x * U, y);
    g.fillStyle = '#07211c'; g.fillRect(0, y, W, H - y); g.fillStyle = MINT; g.fillRect(0, y, W, 4);
    g.fillStyle = '#8fd8bd'; for (let i = -((this.x * U) % (U * 1.6)); i < W; i += U * 1.6) g.fillRect(i, y + (H - y) * .5, U * .8, 4);
    for (const o of this.things) {
      const [x, top] = this.spot(o);
      if (o.kind === 'commit') commit(x, top + Math.sin(clock * 4 + o.x) * 4, U * .2);
      else if (o.kind === 'bug') beetle(x, y - U * .36, U * .36, RED, clock * 16);
      else for (let k = 0; k < (o.kind === 'boxes' ? 2 : 1); k++) { const s = U * .74; slab(x - s / 2, y - s * (k + 1), s, s - 2, 5, k ? '#e79a2f' : AMBER); g.fillStyle = 'rgba(4,32,27,.35)'; g.fillRect(x - s * .1, y - s * (k + 1), s * .2, s - 2); }
    }
    const k = U / 74, tilt = this.turn || clamp(-this.v * .02, -.2, .2);
    within(W * .22, y - this.y * U, tilt, k, () => {
      lion(-4, -50, 22, Math.sin(clock * 7) * .05); g.fillStyle = '#2fe39a'; g.fill(KART); slab(-58, -46, 6, 18, 2, '#2fe39a'); slab(-68, -50, 26, 6, 3, '#2fe39a'); slab(52, -25, 11, 6, 2, AMBER); slab(-40, -19, 84, 3, 1, MINT);
      for (const w of [-38, 40]) { dot(w, -12, 13, '#03100d'); g.strokeStyle = MINT; g.lineWidth = 2.5; g.beginPath(); g.arc(w, -12, 8, 0, TAU); const a = this.x * 5; g.moveTo(w - Math.cos(a) * 8, -12 - Math.sin(a) * 8); g.lineTo(w + Math.cos(a) * 8, -12 + Math.sin(a) * 8); g.stroke(); }
    });
  },
  demo() { this.start(); this.x = 20; this.y = 1.05; this.v = 1; this.things = [{ kind: 'bug', x: 20.4, h: .6 }, { kind: 'commit', x: 22.9, h: 2 }, { kind: 'boxes', x: 25, h: 1.5 }]; },
};

// ----- 4. Lion crossing: hop over roads, rails and canals, the city is made up row by row
const tone = (() => { const seen = {}; return (hex, k) => seen[hex + k] ??= '#' + [1, 3, 5].map(i => Math.round(clamp(parseInt(hex.slice(i, i + 2), 16) * k, 0, 255)).toString(16).padStart(2, '0')).join(''); })();
const LOOP = 26, pickOf = list => list[Math.floor(Math.random() * list.length)];
const cross = {
  swipe: true,
  start() {
    this.rows = []; this.way = 0; this.kind = 'grass'; this.left = 11; this.dir = 1; this.cam = 0; this.side = 0; this.far = 0; this.bonus = 0; this.moved = false; this.fate = ''; this.gone = 0; this.close = false;
    this.p = { x: 0, z: 0, fx: 0, fz: 0, t: 1, look: [0, 1], next: null }; this.fill();
  },
  row(z) { return this.rows[z + 8]; },
  unit() { return this.close ? H / 5.4 : Math.min(W / 8.5, H / 9.5); },
  fill() { const to = this.cam + H * .7 / (this.unit() * .78) + 4; while (this.rows.length - 8 < to) this.make(this.rows.length - 8); },
  make(z) {
    const hard = Math.min(1, Math.max(0, z) / 130);
    if (!this.left--) {
      if (this.kind !== 'grass' && Math.random() < .8) { this.kind = 'grass'; this.left = Math.floor(rnd(0, 2 - hard)); }
      else { const r = Math.random(); this.kind = r < .52 ? 'road' : r < .82 ? 'river' : 'rail'; this.left = this.kind === 'rail' ? 0 : Math.floor(rnd(0, (this.kind === 'road' ? 2 : 1.4) + hard * 2)); }
    }
    const r = { z, kind: this.kind, things: [], still: {}, off: rnd(0, LOOP), v: 0 }, was = this.way;
    // one way through is always open: from the column we came in by to the column we leave by
    if (z > 1) this.way = clamp(this.way + Math.floor(rnd(-2, 3)), -3, 3);
    const open = x => x >= Math.min(was, this.way) && x <= Math.max(was, this.way);
    this.dir = -this.dir; const line = (len, gap) => { for (let at = 0; ;) { const l = len(), space = gap(); if (at + l + 1.2 > LOOP) break; r.things.push({ x: at + l / 2, len: l, color: pickOf(['#ff5a4d', '#ffb547', '#4dffb0', '#7ac7ff', '#eafff4', '#b48cff']) }); at += l + space; } };
    if (r.kind === 'grass') for (let x = -9; x < 10; x++) {
      const out = Math.abs(x) > 4;
      if (out || z < 0 ? Math.random() < (out ? .5 : .75) && (z < -1 || out) : z > 1 && !open(x) && Math.random() < .2 + hard * .14) r.still[x] = { what: pickOf(['tree', 'tree', 'pine', 'house']), h: rnd(.75, 1.25) };
    } else if (r.kind === 'road') { r.v = this.dir * rnd(1.7, 2.7 + hard * 1.9); line(() => Math.random() < .75 ? 1.5 : 2.6, () => rnd(2.7, 6 - hard * 2)); }
    else if (r.kind === 'rail') { r.wait = rnd(1.5, 5); r.train = null; }
    else if (Math.random() < .25) { r.pads = true; for (let x = -4; x < 5; x++) if (open(x) || Math.random() < .3) r.still[x] = { what: 'pad' }; }
    else { r.v = this.dir * rnd(.9, 1.5 + hard * .8); line(() => Math.floor(rnd(2, 4.6 - hard)), () => rnd(1.1, 2 + hard * .7)); }
    if (z > 2 && r.kind !== 'river' && Math.random() < .3) { const x = Math.floor(rnd(-3, 4)); if (!r.still[x]) r.coin = x; }
    this.rows.push(r);
  },
  where: (r, o) => (((o.x + r.off) % LOOP) + LOOP) % LOOP - LOOP / 2,
  press() { this.go(0, 1); },
  key(k) { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[k]; if (d) this.go(...d); return !!d; },
  go(dx, dz) {
    const p = this.p; if (state === 'over') return; if (p.t < 1) { p.next = [dx, dz]; return; }
    p.look = [dx, dz]; this.moved = true; const to = this.row(p.z + dz); if (!to) return;
    const x = to.kind === 'river' && !to.pads ? p.x + dx : Math.round(p.x) + dx;
    if (Math.abs(x) > 4.4 || (to.still[Math.round(x)] && !to.pads)) return;
    Object.assign(p, { fx: p.x, fz: p.z, x, z: p.z + dz, t: 0 }); play('tower');
  },
  lose(fate) { const [x, y] = this.at(this.p.x, .3, this.p.z); this.fate = fate; burst(x, y, fate === 'sunk' ? '#9fe3ff' : AMBER, 18); play('crash'); end(); },
  tick(dt, over) {
    const p = this.p, hard = Math.min(1, this.far / 130);
    for (const r of this.rows) {
      if (r.z < this.cam - 9) continue; r.off += r.v * dt;
      if (r.kind === 'rail') { if (r.train === null) { if ((r.wait -= dt) < 0) { r.way = pickOf([-1, 1]); r.train = -26 * r.way; } } else if (Math.abs(r.train += r.way * 34 * dt) > 27) { r.train = null; r.wait = rnd(2.4, 6); } }
    }
    if (over) { this.gone += dt; return; }
    if (p.t < 1 && (p.t += dt / .13) >= 1) {
      p.t = 1; const r = this.row(p.z);
      if (p.z > this.far) this.far = p.z;
      if (r.coin === Math.round(p.x)) { const [x, y] = this.at(p.x, .8, p.z); r.coin = null; this.bonus += 5; float(x, y, '+5'); burst(x, y, MINT, 8); play('coin'); }
      score(this.far + this.bonus);
      if (r.kind === 'river' && !(r.pads ? r.still[Math.round(p.x)] : r.things.some(o => Math.abs(this.where(r, o) - p.x) < o.len / 2 + .18))) return this.lose('sunk');
      if (p.next) { const n = p.next; p.next = null; this.go(...n); }
    }
    const zz = p.fz + (p.z - p.fz) * p.t, xx = p.fx + (p.x - p.fx) * p.t, r = this.row(Math.round(zz));
    if (p.t >= 1 && r.kind === 'river' && !r.pads) { p.x += r.v * dt; if (Math.abs(p.x) > 5) return this.lose('sunk'); }
    if (r.kind === 'road' && r.things.some(o => Math.abs(this.where(r, o) - xx) < o.len / 2 + .22)) return this.lose('flat');
    if (r.kind === 'rail' && r.train !== null && Math.abs(r.train - xx) < 7.2) return this.lose('flat');
    // the view moves on by itself, whoever stays behind is carried off by a bug
    this.cam += Math.max((zz - this.cam) * (1 - Math.exp(-dt * 5)), this.moved ? dt * (.35 + hard * .4) : 0); this.side += (clamp(xx, -3, 3) * .45 - this.side) * (1 - Math.exp(-dt * 5)); this.fill();
    if (zz < this.cam - 3.4) this.lose('taken');
  },
  at(x, y, z) { const U = this.unit(), a = x - this.side, b = z - this.cam; return [W / 2 + (a + (b - 3) * .2) * U, H * .7 + (a * .16 - b * .78 - y * .8) * U]; },
  box(x, y, z, w, h, d, color) {
    const l = x - w / 2, r = x + w / 2, n = z - d / 2, f = z + d / 2, t = y + h, p = (...v) => this.at(...v);
    poly([p(l, y, n), p(r, y, n), p(r, t, n), p(l, t, n)], tone(color, .72)); poly([p(r, y, n), p(r, y, f), p(r, t, f), p(r, t, n)], tone(color, .52)); poly([p(l, t, n), p(r, t, n), p(r, t, f), p(l, t, f)], color);
  },
  strip(z, color, a = -15, b = 15, n = -.5, f = .5) { poly([this.at(a, 0, z + n), this.at(b, 0, z + n), this.at(b, 0, z + f), this.at(a, 0, z + f)], color); },
  thing(x, z, s) {
    if (s.what === 'pad') { this.box(x, 0, z, .8, .06, .7, '#4fd08c'); return; }
    if (s.what === 'house') { this.box(x, 0, z, .8, s.h + .25, .7, '#2f9f7c'); for (let i = 0; i < 2; i++) for (const k of [-.2, .2]) { const y = .25 + i * .45, p = (a, b) => this.at(x + k + a, y + b, z - .35); poly([p(-.12, 0), p(.12, 0), p(.12, .25), p(-.12, .25)], hash(x * 3 + z * 7 + i + k) > .4 ? '#ffdf9a' : '#125341'); } return; }
    this.box(x, 0, z, .2, .3, .2, '#7a4a26');
    if (s.what === 'pine') { this.box(x, .25, z, .78, .4, .7, '#1fa06f'); this.box(x, .65, z, .54, .35, .5, '#27b27c'); this.box(x, 1, z, .28, .3, .28, '#35c98e'); } else this.box(x, .28, z, .74, s.h * .8, .66, '#38b86c');
  },
  car(x, z, o, way) {
    this.box(x, .08, z, o.len, .16, .62, '#0a1613');
    if (o.len > 2) { this.box(x - way * .4, .2, z, o.len - .8, .85, .7, '#dff5ea'); this.box(x + way * (o.len / 2 - .35), .2, z, .68, .6, .68, o.color); }
    else { this.box(x, .2, z, o.len, .28, .68, o.color); this.box(x - way * .12, .48, z, o.len * .5, .26, .56, '#173a33'); }
    this.box(x + way * (o.len / 2 - .02), .24, z - .18, .06, .12, .16, '#fff3b8');
  },
  cub() {
    const p = this.p, x = p.fx + (p.x - p.fx) * p.t, z = p.fz + (p.z - p.fz) * p.t; let y = Math.sin(p.t * Math.PI) * .5 + (this.row(p.z).kind === 'river' && p.t >= 1 ? .16 : 0), k = 1; const [a, b] = p.look;
    if (this.fate === 'sunk') { if (this.gone > .25) return; y -= this.gone * 2; } else if (this.fate === 'flat') k = .16; else if (this.fate === 'taken') y += this.gone * this.gone * 14;
    const parts = [[0, 0, 0, .5, .3, .5, '#f7c873'], [0, .26, 0, .7, .56, .62, '#e0812a'], [a * .14, .34, b * .14, .52, .54, .52, '#f7c873'], [-a * .06, .5, -b * .06, b ? .73 : .5, .12, a ? .73 : .5, '#06231d'], [-a * .07, .54, -b * .07, b ? .75 : .5, .045, a ? .75 : .5, MINT], [-a * .38, .1, -b * .38, .1, .1, .1, '#f7c873'], [-a * .46, .16, -b * .46, .15, .16, .15, '#8a4312'], [a * .3, .5, b * .3, b ? .5 : .16, .14, a ? .5 : .16, '#06231d'], [a * .37, .55, b * .37, b ? .38 : .08, .05, a ? .38 : .08, MINT], [b * .24 - a * .05, .8, -a * .24 - b * .05, .17, .15, .17, '#e0812a'], [-b * .24 - a * .05, .8, a * .24 - b * .05, .17, .15, .17, '#e0812a']];
    parts.sort((m, n) => (m[0] * .25 + m[1] - m[2]) - (n[0] * .25 + n[1] - n[2])).forEach(([dx, dy, dz, w, h, d, c]) => this.box(x + dx, y + dy * k, z + dz, w, h * k, d, c));
    if (this.fate === 'taken') { const [sx, sy] = this.at(x, y + 1.3, z); beetle(sx, sy, this.unit() * .55, RED, clock * 60); }
  },
  draw() {
    const U = this.unit(), near = Math.max(-8, Math.floor(this.cam - H * .3 / (U * .78) - 3)), end = Math.min(this.rows.length - 9, Math.ceil(this.cam + H * .7 / (U * .78) + 3)), p = this.p, mine = Math.round(p.fz + (p.z - p.fz) * p.t);
    g.fillStyle = '#0d4536'; g.fillRect(0, 0, W, H);
    for (let z = end; z >= near; z--) {
      const r = this.row(z), items = [];
      if (r.kind === 'grass') { this.strip(z, '#0f5140'); this.strip(z, z % 2 ? '#1b7558' : '#1f7f60', -4.5, 4.5); }
      else if (r.kind === 'road') { this.strip(z, '#13231f'); if (this.row(z + 1)?.kind === 'road') for (let x = -13; x < 14; x += 2) this.strip(z, '#5d8a7a', x, x + .9, .46, .54); }
      else if (r.kind === 'river') { this.strip(z, '#17688a'); for (let i = 0; i < 6; i++) { const x = ((hash(z * 9 + i) * LOOP + clock * (r.v || .3)) % LOOP + LOOP) % LOOP - 13; this.strip(z, '#2b86aa', x, x + .8, hash(i + z) * .6 - .35, hash(i + z) * .6 - .3); } }
      else { this.strip(z, '#22322d'); for (let x = -14; x < 15; x++) this.strip(z, '#6a4a30', x, x + .35, -.34, .34); this.strip(z, '#a9c4ba', -15, 15, -.24, -.17); this.strip(z, '#a9c4ba', -15, 15, .17, .24); }
      for (const x in r.still) items.push([+x, () => this.thing(+x, z, r.still[x])]);
      for (const o of r.things) { const x = this.where(r, o); items.push([x, r.kind === 'road' ? () => this.car(x, z, o, Math.sign(r.v)) : () => { this.box(x, -.02, z, o.len, .18, .7, '#a8703c'); this.box(x, .16, z, o.len - .3, .01, .12, '#8a5a2e'); }]); }
      if (r.kind === 'rail') {
        const hot = r.train !== null || r.wait < 1.1;
        if (r.train !== null) items.push([r.train, () => { for (let i = -3; i < 4; i++) { this.box(r.train + i * 2, .12, z, 1.9, .95, .74, i === 3 * r.way ? AMBER : '#dff5ea'); this.box(r.train + i * 2, .55, z - .38, 1.5, .26, .02, '#134b3d'); } }]);
        items.push([4.6, () => { this.box(4.6, 0, z - .42, .1, .9, .1, '#eafff4'); const [x, y] = this.at(4.6, 1, z - .42); dot(x, y, U * .13, hot && clock * 6 % 2 < 1 ? RED : '#4a1f1c'); if (hot) dot(x, y, U * .3, 'rgba(255,90,77,.25)'); }]);
      }
      if (r.coin !== null && r.coin !== undefined) items.push([r.coin, () => { const [x, y] = this.at(r.coin, .42 + Math.sin(clock * 4 + z) * .06, z); commit(x, y, U * .17); }]);
      if (z === mine) items.push([p.fx + (p.x - p.fx) * p.t + (r.kind === 'river' ? 9 : 0), () => this.cub()]);
      items.sort((m, n) => m[0] - n[0]).forEach(i => i[1]());
    }
  },
  demo() {
    this.start(); this.close = true; this.rows = []; const lane = (z, kind, more) => this.rows.push({ z, kind, things: [], still: {}, off: 13, v: 0, wait: 9, train: null, ...more }), car = (x, len, color) => ({ x, len, color });
    for (let z = -8; z < 10; z++) z === 1 || z === 2 ? lane(z, 'road', { v: z === 1 ? 1 : -1, things: z === 1 ? [car(-2.3, 1.5, '#ff5a4d'), car(2.6, 2.6, '#ffb547')] : [car(1, 1.5, '#7ac7ff'), car(-3.6, 1.5, '#b48cff')] }) : z === 3 || z === 4 ? lane(z, 'river', { v: 1, things: [car(z - 4, 3, ''), car(z + 1.6, 2, ''), car(z - 9, 3, '')] }) : lane(z, 'grass', { still: z ? { [-3]: { what: 'pine', h: 1 }, 2: { what: 'tree', h: 1 }, 4: { what: 'house', h: 1 }, [-6]: { what: 'house', h: 1 } } : { [-2]: { what: 'tree', h: 1 }, 3: { what: 'pine', h: 1 } }, coin: z ? null : 1 });
    this.p.x = this.p.fx = -.4; this.cam = 1;
  },
};

// ----- shared by the two puzzles: levels without end, each one new and each one checked to be solvable
const best = (() => { try { return JSON.parse(localStorage.getItem('arcade-best')) || {}; } catch { return {}; } })();
const keep = () => { try { localStorage.setItem('arcade-best', JSON.stringify(best)); } catch { /* private mode */ } };
const face = (size, weight = 700) => { g.font = weight + ' ' + size + 'px ' + getComputedStyle(document.body).fontFamily; g.textAlign = 'center'; g.textBaseline = 'middle'; };
const puzzle = {
  level: 1, note: null, won: 0,
  start() { this.level = best[this.id] || 1; this.enter(); },
  enter() { this.won = 0; this.note = null; $('#gameTime').textContent = LANG.says.level; score(this.level); this.build(this.level); },
  pass() { this.won = .001; this.say(LANG.says.passed); this.level++; best[this.id] = this.level; keep(); play('planet'); for (let i = 0; i < 5; i++) burst(rnd(W * .2, W * .8), rnd(H * .2, H * .5), pickOf([MINT, AMBER, RED, '#7ac7ff']), 12); },
  say(text) { this.note = { text, t: 0 }; },
  pace(dt) { if (this.note && (this.note.t += dt) > 2.6) this.note = null; if (this.won && (this.won += dt) > 1.7) this.enter(); },
  buttons() { const all = this.tools(), h = 42, w = Math.min(150, (W - 24 - (all.length - 1) * 8) / all.length); return all.map(([text, act], i) => ({ text, act, x: W / 2 + (i - (all.length - 1) / 2) * (w + 8) - w / 2, y: H - h - 12, w, h })); },
  tool(x, y) { const b = this.buttons().find(b => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h); if (b) b.act(); return !!b; },
  drawTools() {
    for (const b of this.buttons()) { slab(b.x, b.y, b.w, b.h, 21, 'rgba(4,32,27,.85)'); g.strokeStyle = 'rgba(125,255,196,.5)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 21); g.stroke(); face(15); g.fillStyle = INK; g.fillText(b.text, b.x + b.w / 2, b.y + b.h / 2 + 1, b.w - 16); }
    if (this.note) { face(18); const w = Math.min(W - 24, g.measureText(this.note.text).width + 36), a = clamp(Math.min(this.note.t, 2.6 - this.note.t) * 6, 0, 1); g.globalAlpha = a; slab(W / 2 - w / 2, 14, w, 40, 20, 'rgba(3,26,22,.94)'); g.fillStyle = this.won ? MINT : AMBER; g.fillText(this.note.text, W / 2, 35, w - 24); g.globalAlpha = 1; }
    g.textBaseline = 'alphabetic';
  },
};

// ----- 5. Bottles: pour the colours until every bottle holds a single one
const PAINT = ['#ff4d4d', '#3f8cff', '#ffd23f', '#2fbf5f', '#b05cff', '#ff8a1f', '#ff8fc7', '#35e0e0', '#a0622d', '#f2f7f4', '#b6ea3c', '#6d7f8c'], FULL = 4;
const pure = b => b.every(c => c === b[0]), run = b => { let n = 0; while (n < b.length && b[b.length - 1 - n] === b.at(-1)) n++; return n; };
const sorted = all => all.every(b => !b.length || (b.length === FULL && pure(b)));
const room = (a, b) => a !== b && a.length && b.length < FULL && (!b.length || a.at(-1) === b.at(-1)) ? Math.min(run(a), FULL - b.length) : 0;
function solve(start, limit) { // depth first, bottles in another order are the same position
  const seen = new Set(), path = []; let steps = 0;
  const go = all => {
    if (sorted(all)) return true;
    const key = all.map(b => b.map(c => String.fromCharCode(97 + c)).join('')).sort().join(); if (seen.has(key) || ++steps > limit) return false; seen.add(key);
    const moves = []; let empty = false;
    all.forEach((b, j) => { if (!b.length) { if (empty) return; empty = true; } all.forEach((a, i) => { const n = room(a, b); if (!n || (pure(a) && (a.length === FULL || !b.length))) return; moves.push([(b.length ? 0 : 4) + (n < run(a) ? 6 : 0) - (n === a.length ? 2 : 0), i, j, n]); }); });
    moves.sort((a, b) => a[0] - b[0]);
    for (const [, i, j, n] of moves) { const next = all.slice(); next[i] = all[i].slice(0, -n); next[j] = all[j].concat(all[i].slice(-n)); path.push([i, j]); if (go(next)) return true; path.pop(); if (steps > limit) return false; }
    return false;
  };
  return go(start) ? path : null;
}
const pour = {
  ...puzzle, id: 'pour',
  tools() { const s = LANG.says; return [[s.undo, () => this.undo()], [s.restart, () => this.reset()], [s.hint, () => this.hint()]]; },
  build(level) {
    const n = Math.min(PAINT.length, 4 + Math.floor((level - 1) / 2)), colors = PAINT.map((_, i) => i).sort(() => Math.random() - .5).slice(0, n); let pick = null, low = 1e9;
    for (let tries = 0, found = 0; found < 4 && (tries < 40 || !pick); tries++) {
      const bag = colors.flatMap(c => Array(FULL).fill(c)); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rnd(0, i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
      const deal = [...colors.map((_, i) => bag.slice(i * FULL, i * FULL + FULL)), [], []], easy = deal.reduce((s, b) => s + b.filter((c, i) => i && c === b[i - 1]).length, 0);
      if (easy >= low || !solve(deal, 4000)) continue; found++; pick = deal; low = easy; // of several solvable deals the most mixed one stays
    }
    this.first = pick; this.dark = level > 5 && level % 3 === 0; this.reset();
  },
  reset() { if (this.won) return; this.all = this.first.map(b => b.slice()); this.known = this.all.map(b => b.map((_, i) => !this.dark || i === b.length - 1)); this.past = []; this.hand = -1; this.move = null; this.tip = null; this.cursor = -1; },
  undo() { if (this.won || !this.past.length) return; this.move = null; this.tip = null; this.hand = -1; this.all = this.past.pop(); this.reveal(); play('tower'); },
  // what has been seen once stays known
  reveal() { this.all.forEach((b, i) => { const k = this.known[i]; k.length = b.length; for (let n = 0; n < b.length; n++) k[n] ??= true; if (b.length) for (let n = b.length - run(b); n < b.length; n++) if (n === b.length - 1 || k[n + 1]) k[n] = k[n] || n === b.length - 1; }); },
  hint() { if (this.won) return; const way = solve(this.all, 15000); this.hand = -1; if (way?.length) this.tip = { a: way[0][0], b: way[0][1], t: 0 }; else this.say(LANG.says.deadEnd); },
  spot(i) {
    const n = this.all.length, lines = n > 6 ? 2 : 1, top = Math.ceil(n / lines), line = i < top ? 0 : 1, count = line ? n - top : top, high = H - 130;
    const w = Math.min(W / (top + .6) * .74, high / lines / 4.3, 74), h = w * 3.3, gap = Math.min(W / (top + .3), w * 1.6);
    return { x: W / 2 + ((line ? i - top : i) - (count - 1) / 2) * gap, y: 66 + high * (line + .5) / lines + h * .5, w, h, gap };
  },
  press(x, y) {
    let i = this.cursor; if (x !== undefined) { this.cursor = -1; if (this.tool(x, y)) return; i = this.all.findIndex((_, k) => { const s = this.spot(k); return Math.abs(x - s.x) < s.gap / 2 && y > s.y - s.h * 1.2 && y < s.y + s.w * .4; }); }
    if (this.won || this.move && this.done()) return; if (i < 0) { this.hand = -1; return; }
    this.tip = null; const from = this.all[this.hand], to = this.all[i];
    if (this.hand === i) { this.hand = -1; return; }
    if (from) {
      const n = room(from, to); if (!n) { this.hand = to.length && !(to.length === FULL && pure(to)) ? i : -1; return; }
      this.past.push(this.all.map(b => b.slice())); const color = from.at(-1); this.move = { a: this.hand, b: i, n, color, t: 0, was: from.slice() }; from.splice(-n); to.push(...Array(n).fill(color)); this.reveal(); this.hand = -1; play('tower');
    } else if (to.length && !(to.length === FULL && pure(to))) { this.hand = i; play('tower'); }
  },
  done() { const m = this.move, b = this.all[m.b]; this.move = null; if (b.length === FULL && pure(b)) { const s = this.spot(m.b); burst(s.x, s.y - s.h, PAINT[b[0]], 12); play('coin'); } if (sorted(this.all)) { this.pass(); return true; } if (!this.all.some((a, i) => this.all.some(b => room(a, b) && !(pure(a) && !b.length)))) this.say(LANG.says.deadEnd); return false; },
  key(k) { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -Math.ceil(this.all.length / 2), ArrowDown: Math.ceil(this.all.length / 2) }[k], n = this.all.length; if (k === 'Backspace') { this.undo(); return true; } if (!d) return false; this.cursor = this.cursor < 0 ? 0 : (this.cursor + d + n) % n; return true; },
  tick(dt) { this.pace(dt); if (this.tip && (this.tip.t += dt) > 3) this.tip = null; if (this.move && (this.move.t += dt / .62) >= 1) this.done(); },
  shape(w, h) { const p = new Path2D(), a = w / 2, n = w * .27, r = w * .24; p.moveTo(-n, -h); p.lineTo(-n, -h * .87); p.quadraticCurveTo(-a, -h * .82, -a, -h * .72); p.lineTo(-a, -r); p.quadraticCurveTo(-a, 0, -a + r, 0); p.lineTo(a - r, 0); p.quadraticCurveTo(a, 0, a, -r); p.lineTo(a, -h * .72); p.quadraticCurveTo(a, -h * .82, n, -h * .87); p.lineTo(n, -h); p.closePath(); return p; },
  bottle(x, y, w, h, turn, layers, known, glow) { // layers: [colour, amount]
    const body = this.shape(w, h), lay = h * .78 / FULL, k = Math.tan(turn);
    g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = 'rgba(200,255,232,.10)'; g.fill(body); g.save(); g.clip(body); let at = 0;
    layers.forEach(([c, n], i) => {
      const lo = at, hi = at += n * lay, no = known && known[i] === false, e = w; if (n <= 0) return; g.fillStyle = no ? '#31544b' : PAINT[c]; g.beginPath(); g.moveTo(-e, i ? -lo + e * k + .7 : h); g.lineTo(e, i ? -lo - e * k + .7 : h); g.lineTo(e, -hi - e * k); g.lineTo(-e, -hi + e * k); g.fill();
      if (no) { face(w * .42); g.fillStyle = '#9fd6c2'; g.fillText('?', 0, -(lo + hi) / 2); }
    });
    g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(-w * .36, -h * .8, w * .13, h * .74); g.restore();
    g.strokeStyle = glow || 'rgba(205,255,234,.65)'; g.lineWidth = glow ? 3.5 : 2; g.stroke(body); slab(-w * .34, -h * 1.03, w * .68, h * .05, 3, glow || '#a9dcc8'); g.restore();
  },
  draw() {
    backdrop(0, H, false); g.fillStyle = 'rgba(2,20,16,.45)'; g.fillRect(0, 0, W, H); const m = this.move;
    const paint = i => {
      const s = this.spot(i), b = this.all[i], kn = this.known[i]; let x = s.x, y = s.y, turn = 0, layers = b.map(c => [c, 1]), glow = this.cursor === i ? AMBER : '';
      if (this.hand === i) { y -= s.w * .38; glow = MINT; }
      if (this.tip && (this.tip.a === i || this.tip.b === i)) { glow = AMBER; if (this.tip.a === i) y -= (1 - Math.cos(this.tip.t * 6)) * s.w * .15; }
      if (m) {
        const p = clamp((m.t - .3) / .42, 0, 1);
        if (m.b === i) layers = [...layers.slice(0, -m.n), [m.color, m.n * p]];
        if (m.a === i) {
          const o = this.spot(m.b), side = o.x > W / 2 ? 1 : -1, go = Math.min(1, m.t / .3) * (1 - clamp((m.t - .74) / .26, 0, 1)), k = go * go * (3 - 2 * go); turn = side * 1.2 * k;
          const mx = o.x - side * s.w * .12, my = o.y - s.h - s.w * .5; x += (mx - side * Math.sin(1.2) * s.h - x) * k; y += (my + Math.cos(1.2) * s.h - y) * k; layers = [...layers, [m.color, m.n * (1 - p)]];
          if (p > 0 && p < 1) { g.fillStyle = PAINT[m.color]; g.fillRect(mx - s.w * .06 + side * s.w * .1, my, s.w * .12, o.y - my - (this.all[m.b].length - m.n + m.n * p) * s.h * .78 / FULL); }
        }
      }
      this.bottle(x, y, s.w, s.h, turn, layers, kn, glow);
      if (b.length === FULL && pure(b) && !(m && m.b === i)) slab(x - s.w * .22, y - s.h * 1.13, s.w * .44, s.h * .14, 4, '#c98b4b');
    };
    this.all.forEach((_, i) => { if (m?.a !== i) paint(i); }); if (m) paint(m.a); if (!this.still) this.drawTools();
  },
  demo() { this.still = true; this.won = 0; this.note = null; this.dark = false; this.first = [[0, 1, 2, 1], [2, 0, 3], [1, 1, 3], [3, 3, 0, 2], []]; this.reset(); this.spot = i => { const h = H * .7, w = h / 3.3, gap = Math.min(w * 1.45, W / 5); return { x: W / 2 + (i - 2) * gap, y: H * .9, w: Math.min(w, gap * .85), h, gap }; }; this.hand = 2; },
  start() { this.still = false; delete this.spot; this.spot = SPOT; puzzle.start.call(this); },
};
const SPOT = pour.spot;

// ----- 6. Ant feast: each ant squad eats one colour, and only what it can reach from outside
const FOOD = { red: '#e5484d', orange: '#f08c2e', yellow: '#ffd34d', green: '#4fbf5b', dark: '#1f7a4a', cream: '#fff1d2', brown: '#7a4322', tan: '#d9a05b', pink: '#ff8fb3', purple: '#9a6bff', blue: '#4aa8ff', nori: '#35506b' };
const DISHES = [ // each dish is a rule for one point, u and v go from -1 to 1; chance is drawn anew every time
  () => { const fill = ['green', 'red', 'yellow', 'brown', 'purple', 'cream'].sort(() => Math.random() - .5).slice(0, 3 + Math.floor(rnd(0, 2))), s = rnd(0, 99); return (u, v) => { if (v < -.3) return u * u + ((v + .3) / .62) ** 2 < 1 ? v < -.42 && hash(Math.round(u * 9) * 7 + Math.round(v * 9) + s) > .8 ? 'cream' : 'tan' : null; if (v > .56) return Math.abs(u) < (v > .85 ? .8 : .95) && v < .95 ? 'tan' : null; return Math.abs(u) < 1 - .1 * hash(Math.floor((v + .3) * 5) + s) ? fill[Math.min(fill.length - 1, Math.floor((v + .3) / .86 * fill.length))] : null; }; },
  () => { const ice = pickOf(['pink', 'purple', 'blue', 'brown', 'green']), s = rnd(0, 99), dots = ['cream', 'yellow', 'red'].filter(c => c !== ice); return (u, v) => { const r = Math.hypot(u, v); if (r > 1 || r < .3) return null; if (r > .84 || r < .42) return 'tan'; const h = hash(Math.round(u * 11) * 13 + Math.round(v * 11) * 3 + s); return h > .72 ? dots[Math.floor(h * 100) % dots.length] : ice; }; },
  () => { const balls = ['pink', 'cream', 'brown', 'green', 'purple', 'blue', 'yellow'].sort(() => Math.random() - .5), n = Math.random() < .5 ? 3 : 2; return (u, v) => { if (Math.hypot(u, v + .9) < .14) return 'red'; if (n === 3 && Math.hypot(u, v + .52) < .36) return balls[2]; if (Math.hypot(Math.abs(u) - (n === 3 ? .38 : .36), v + (n === 3 ? .02 : .25)) < (n === 3 ? .42 : .52)) return u < 0 ? balls[0] : balls[1]; return v > .1 && Math.abs(u) < (1 - v) * .75 ? (Math.floor((u + v + 4) * 5) + Math.floor((v - u + 4) * 5)) % 3 ? 'tan' : 'orange' : null; }; },
  () => { const flesh = pickOf(['red', 'yellow', 'orange', 'pink']), s = rnd(0, 99); return (u, v) => { const r = Math.hypot(u, (v + .55) / 1.45); if (v < -.55 || r > 1) return null; return r > .87 ? 'dark' : r > .76 ? 'green' : r > .67 ? 'cream' : hash(Math.round(u * 8) * 5 + Math.round(v * 8) * 11 + s) > .84 ? 'brown' : flesh; }; },
  () => { const a = pickOf(['pink', 'blue', 'purple', 'green']), b = pickOf(['brown', 'yellow', 'orange']), n = pickOf([3, 4, 5]); return (u, v) => { if (v < -.45) { const k = Math.abs(((u + 1) * n / 2) % 1 - .5); return Math.abs(u) < .85 && k < .16 ? v < -.75 ? 'orange' : 'red' : null; } if (Math.abs(u) > .95 || v > .95) return null; if (v < -.2 || (v < .02 && Math.sin(u * 11) > .1)) return a; return Math.floor((v + .2) * 5) % 3 === 1 ? 'cream' : b; }; },
  () => { const skin = pickOf(['red', 'green', 'yellow', 'orange', 'purple']), other = pickOf(['pink', 'cream', 'yellow'].filter(c => c !== skin)); return (u, v) => { if (Math.abs(u) < .09 && v < -.45) return 'brown'; if (Math.hypot((u - .38) / .32, (v + .78) / .2) < 1) return 'dark'; const r = Math.hypot(Math.abs(u) - .3, (v - .2) / 1.1); if (r > .68) return null; return Math.hypot(u + .42, v + .08) < .24 ? 'cream' : Math.hypot(u - .25, v - .4) < .3 ? other : skin; }; },
  () => { const s = rnd(0, 99), spots = Array.from({ length: 6 }, (_, i) => [rnd(-.6, .6), rnd(-.5, .6), i % 3 ? 'red' : pickOf(['dark', 'purple', 'brown'])]); return (u, v) => { if (Math.abs(u) > (1 - v) * .52 + .06) return null; if (v < -.72) return 'tan'; for (const [a, b, c] of spots) if (Math.hypot(u - a, v - b) < .21) return c; return hash(Math.round(u * 9) + Math.round(v * 9) * 17 + s) > .88 ? 'green' : 'yellow'; }; },
  () => { const inside = ['orange', 'green', 'red', 'yellow', 'pink'].sort(() => Math.random() - .5); return (u, v) => { const r = Math.hypot(u, v); if (r > 1) return null; return r > .8 ? 'nori' : r > .48 ? 'cream' : Math.abs(u) < .12 && r < .48 ? inside[2] : u < 0 ? inside[0] : inside[1]; }; },
  () => { const c = ['red', 'cream', 'blue', 'pink', 'yellow', 'purple', 'green'].sort(() => Math.random() - .5).slice(0, 3), arms = pickOf([1, 2]); return (u, v) => { const r = Math.hypot(u, v + .3) / .7; if (r < 1) return c[((Math.floor((Math.atan2(v + .3, u) / TAU * arms + r * 1.5 + 9) * 3) % 3) + 3) % 3]; return Math.abs(u) < .09 && v < .98 ? 'tan' : null; }; },
];
const cook = n => { const dish = pickOf(DISHES)(), cells = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) cells.push(dish((x + .5) / n * 2 - 1, (y + .5) / n * 2 - 1)); return cells; };
function reach(cells, n) { // the cells that can be got at from outside
  const seen = new Uint8Array(n * n), out = [], todo = [], visit = (x, y) => { if (x < 0 || y < 0 || x >= n || y >= n) return; const i = y * n + x; if (seen[i]) return; seen[i] = 1; (cells[i] ? out : todo).push(i); };
  for (let i = 0; i < n; i++) { visit(i, 0); visit(i, n - 1); visit(0, i); visit(n - 1, i); }
  while (todo.length) { const i = todo.pop(), x = i % n, y = (i - x) / n; visit(x - 1, y); visit(x + 1, y); visit(x, y - 1); visit(x, y + 1); }
  return out;
}
function bite(cells, n, squads, eaten) { // every squad takes one cell if it can; the planner and the game share this, so a plan holds in the game
  let any = false, open = null;
  for (const s of squads) {
    if (!s.n) continue; open ??= reach(cells, n); let pick = -1, low = 1e9;
    for (const i of open) if (cells[i] === s.c) { const x = i % n, y = Math.floor(i / n), far = Math.abs(x - s.x) + Math.abs(y - s.y) + i / 1e4; if (far < low) { low = far; pick = i; } }
    if (pick < 0) continue; cells[pick] = null; open = null; s.x = pick % n; s.y = Math.floor(pick / n); s.n--; any = true; eaten?.(s, pick);
  }
  return any;
}
function plan(source, n, limit, size, trick) { // play the picture through once and write down the squads in that order
  const cells = source.slice(), left = {}, order = []; let act = []; for (const c of cells) if (c) left[c] = (left[c] || 0) + 1;
  for (;;) {
    while (bite(cells, n, act)); act = act.filter(s => s.n); if (!cells.some(Boolean)) return order;
    const open = [...new Set(reach(cells, n).map(i => cells[i]))], deep = Object.keys(left).filter(c => left[c] && !open.includes(c)), sly = act.length < limit - 1 && deep.length && Math.random() < trick, c = pickOf(sly ? deep : open);
    let many = Math.min(left[c], Math.round(size * rnd(.7, 1.5))); if (left[c] - many < 3) many = left[c];
    if (act.length >= limit - 1) { const probe = { c, n: many, x: n / 2, y: n }, copy = cells.slice(); while (bite(copy, n, [probe])); many -= probe.n; } // the last free place only for a squad that is sure to finish
    left[c] -= many; order.push({ c, n: many }); act.push({ c, n: many, x: n / 2, y: n });
  }
}
function luck(cells, n, lines, places, tries) { // how often blind tapping gets through: the measure of how hard a level is
  let won = 0;
  for (let t = 0; t < tries; t++) {
    const left = cells.slice(), rows = lines.map(l => l.slice()); let act = [];
    for (;;) { while (bite(left, n, act)); act = act.filter(s => s.n); if (!left.some(Boolean)) { won++; break; } if (act.length >= places) break; const q = pickOf(rows.filter(l => l.length)).shift(); act.push({ c: q.c, n: q.n, x: n / 2, y: n }); }
  }
  return won / tries;
}
const ants = {
  ...puzzle, id: 'ants',
  tools() { return [[LANG.says.restart, () => { if (!this.won) this.enter(); }]]; },
  build(level) {
    const n = this.n = Math.min(18, 10 + Math.floor(level * .6)), places = this.places = level < 5 ? 5 : 4, goal = Math.max(0, .95 - level * .09), until = performance.now() + 150; let near = 9;
    for (let i = 0; i < 40 && (!i || (near > .08 && performance.now() < until)); i++) { // of many pictures the one that is as hard as the level asks for
      let cells; do cells = cook(n); while (new Set(cells.filter(Boolean)).size < Math.min(5, 3 + Math.floor(level / 5)));
      const order = plan(cells, n, level < 3 ? 3 : places, Math.max(6, cells.filter(Boolean).length / (9 + Math.min(9, level))), Math.min(.85, .2 + level * .06)), lines = Array.from({ length: level < 4 ? 3 : 4 }, () => []);
      for (const s of order) { s.line = Math.floor(rnd(0, lines.length)); lines[s.line].push({ ...s, hide: level > 5 && Math.random() < .25, slide: 0 }); }
      const off = Math.abs(luck(cells, n, lines, places, 8) - goal); if (off < near) { near = off; this.cells = cells; this.order = order; this.lines = lines; }
    }
    this.shown = this.cells.slice(); this.act = []; this.runs = []; this.wait = 0; this.stuck = 0; this.cursor = -1;
  },
  spots() {
    const low = 66, area = Math.min(W * .86, H * .46), c = area / this.n, py = 58, slot = Math.min(66, (W - 30) / this.places - 6), sy = py + area + 18, k = this.lines.length, qw = Math.min(92, (W - 30) / k - 8), qy = sy + slot + 20, qh = Math.min(50, (H - low - qy) / 3 - 6);
    return { c, px: W / 2 - area / 2, py, area, slot, sy, sx: i => W / 2 + (i - (this.places - 1) / 2) * (slot + 6), qx: i => W / 2 + (i - (k - 1) / 2) * (qw + 8), qw, qy, qh };
  },
  press(x, y) {
    let i = this.cursor; const s = this.spots(); if (x !== undefined) { this.cursor = -1; if (this.tool(x, y)) return; i = y > s.qy - 6 && y < H - 60 ? this.lines.findIndex((_, k) => Math.abs(x - s.qx(k)) < s.qw / 2 + 4) : -1; }
    if (this.won || i < 0) return; const line = this.lines[i]; if (!line.length) return;
    const place = Array.from({ length: this.places }, (_, k) => k).find(k => !this.act.some(a => a.place === k)); if (place === undefined) return;
    const q = line.shift(); line.forEach(l => { l.slide = 1; }); this.act.push({ c: q.c, n: q.n, x: this.n / 2, y: this.n, place, t: 0, fx: s.qx(i), fy: s.qy + s.qh / 2 }); play('tower');
  },
  key(k) { const n = this.lines.length; if (/^[1-4]$/.test(k) && +k <= n) { this.cursor = k - 1; this.press(); return true; } const d = { ArrowLeft: -1, ArrowRight: 1 }[k]; if (!d) return false; this.cursor = this.cursor < 0 ? 0 : (this.cursor + d + n) % n; return true; },
  tick(dt, over) {
    this.pace(dt); if (this.won && !this.runs) return;
    for (const r of this.runs) { r.t += dt / .5; if (r.t >= 1 && !r.got) { r.got = true; this.shown[r.i] = null; } } this.runs = this.runs.filter(r => r.t < 2.2);
    for (const l of this.lines) for (const q of l) q.slide = Math.max(0, q.slide - dt * 6); for (const a of this.act) a.t = Math.min(1, a.t + dt * 6);
    if (over || this.won) return;
    if ((this.wait += dt) < .055) return; this.wait = 0; const s = this.spots();
    const any = bite(this.cells, this.n, this.act, (a, i) => { this.runs.push({ i, c: a.c, t: 0, x: s.sx(a.place) + rnd(-8, 8), y: s.sy + s.slot * .3, side: i % this.n < this.n / 2 ? -1 : 1 }); });
    this.act = this.act.filter(a => { if (!a.n) { const x = s.sx(a.place); burst(x, s.sy + s.slot / 2, FOOD[a.c], 8); play('coin'); } return a.n; });
    if (!this.shown.some(Boolean)) { this.pass(); return; }
    this.stuck = !any && this.act.length === this.places ? this.stuck + .055 : 0; if (this.stuck > .7) { play('crash'); end(); }
  },
  ant(x, y, r, turn, color, crumb) {
    within(x, y, turn, r, () => {
      g.strokeStyle = '#7a2f1a'; g.lineWidth = .22; g.beginPath(); const w = Math.sin(clock * 40 + x) * .3; for (const s of [-1, 1]) for (let i = -1; i < 2; i++) { g.moveTo(i * .4, 0); g.lineTo(i * .6 + w * s, s * 1.05); } g.stroke();
      dot(-.95, 0, .62, '#a8442a'); dot(0, 0, .42, '#c25a38'); dot(.75, 0, .5, '#a8442a'); dot(-.95, 0, .36, color); if (crumb) slab(.7, -.75, 1.5, 1.5, .3, color);
    });
  },
  squad(x, y, w, h, q, alpha = 1, glow) {
    g.globalAlpha = alpha; slab(x - w / 2, y, w, h, 12, q.hide ? '#31544b' : FOOD[q.c]); g.strokeStyle = glow || 'rgba(2,20,16,.4)'; g.lineWidth = glow ? 4 : 2; g.beginPath(); g.roundRect(x - w / 2, y, w, h, 12); g.stroke();
    const light = ['cream', 'yellow', 'tan', 'pink', 'orange', 'green'].includes(q.c) && !q.hide; face(Math.min(24, h * .5)); g.fillStyle = light ? '#10231d' : '#fff'; g.fillText(q.hide ? '?' : q.n, x + (w > 74 ? w * .16 : 0), y + h / 2 + 1); if (w > 74) this.ant(x - w * .22, y + h / 2, h * .15, -Math.PI / 2, light ? '#fff' : '#fff1d2'); g.globalAlpha = 1;
  },
  draw() {
    backdrop(0, H, false); g.fillStyle = 'rgba(2,20,16,.45)'; g.fillRect(0, 0, W, H); const s = this.still ? { c: H * .86 / this.n, px: W / 2 - H * .43, py: H * .07 } : this.spots(), n = this.n, c = s.c;
    if (!this.still) slab(s.px - 8, s.py - 8, s.area + 16, s.area + 16, 16, 'rgba(3,26,22,.75)');
    this.shown.forEach((color, i) => { if (!color) return; const x = s.px + i % n * c, y = s.py + Math.floor(i / n) * c; slab(x + .5, y + .5, c - 1, c - 1, c * .2, FOOD[color]); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x + c * .18, y + c * .14, c * .64, c * .14); });
    if (!this.still) {
      for (let i = 0; i < this.places; i++) { const x = s.sx(i); slab(x - s.slot / 2, s.sy, s.slot, s.slot, 12, 'rgba(3,26,22,.8)'); g.strokeStyle = this.act.length === this.places ? RED : 'rgba(125,255,196,.4)'; g.lineWidth = 2; g.beginPath(); g.roundRect(x - s.slot / 2, s.sy, s.slot, s.slot, 12); g.stroke(); }
      for (const a of this.act) { const k = 1 - (1 - a.t) ** 2, x = a.fx + (s.sx(a.place) - a.fx) * k, y = a.fy - s.slot / 2 + (s.sy - a.fy + s.slot / 2) * k; this.squad(x, y + 3, s.slot - 6, s.slot - 6, a); }
      this.lines.forEach((l, i) => { for (let k = Math.min(2, l.length - 1); k >= 0; k--) { if (!k) l[k].hide = false; this.squad(s.qx(i), s.qy + (k + l[k].slide) * (s.qh + 6), s.qw, s.qh, l[k], [1, .62, .34][k], !k && this.cursor === i ? AMBER : ''); } if (l.length > 3) { face(13); g.fillStyle = '#9fd6c2'; g.fillText('+' + (l.length - 3), s.qx(i), s.qy + 3 * (s.qh + 6) + 4); } });
    }
    for (const r of this.runs) {
      const tx = s.px + (r.i % n + .5) * c, ty = s.py + (Math.floor(r.i / n) + .5) * c, size = this.still ? c * .55 : clamp(c * .3, 4, 7);
      if (r.t < 1) this.ant(r.x + (tx - r.x) * r.t, r.y + (ty - r.y) * r.t, size, Math.atan2(ty - r.y, tx - r.x), FOOD[r.c]);
      else { const k = r.t - 1, x = tx + r.side * k * W * .75, y = ty + k * k * H * .06; this.ant(x, y, size, r.side > 0 ? .1 : Math.PI - .1, FOOD[r.c], true); }
    }
    if (!this.still) this.drawTools();
  },
  demo() {
    this.still = true; this.note = null; this.won = 0; const n = this.n = 13, dish = DISHES[1](); this.cells = []; for (let i = 0; i < n * n; i++) this.cells.push(dish((i % n + .5) / n * 2 - 1, (Math.floor(i / n) + .5) / n * 2 - 1)); this.shown = this.cells.map((c, i) => i % n + Math.floor(i / n) > n * 1.45 ? null : c); this.act = []; this.lines = [];
    this.runs = [[n * 9 + 10, 'pink'], [n * 11 + 8, 'cream'], [n * 7 + 12, 'tan']].map(([i, c], k) => ({ i, c, t: 1 + k * .04, side: 1, x: 0, y: 0 }));
  },
  start() { this.still = false; puzzle.start.call(this); },
};

// ----- one machine for all of them
const GAMES = { tower, bugs, dash, cross, pour, ants };
let name = 'tower', state = 'off', points = 0, last = 0, raf = 0, opener = null;
const score = n => { points = n; $('#gameScore').textContent = n; };
function fit(canvas) {
  const r = canvas.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height;
  canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); g = canvas.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
}
function covers() { // the pictures on the cards are the games themselves, stopped at a good moment
  if (state !== 'off') return;
  document.querySelectorAll('[data-game]').forEach(b => {
    const c = b.querySelector('canvas'); fit(c); if (W) { GAMES[b.dataset.game].demo(); GAMES[b.dataset.game].draw(); }
    b.querySelector('.best').textContent = best[b.dataset.game] ? GAMES[b.dataset.game].level ? LANG.says.level + ' ' + best[b.dataset.game] : LANG.says.record(best[b.dataset.game]) : '';
  });
}
function show(title, text, button) {
  $('#gameResult').textContent = title; $('#gameText').textContent = text; playBtn.textContent = button; panel.hidden = false;
  playBtn.disabled = true; setTimeout(() => { playBtn.disabled = false; if (dlg.open && !panel.hidden) playBtn.focus(); }, state === 'over' ? 350 : 0); // a late tap must not restart the game
}
function open(what, from) {
  name = what; opener = from; state = 'ready'; const t = LANG.says.games[name]; dlg.showModal(); dispatchEvent(new CustomEvent('arcade', { detail: true }));
  $('#gameName').textContent = t.name; $('#gameTime').textContent = ''; score(0); floats = []; sparks = [];
  fit(view); GAMES[name].start(); show(t.name, t.how, LANG.says.play); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}
function begin() { panel.hidden = true; floats = []; sparks = []; if (state !== 'ready') { score(0); GAMES[name].start(); } state = 'on'; view.focus(); play('start'); }
function end() {
  state = 'over'; const was = best[name] || 0, now = points, round = dlg.dataset.round = String(+(dlg.dataset.round || 0) + 1);
  const level = GAMES[name].level; if (now > was) { best[name] = now; keep(); }
  setTimeout(() => { if (dlg.open && state === 'over' && dlg.dataset.round === round) level ? show(LANG.says.level + ' ' + level, LANG.says.stuck, LANG.says.again) : show(LANG.says.points(now), now > was ? LANG.says.newRecord : LANG.says.record(was), LANG.says.again); }, 900);
}
function frame(now) {
  const dt = Math.min(.04, (now - last) / 1000); last = now; clock += dt;
  if (state !== 'ready') GAMES[name].tick(dt, state === 'over');
  if (state === 'off') return;
  GAMES[name].draw(); effects(dt); raf = requestAnimationFrame(frame);
}
document.querySelectorAll('[data-game]').forEach(b => { b.onclick = () => open(b.dataset.game, b); });
playBtn.onclick = begin; $('#gameClose').onclick = () => dlg.close();
dlg.addEventListener('close', () => { if (dlg.open) return; state = 'off'; cancelAnimationFrame(raf); dispatchEvent(new CustomEvent('arcade', { detail: false })); covers(); opener?.focus({ preventScroll: true }); });
view.addEventListener('pointerdown', e => { e.preventDefault(); if (state !== 'on') return; if (GAMES[name].swipe) { finger = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; } const r = view.getBoundingClientRect(); GAMES[name].press(e.clientX - r.left, e.clientY - r.top); });
// a tap goes forward, a swipe goes where it points
let finger = null;
addEventListener('pointermove', e => { if (finger?.id !== e.pointerId) return; const x = e.clientX - finger.x, y = e.clientY - finger.y; if (Math.hypot(x, y) < 22) return; finger = null; if (state === 'on') GAMES[name].go(...(Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, -Math.sign(y)])); });
addEventListener('pointerup', e => { if (finger?.id !== e.pointerId) return; finger = null; if (state === 'on') GAMES[name].press(); });
addEventListener('pointercancel', () => { finger = null; });
dlg.addEventListener('keydown', e => {
  if (state !== 'on' || e.target === $('#gameClose')) return;
  if (GAMES[name].key?.(e.key)) e.preventDefault();
  else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) GAMES[name].press(); }
});
let later; addEventListener('resize', () => { if (dlg.open) fit(view); clearTimeout(later); later = setTimeout(covers, 200); });
addEventListener('langchange', covers); covers();
})();
