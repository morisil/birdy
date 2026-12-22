// Fighting: enemy moves, shots, danger zones, Birdy's blade, and every friend skill.
const G = { mode: 'title', t: 0, cam: { x: HUB.x, y: HUB.y }, shake: 0, stop: 0, slow: 0, en: [], shots: [], zones: [], parts: [], rings: [], nums: [], drops: [], ghosts: [], arena: null, mate: null, trail: [] };
const P = { x: HUB.x, y: HUB.y + 90, r: 17, hp: 6, bond: 50, face: 1, head: Math.PI / 2, aim: 0, run: 0, dash: 0, dashCd: 0, inv: 0, atk: 0, atkCd: 0, combo: 0, comboT: 0, ward: 0, wardT: 0, cds: {}, flash: 0, vx: 0, vy: 0, kx: 0, ky: 0, swing: null, casting: 0 };
const NEW_SAVE = () => ({ v: 1, friends: [], met: [], quest: {}, seals: [], embers: 0, up: { heart: 0, blade: 0, bond: 0 }, equip: [], mate: null, freed: 0, time: 0, intro: false, won: false });
let S = NEW_SAVE();
const maxHp = () => 6 + S.up.heart, blade = () => 10 + S.up.blade * 3, maxBond = () => 100 + S.up.bond * 25;
const angTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const bark = (e, text, t = 2.6) => { e.say = { text, t }; };

// ---------- effects ----------
// x, y on the ground and z upwards, all in steps
function burst(x, y, z, n, col, { spd = 220, r = 5, life = .5, up = 0, g = 420 } = {}) {
  for (let i = 0; i < n && G.parts.length < 480; i++) { const a = rand(0, TAU), v = rand(.25, 1) * spd; G.parts.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(-.1, .8) * spd + up, r: rand(.5, 1.2) * r, t: rand(.6, 1.1) * life, max: life, col: Array.isArray(col) ? pick(col) : col, g }); }
}
const ringFx = (x, y, r, col, t = .35) => G.rings.push({ x, y, r, t, max: t, col });
const num = (x, y, z, text, col = '#fff', k = 1) => G.nums.push({ x: x + rand(-10, 10), y, z, text, col, t: .8, k });
const shake = v => { if (!UI.calm) G.shake = Math.max(G.shake, v); };
const puff = (x, y) => { burst(x, y, 18, 12, ['#f7efe2', '#cbbbe6', '#a893c4'], { spd: 110, r: 10, life: .55, g: -30 }); };

