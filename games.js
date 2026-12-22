// The arcade: three small games on one 2D canvas, each played with a single button. Works without WebGL too.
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
function backdrop(shift, ground) {
  const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#021713'); l.addColorStop(.6, '#0d5442'); l.addColorStop(1, '#0b4537'); g.fillStyle = l; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) dot(hash(i) * W, hash(i + 50) * ground * .7, .6 + hash(i + 90), 'rgba(216,255,234,.7)');
  dot(W * .8, H * .15, Math.min(W, H) * .07, '#a8efce');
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

// ----- one machine for all of them
const GAMES = { tower, bugs, dash };
let name = 'tower', state = 'off', points = 0, last = 0, raf = 0, opener = null;
const best = (() => { try { return JSON.parse(localStorage.getItem('arcade-best')) || {}; } catch { return {}; } })();
const score = n => { points = n; $('#gameScore').textContent = n; };
function fit(canvas) {
  const r = canvas.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height;
  canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); g = canvas.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
}
function covers() { // the pictures on the cards are the games themselves, stopped at a good moment
  if (state !== 'off') return;
  document.querySelectorAll('[data-game]').forEach(b => {
    const c = b.querySelector('canvas'); fit(c); if (W) { GAMES[b.dataset.game].demo(); GAMES[b.dataset.game].draw(); }
    b.querySelector('.best').textContent = best[b.dataset.game] ? LANG.says.record(best[b.dataset.game]) : '';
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
function begin() { panel.hidden = true; score(0); floats = []; sparks = []; GAMES[name].start(); state = 'on'; view.focus(); play('start'); }
function end() {
  state = 'over'; const was = best[name] || 0, now = points, round = dlg.dataset.round = String(+(dlg.dataset.round || 0) + 1);
  if (now > was) { best[name] = now; try { localStorage.setItem('arcade-best', JSON.stringify(best)); } catch { /* private mode */ } }
  setTimeout(() => { if (dlg.open && state === 'over' && dlg.dataset.round === round) show(LANG.says.points(now), now > was ? LANG.says.newRecord : LANG.says.record(was), LANG.says.again); }, 900);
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
view.addEventListener('pointerdown', e => { e.preventDefault(); if (state !== 'on') return; const r = view.getBoundingClientRect(); GAMES[name].press(e.clientX - r.left, e.clientY - r.top); });
dlg.addEventListener('keydown', e => {
  if (state !== 'on' || e.target === $('#gameClose')) return;
  if (GAMES[name].key?.(e.key)) e.preventDefault();
  else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) GAMES[name].press(); }
});
let later; addEventListener('resize', () => { if (dlg.open) fit(view); clearTimeout(later); later = setTimeout(covers, 200); });
addEventListener('langchange', covers); covers();
})();