// ---------- enemies ----------
function spawn(def, x, y, extra = {}) {
  const hard = 1 + S.seals.length * .14, big = extra.boss || extra.duel;
  const e = { def, spec: def.spec, x, y, z: 0, r: def.r || 24, hp: Math.round(def.hp * (big ? 1 + S.seals.length * .08 : hard)), spd: def.spd, moves: def.moves, near: def.near || 430, keep: def.keep || 0, mi: 0, st: 'spawn', tm: .55, cd: rand(.2, .9), kx: 0, ky: 0, flash: 0, stun: 0, face: 1, run: 0, dir: 0, seed: rand(0, 9), hx: x, hy: y, ...extra };
  e.max = e.hp; G.en.push(e); puff(x, y); return e;
}
function shoot(e, a, v = 230, o = {}) {
  G.shots.push({ foe: true, x: e.x + Math.cos(a) * (e.r + 6), y: e.y + Math.sin(a) * (e.r + 6), vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 10, t: 4.2, col: '#ff4a5a', ...o });
}
const zone = (x, y, r, t, o = {}) => G.zones.push({ x, y, r, t, max: t, foe: true, ...o });
const MOVES = {
  lunge: { wind: .5, act: .24, rest: .55, line: 175, aim: true, tick(e, dt) { dashMove(e, 700, dt); } },
  charge: { wind: .8, act: .72, rest: .8, line: 470, aim: true, tick(e, dt) { dashMove(e, 650, dt); if (Math.random() < .5) burst(e.x, e.y, 8, 1, '#e2bb99', { spd: 60, r: 8 }); } },
  leap: { wind: .4, act: .68, rest: .65, go(e) { const d = Math.min(340, dist(e, P)), a = angTo(e, P); e.sx = e.x; e.sy = e.y; e.tx = e.x + Math.cos(a) * d; e.ty = e.y + Math.sin(a) * d; keepIn(e, 'tx', 'ty'); zone(e.tx, e.ty, e.boss || e.duel ? 118 : 72, .68); }, tick(e) { const k = clamp(1 - e.tm / .68, 0, 1); e.x = lerp(e.sx, e.tx, k); e.y = lerp(e.sy, e.ty, k); e.z = Math.sin(k * Math.PI) * 130; }, end(e) { e.z = 0; e.sq = .3; } },
  slam: { wind: .75, act: .15, rest: .7, start(e) { zone(e.x, e.y, 95 + e.r * 2.2, .75); }, go(e) { e.sq = .35; } },
  ring: { wind: .6, act: .2, rest: .7, go(e) { const n = 14, o = rand(0, 1); for (let i = 0; i < n; i++) shoot(e, o + i / n * TAU, 185); Sound.shoot(); } },
  fan: { wind: .5, act: .5, rest: .6, aim: true, go(e) { e.n = 0; }, tick(e) { if (e.n < 2 && .5 - e.tm >= e.n * .32) { const a = angTo(e, P); for (let i = -2; i <= 2; i++) shoot(e, a + i * .24 + e.n * .12, 270); e.n++; Sound.shoot(); } } },
  fan1: { wind: .6, act: .15, rest: .9, aim: true, line: 300, thin: true, go(e) { shoot(e, e.dir, 330); Sound.shoot(); } },
  orb: { wind: .6, act: .2, rest: .6, go(e) { for (let i = -1; i <= 1; i++) shoot(e, angTo(e, P) + i * .9, 150, { home: 1.7, r: 13, t: 3.6, col: '#ff8a3c' }); Sound.shoot(); } },
  orb1: { wind: .7, act: .15, rest: 1.2, go(e) { shoot(e, angTo(e, P), 135, { home: 1.5, r: 12, t: 3.4, col: '#ff8a3c' }); Sound.shoot(); } },
  rain: { wind: .6, act: .8, rest: .7, go(e) { zone(P.x, P.y, 66, .85); for (let i = 1; i < 9; i++) { const q = { x: P.x + rand(-230, 230), y: P.y + rand(-190, 190) }; keepIn(q); zone(q.x, q.y, 62, .85 + i * .13); } } },
  spin: { wind: .6, act: 1.7, rest: .8, go(e) { e.n = 0; }, tick(e) { while ((1.7 - e.tm) / .1 > e.n) { for (const o of [0, TAU / 3, TAU / 1.5]) shoot(e, e.n * .29 + o, 195); if (e.n % 4 === 0) Sound.shoot(); e.n++; } } },
  blink: { wind: .3, act: .12, rest: .1, start(e) { puff(e.x, e.y); }, go(e) { const a = P.head + Math.PI; e.x = P.x + Math.cos(a + rand(-.7, .7)) * 105; e.y = P.y + Math.sin(a + rand(-.7, .7)) * 105; keepIn(e); puff(e.x, e.y); }, end(e) { begin(e, 'lunge', .42); } },
  guard: { wind: .25, act: 1.7, rest: .5, go(e) { e.guard = true; }, tick(e, dt) { step(e, angTo(e, P), 70, dt); }, end(e) { e.guard = false; MOVES.ring.go(e); } },
  summon: { wind: .7, act: .3, rest: .8, go(e) { for (const m of ['vole', 'bat', 'crow']) { const a = rand(0, TAU), q = { x: e.x + Math.cos(a) * 120, y: e.y + Math.sin(a) * 120 }; keepIn(q); spawn(E[m], q.x, q.y, { arena: true, minion: true }); } } },
};
function dashMove(e, v, dt) { e.x += Math.cos(e.dir) * v * dt; e.y += Math.sin(e.dir) * v * dt; if (dist(e, P) < e.r + P.r + 6) hurt(1, e); }
function keepIn(q, kx = 'x', ky = 'y', pad = 40) { const A = G.arena; if (!A) return; const d = Math.hypot(q[kx] - A.x, q[ky] - A.y), m = A.r - pad; if (d > m) { q[kx] = A.x + (q[kx] - A.x) / d * m; q[ky] = A.y + (q[ky] - A.y) / d * m; } }
function step(e, a, v, dt) { e.x += Math.cos(a) * v * dt; e.y += Math.sin(a) * v * dt; e.run = 1; }
function begin(e, name, wind) { const m = MOVES[name]; e.mv = m; e.st = 'wind'; e.tm = wind || m.wind; e.wmax = e.tm; e.dir = angTo(e, P); e.face = P.x < e.x ? -1 : 1; if (m.start) m.start(e); }

function updateEnemy(e, dt) {
  e.flash -= dt; e.run = Math.max(0, e.run - dt * 5); e.sq = (e.sq || 0) * Math.max(0, 1 - dt * 7);
  if (e.say && (e.say.t -= dt) < 0) e.say = null;
  if (Math.abs(e.kx) + Math.abs(e.ky) > 4) { e.x += e.kx * dt; e.y += e.ky * dt; const f = Math.max(0, 1 - dt * 8); e.kx *= f; e.ky *= f; }
  if (e.calm > 0) { e.calm -= dt; return; }
  if (e.stun > 0 && e.z < 1) { e.stun -= dt; if (e.st !== 'chase') { e.st = 'chase'; e.cd = .5; e.guard = false; } return; }
  const d = dist(e, P);
  if (e.st === 'chase') {
    e.cd -= dt; e.face = P.x < e.x ? -1 : 1;
    if (e.pack && (Math.hypot(e.x - e.hx, e.y - e.hy) > 620 || (d > 460 && !e.angry))) { const h = Math.hypot(e.hx - e.x, e.hy - e.y); if (h > 30) { const a = Math.atan2(e.hy - e.y, e.hx - e.x); step(e, a, e.spd * .7, dt); e.face = Math.cos(a) < 0 ? -1 : 1; e.angry = false; } return; }
    if (e.pack && !e.angry && d < 460) { e.angry = true; if (Math.random() < .4) bark(e, pick(BARKS)); }
    const a = angTo(e, P), want = e.keep || (e.boss || e.duel ? 120 : 55);
    if (d > want + 20) step(e, a, e.spd, dt); else if (e.keep && d < want - 40) step(e, a + Math.PI, e.spd * .8, dt); else step(e, a + Math.PI / 2 * (e.seed > 4.5 ? 1 : -1), e.spd * .5, dt);
    if (e.cd <= 0 && d < e.near) { begin(e, e.moves[e.mi++ % e.moves.length]); if (e.def.barks && Math.random() < .3) bark(e, pick(e.def.barks)); }
    return;
  }
  e.tm -= dt;
  if (e.st === 'spawn') { if (e.tm <= 0) e.st = 'chase'; return; }
  if (e.st === 'wind') { if (e.mv.aim && e.tm > .22) { e.dir = angTo(e, P); e.face = P.x < e.x ? -1 : 1; } if (e.tm <= 0) { e.st = 'act'; e.tm = e.mv.act; if (e.mv.go) e.mv.go(e); if (e.mv.line && !e.mv.thin) Sound.dash(); } return; }
  if (e.st === 'act') { if (e.mv.tick) e.mv.tick(e, dt); if (e.tm <= 0 && e.st === 'act') { e.st = 'rest'; e.tm = e.mv.rest; if (e.mv.end) e.mv.end(e); } return; }
  if (e.tm <= 0) { e.st = 'chase'; e.cd = e.boss || e.duel ? rand(.1, .45) : rand(.5, 1.4); }
}
const BARKS = ['The King is watching!', 'No singing!', 'Mask on, bird!', 'Intruder!', 'For the Hollow Crown!', 'Stop right there!', 'You have no mask!', 'Get the feathered one!'];
const THANKS = ['Thank you!', 'I can see again!', 'Was that me?', 'Home! I remember home!', 'You are so kind!', 'What a bad dream.', 'Free!'];

function hit(e, dmg, a, kb = 260, quiet) {
  if (e.dead || e.calm > 0 || e.st === 'spawn') return false;
  if (e.guard) { num(e.x, e.y, 80, 'Blocked', '#d3e59a'); Sound.clink(); burst(e.x, e.y, 25, 4, '#fff'); return false; }
  dmg = Math.round(dmg * rand(.9, 1.1)); e.hp -= dmg; e.flash = .09; e.angry = true; e.sq = .16;
  const m = e.boss || e.duel ? .18 : 1; e.kx += Math.cos(a) * kb * m; e.ky += Math.sin(a) * kb * m;
  num(e.x, e.y, 90 * (e.spec.size || 1) + e.z, dmg, dmg > 22 ? '#ffd166' : '#fff', dmg > 22 ? 1.35 : 1);
  burst(e.x + Math.cos(a) * -8, e.y, 28, 6, ['#fff', '#ffd166', '#ff7a5c'], { spd: 260, r: 4, life: .32 });
  if (!quiet) { Sound.hit(); G.stop = Math.max(G.stop, .035); shake(4); }
  P.bond = Math.min(maxBond(), P.bond + (quiet ? .8 : 3.5));
  if (e.boss === 'king' && e.hp > 0) kingPhase(e);
  if (e.hp <= 0) defeat(e, a);
  return true;
}
function defeat(e, a) {
  e.dead = true; e.hp = 0;
  if (e.duel || e.boss === 'king') return; // the arena takes it from here
  S.freed++; Sound.free(); G.stop = .07; shake(e.boss ? 14 : 6);
  burst(e.x, e.y, 35, e.boss ? 40 : 14, ['#f7efe2', '#f7efe2', '#d92b3f'], { spd: 330, r: 7, life: .7, up: 120, g: 600 }); // the mask shatters
  G.ghosts.push({ spec: { ...e.spec, wear: null, hat: null }, x: e.x, y: e.y, vx: Math.cos(a) * 170 || 120, vy: Math.sin(a) * 120 + rand(-60, 60), t: e.boss ? 5 : 2.4, wait: e.boss ? 3.4 : .5, say: e.boss ? { text: e.def.byeText, t: 3.3 } : Math.random() < .55 ? { text: pick(THANKS), t: 1.7 } : null });
  for (let i = 0, n = e.boss ? 24 : e.minion ? 1 : 3; i < n; i++) G.drops.push({ x: e.x, y: e.y, vx: rand(-150, 150), vy: rand(-150, 150), kind: 'ember', v: e.boss ? 2 : 1, t: 0 });
  if (e.boss || Math.random() < .1) G.drops.push({ x: e.x, y: e.y, vx: 0, vy: 40, kind: 'heart', t: 0 });
  if (e.tag) questKill(e.tag);
}

// ---------- Birdy ----------
function hurt(n, from) {
  if (P.inv > 0 || P.dash > 0 || G.mode !== 'play') return;
  const a = angTo(from, P); P.kx = Math.cos(a) * 330; P.ky = Math.sin(a) * 330;
  if (P.ward > 0) { P.ward--; P.inv = .5; Sound.clink(); ringFx(P.x, P.y, 70, '#d3e59a'); return; }
  P.hp -= n; P.inv = 1; P.flash = .12; Sound.hurt(); shake(11); G.stop = .08; burst(P.x, P.y, 25, 12, ['#e8433f', '#ffc93f'], { spd: 280 }); UI.hurt();
  if (P.hp <= 0) { if (G.arena && G.arena.type === 'duel') duelLost(); else fall(); }
}
function dash() {
  if (P.dashCd > 0) return; const m = Input.move(); const a = m.x || m.y ? Math.atan2(m.y, m.x) : P.head;
  P.dash = .2; P.dashCd = .5; P.da = a; P.inv = Math.max(P.inv, .3); Sound.dash(); burst(P.x, P.y, 8, 7, '#f7efe2', { spd: 110, r: 7 });
}
function attack() {
  if (P.atkCd > 0 || P.dash > .05) return;
  if (P.comboT <= 0) P.combo = 0; const i = P.combo; P.combo = (i + 1) % 3; P.comboT = .6;
  const a = aim(), big = i === 2; P.aim = a; P.face = Math.cos(a) < 0 ? -1 : 1; P.atk = .16; P.atkCd = big ? .4 : .25; P.kx += Math.cos(a) * 190; P.ky += Math.sin(a) * 190;
  const R = big ? 118 : 96; P.swing = { a, i, t: .17, R }; Sound.swing(i);
  for (const e of [...G.en]) { const d = dist(P, e); if (d < R + e.r && e.z < 60 && (d < 38 + e.r || Math.abs(Math.atan2(Math.sin(angTo(P, e) - a), Math.cos(angTo(P, e) - a))) < 1.15)) hit(e, blade() * (big ? 1.8 : 1), angTo(P, e), big ? 420 : 230); }
  for (const s of G.shots) if (s.foe && dist(P, s) < R + 8) { s.t = 0; burst(s.x, s.y, 8, 5, s.col, { spd: 120 }); Sound.clink(); } // the blade cuts shots down
}
function nearest(q, max, not = []) { let b = null, m = max; for (const e of G.en) if (!e.dead && !not.includes(e)) { const d = dist(q, e); if (d < m) { m = d; b = e; } } return b; }
function aim() { if (Input.mouseAim) return Math.atan2(Input.wy - P.y, Input.wx - P.x); const e = nearest(P, 300); if (e) return angTo(P, e); const m = Input.move(); return m.x || m.y ? Math.atan2(m.y, m.x) : P.head; }

const CAST = {
  tea() { P.hp = Math.min(maxHp(), P.hp + 2); num(P.x, P.y, 90, '+2 hearts', '#ff9db0', 1.2); burst(P.x, P.y, 30, 18, ['#ff9db0', '#fff4e4', '#6fc3a6'], { spd: 120, up: 90, life: .9 }); },
  quill() { for (let i = 0; i < 16; i++) mine(i / 16 * TAU, 520, { kind: 'quill', dmg: blade() * 1.5, t: .6, r: 13, pierce: true }); shake(6); },
  pounce() { const seen = []; let from = P; for (let i = 0; i < 4; i++) { const e = nearest(from, i ? 320 : 380, seen) || nearest(from, 380); if (!e) break; seen.push(e); const a = angTo(P, e), x = e.x - Math.cos(a) * 45, y = e.y - Math.sin(a) * 45; G.trail.push({ x1: P.x, y1: P.y, x2: x, y2: y, t: .4 }); P.x = x; P.y = y; puff(x, y); hit(e, blade() * 2.1, a, 160, i > 0); from = e; } P.inv = Math.max(P.inv, .7); if (!seen.length) { const a = aim(); P.x += Math.cos(a) * 190; P.y += Math.sin(a) * 190; puff(P.x, P.y); } },
  wave() { mine(aim(), 430, { kind: 'wave', dmg: blade() * 2.6, t: 1, r: 72, pierce: true, kb: 620 }); shake(6); },
  ward() { P.ward = 3; P.wardT = 14; ringFx(P.x, P.y, 90, '#d3e59a', .5); },
  foxfire() { for (let i = 0; i < 6; i++) mine(aim() + (i - 2.5) * .45, 330, { kind: 'flame', dmg: blade() * 1.1, t: 1.7, r: 13, home: 8, col: '#ff8a3c' }); },
  parade() { const a = aim(); for (let i = 0; i < 9; i++) { const off = (i % 3 - 1) * 42, back = Math.floor(i / 3) * 56 + rand(0, 20); mine(a, 480, { kind: 'mouse', dmg: blade() * .9, t: 1.25, r: 22, pierce: true, kb: 200, ox: -Math.sin(a) * off - Math.cos(a) * back, oy: Math.cos(a) * off - Math.sin(a) * back }); } },
  slam() { zone(P.x, P.y, 205, .01, { foe: false, dmg: blade() * 2.8, stun: 2.4 }); burst(P.x, P.y, 8, 26, ['#f1f7ff', '#a9cfdf'], { spd: 420, r: 9, life: .6 }); shake(16); },
  hush() { G.slow = 5; ringFx(P.x, P.y, 520, '#b9aee0', .7); },
};
const mine = (a, v, o) => G.shots.push({ foe: false, x: P.x + (o.ox || 0), y: P.y + (o.oy || 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v, max: o.t, seen: [], ...o });
function cast(slot) {
  const id = S.equip[slot]; if (!id || G.mode !== 'play') return; const f = FRIENDS[id], k = SKILLS[f.skill];
  if (P.cds[id] > 0) return; if (P.bond < k.cost) { UI.lowBond(); return; }
  P.bond -= k.cost; P.cds[id] = k.cd; Sound.skill(); CAST[f.skill]();
  G.ghosts.push({ spec: f.spec, x: P.x + Math.cos(P.head + 1.6) * 56, y: P.y + Math.sin(P.head + 1.6) * 56, head: P.head, vx: 0, vy: 0, t: .95, max: .95, spirit: true, say: { text: k.name + '!', t: .9 } }); // the friend appears beside you
}

// ---------- shared movement ----------
function collide(q, r) {
  for (const s of World.solids) { const dx = q.x - s.x, dy = q.y - s.y, m = r + s.r; if (dx > m || dx < -m || dy > m || dy < -m) continue; const d = Math.hypot(dx, dy); if (d < m && d > .01) { q.x = s.x + dx / d * m; q.y = s.y + dy / d * m; } }
  q.x = clamp(q.x, 95, W - 95); q.y = clamp(q.y, 110, H - 80);
}

function updateFight(dt) {
  G.slow = Math.max(0, G.slow - dt); const edt = dt * (G.slow > 0 ? .28 : 1);
  for (const e of G.en) updateEnemy(e, edt);
  for (let i = 0; i < G.en.length; i++) for (let j = i + 1; j < G.en.length; j++) { const a = G.en[i], b = G.en[j], d = dist(a, b), m = a.r + b.r; if (d < m && d > .1 && a.z < 1 && b.z < 1) { const p = (m - d) / 2, x = (b.x - a.x) / d * p, y = (b.y - a.y) / d * p; a.x -= x; a.y -= y; b.x += x; b.y += y; } }
  for (const e of G.en) { if (e.z < 1) collide(e, e.r * .8); if (e.arena || e.duel) keepIn(e, 'x', 'y', 25); }
  for (const s of G.shots) {
    const d = s.foe ? edt : dt; s.t -= d;
    if (s.home) { const g = s.foe ? P : nearest(s, 520); if (g) { const v = Math.hypot(s.vx, s.vy), a = Math.atan2(s.vy, s.vx), w = angTo(s, g), q = Math.atan2(Math.sin(w - a), Math.cos(w - a)), n = a + clamp(q, -s.home * d, s.home * d); s.vx = Math.cos(n) * v; s.vy = Math.sin(n) * v; } }
    s.x += s.vx * d; s.y += s.vy * d;
    if (s.foe) { if (Math.hypot(s.x - P.x, s.y - P.y) < s.r + 14 && P.dash <= 0) { hurt(1, s); s.t = 0; } else if (World.solids.some(o => !o.low && Math.hypot(s.x - o.x, s.y - o.y) < o.r)) s.t = 0; }
    else for (const e of G.en) if (!s.seen.includes(e) && Math.hypot(s.x - e.x, s.y - e.y) < s.r + e.r && e.z < 60) { s.seen.push(e); hit(e, s.dmg, Math.atan2(s.vy, s.vx), s.kb || 150, s.seen.length > 1); if (!s.pierce) { s.t = 0; break; } }
    if (s.kind === 'flame' || s.home) if (Math.random() < .5) G.parts.push({ x: s.x, y: s.y, z: 24, vx: 0, vy: 0, vz: 20, r: 6, t: .3, max: .3, col: s.col, g: 0 });
  }
  for (const z of G.zones) {
    z.t -= z.foe ? edt : dt; if (z.t > 0) continue; Sound.boom(); shake(z.foe ? 5 : 12); ringFx(z.x, z.y, z.r, z.foe ? '#ff5a5f' : '#cfe6ff'); burst(z.x, z.y, 8, 12, z.foe ? ['#ff5a5f', '#ffb02e'] : ['#fff', '#cfe6ff'], { spd: z.r * 2.4, r: 6 });
    if (z.foe) { if (dist(z, P) < z.r + 6) hurt(1, z); } else for (const e of [...G.en]) if (dist(z, e) < z.r + e.r) { hit(e, z.dmg, angTo(z, e), 300, true); if (z.stun) e.stun = e.boss || e.duel ? z.stun * .5 : z.stun; }
  }
  G.en = G.en.filter(e => !e.dead); G.shots = G.shots.filter(s => s.t > 0); G.zones = G.zones.filter(z => z.t > 0);
}
function updateMate(dt) { // the friend who walks with you
  const id = S.mate; if (!id) { G.mate = null; return; }
  if (!G.mate || G.mate.id !== id) G.mate = { id, spec: FRIENDS[id].spec, x: P.x - 50, y: P.y + 10, cd: 1, face: 1, run: 0 };
  const m = G.mate; m.cd -= dt; m.run = Math.max(0, m.run - dt * 6); m.atk = Math.max(0, (m.atk || 0) - dt); if (m.say && (m.say.t -= dt) < 0) m.say = null;
  if (dist(m, P) > 620) { m.x = P.x - 80; m.y = P.y; puff(m.x, m.y); }
  const duel = G.arena && G.arena.type === 'duel', foe = !duel && nearest(P, 380);
  let to = null, stop = 74;
  if (duel) { to = { x: G.arena.x - G.arena.r - 45, y: G.arena.y + 40 }; stop = 12; if (!m.say && Math.random() < dt * .16) bark(m, pick(['Go, Birdy!', 'You can do it!', 'Watch the feet!', 'Wings up!'])); }
  else if (foe) { to = foe; stop = foe.r + 34; if (dist(m, foe) < stop + 14 && m.cd <= 0 && foe.z < 60) { m.cd = 1.05; m.atk = .2; hit(foe, blade() * .65, angTo(m, foe), 120, true); Sound.swing(0); } }
  else to = P;
  const d = dist(m, to); if (d > stop) { const a = angTo(m, to), v = Math.min(foe ? 260 : 330, (d - stop) * 6 + 40); m.x += Math.cos(a) * v * dt; m.y += Math.sin(a) * v * dt; m.run = clamp(v / 150, 0, 1); m.face = Math.cos(a) < 0 ? -1 : 1; } else m.face = (foe || P).x < m.x ? -1 : 1;
  if (!duel) collide(m, 14);
}

// ---------- arenas: camps, duels, the King ----------
function startCamp(id) { const c = CAMPS[id]; G.en = G.en.filter(e => !e.pack); G.zones = []; G.shots = []; G.arena = { type: 'camp', id, x: c.x, y: c.y, r: c.r, wave: 0, wait: .7, t: 0, total: c.waves.length }; UI.banner(c.name, 'Break every mask in the circle'); }
function startDuel(id) {
  const f = FRIENDS[id]; G.shots = []; G.zones = []; G.en = G.en.filter(e => !e.pack); P.hp = maxHp(); P.bond = Math.max(P.bond, 60); P.x = f.x - 150; P.y = f.y + 40;
  G.arena = { type: 'duel', id, x: f.x, y: f.y, r: 270, t: 0 }; const e = spawn({ ...f, r: 26 * f.spec.size }, f.x + 90, f.y, { duel: id, cd: 1.2 }); G.arena.boss = e; UI.banner(f.name, f.title.replace(/^the /, 'The ')); Sound.skill();
}
function startKing() { G.en = []; G.shots = []; G.zones = []; G.arena = { type: 'king', x: COURT.x, y: COURT.y, r: COURT.r, t: 0, phase: 1 }; G.arena.boss = spawn(KING, COURT.x, COURT.y - 130, { boss: 'king', arena: true, cd: 1.6 }); bark(G.arena.boss, 'So. A bird without a mask.', 3); UI.banner('The Hollow King', 'End the long silence'); Sound.boom(); }
function kingPhase(e) {
  const A = G.arena, k = e.hp / e.max, want = k < .33 ? 3 : k < .67 ? 2 : 1; if (!A || want <= A.phase) return; A.phase = want;
  e.st = 'chase'; e.cd = 1; e.calm = 1.1; e.z = 0; e.mi = 0; shake(18); Sound.boom(); ringFx(e.x, e.y, 300, '#e8b84a', .6); e.spd += 20;
  e.moves = want === 2 ? ['summon', 'rain', 'ring', 'leap', 'fan'] : ['spin', 'blink', 'rain', 'charge', 'summon', 'fan'];
  bark(e, want === 2 ? 'I gave them peace! They never had to choose!' : 'Why do they follow YOU? You are so small!', 3.4);
  G.drops.push({ x: A.x, y: A.y + 120, vx: 0, vy: 0, kind: 'heart', t: 0 });
}
function updateArena(dt) {
  const A = G.arena; if (!A) return; A.t += dt;
  const d = Math.hypot(P.x - A.x, P.y - A.y), m = A.r - P.r; if (d > m) { P.x = A.x + (P.x - A.x) / d * m; P.y = A.y + (P.y - A.y) / d * m; }
  if (A.type === 'duel') { if (A.boss.dead) { G.arena = null; clearFight(); duelWon(A.id, A.boss); } return; }
  if (A.type === 'king') { if (A.boss.dead) { G.arena = null; clearFight(); ending(A.boss); } return; }
  if (G.en.some(e => e.arena)) return;
  if ((A.wait -= dt) > 0) return;
  const c = CAMPS[A.id];
  if (A.wave < c.waves.length) { c.waves[A.wave].forEach((k, i, a) => { const q = i / a.length * TAU + A.wave; spawn(E[k], A.x + Math.cos(q) * 230, A.y + Math.sin(q) * 230, { arena: true, angry: true, tm: .7 + i * .12 }); }); A.wave++; A.wait = .9; Sound.boom(); }
  else if (!A.boss) { A.boss = spawn({ ...c.boss, byeText: c.bye }, A.x, A.y - 60, { boss: 'captain', arena: true, cd: 1.5, calm: 1.2 }); bark(A.boss, c.hail, 3.6); UI.banner(c.boss.name, `Captain of ${c.name}`); shake(12); Sound.boom(); A.wait = .3; }
  else { S.seals.push(A.id); G.arena = null; clearFight(); P.hp = maxHp(); Sound.friend(); UI.banner('Seal broken', `${c.boss.name} is free. ${S.seals.length} of 4 seals`); checkGate(); save(); }
}
function clearFight() { G.shots = []; G.zones = []; for (const e of G.en) if (e.arena || e.minion) { e.dead = true; puff(e.x, e.y); } G.en = G.en.filter(e => !e.dead); }
