// Input, the main loop and drawing the world.
const cv = $('#view'), ctx = cv.getContext('2d'), lightCv = document.createElement('canvas'), lc = lightCv.getContext('2d');
let VW = 0, VH = 0, zoom = 1, dpr = 1, amb = [178, 160, 200];
function resize() { VW = innerWidth; VH = innerHeight; dpr = Math.min(devicePixelRatio || 1, VW * VH > 1.6e6 ? 1.25 : 2); cv.width = VW * dpr; cv.height = VH * dpr; lightCv.width = Math.ceil(VW / 6); lightCv.height = Math.ceil(VH / 6); }
addEventListener('resize', resize);

const Input = {
  keys: new Set(), mouseAim: false, mx: 0, my: 0, wx: 0, wy: 0, held: false, stick: null, sx: 0, sy: 0,
  move() { const k = this.keys, h = (a, b) => k.has(a) || k.has(b) ? 1 : 0; let x = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft') + this.sx, y = h('KeyS', 'ArrowDown') - h('KeyW', 'ArrowUp') + this.sy; const d = Math.hypot(x, y); return d > 1 ? { x: x / d, y: y / d } : { x, y }; },
};
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code, go = c === 'Space' || c === 'Enter' || c === 'KeyE';
  if (UI.talk) {
    const bs = [...document.querySelectorAll('#talk .opts button')]; if (e.repeat) { if (go) e.preventDefault(); return; }
    if (!bs.length) { if (go) { e.preventDefault(); UI.advance(); } return; }
    const i = Math.max(0, bs.indexOf(document.activeElement)), n = +e.key;
    if (n >= 1 && n <= bs.length) UI.choose(n - 1); else if (/Arrow(Right|Down)|KeyD|KeyS/.test(c)) bs[(i + 1) % bs.length].focus(); else if (/Arrow(Left|Up)|KeyA|KeyW/.test(c)) bs[(i + bs.length - 1) % bs.length].focus(); else if (go) UI.choose(i); else return;
    e.preventDefault(); return;
  }
  if (G.mode === 'menu') { if (c === 'Escape' || c === 'KeyB') UI.close(); return; }
  if (G.mode !== 'play') return;
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault();
  Input.keys.add(c); if (e.repeat) return;
  if (c === 'KeyJ') Input.mouseAim = false; if (c === 'Space' || c === 'ShiftLeft') dash(); if (c === 'KeyE' || c === 'Enter') use();
  if (/^Digit[1-4]$/.test(c)) cast(+c[5] - 1); if (c === 'KeyB' || c === 'Tab') { Input.keys.clear(); UI.book(); } if (c === 'Escape') { Input.keys.clear(); UI.pause(); } if (c === 'KeyM') mute();
});
addEventListener('keyup', e => Input.keys.delete(e.code));
addEventListener('blur', () => { Input.keys.clear(); Input.held = false; if (G.mode === 'play') UI.pause(); });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  Sound.start(); if (e.pointerType === 'mouse') { if (UI.talk) UI.advance(); Input.mouseAim = true; Input.mx = e.clientX; Input.my = e.clientY; toWorld(); if (e.button === 2) { if (G.mode === 'play') dash(); } else Input.held = true; return; }
  document.body.classList.add('touch'); if (UI.talk) { UI.advance(); return; }
  if (Input.stick == null) { Input.stick = e.pointerId; Input.ox = e.clientX; Input.oy = e.clientY; cv.setPointerCapture(e.pointerId); const s = $('#stick'); s.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; }
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { Input.mx = e.clientX; Input.my = e.clientY; return; }
  if (e.pointerId === Input.stick) { let x = (e.clientX - Input.ox) / 48, y = (e.clientY - Input.oy) / 48; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } Input.sx = x; Input.sy = y; $('#stick i').style.transform = `translate(${x * 34}px,${y * 34}px)`; }
});
const lift = e => { if (e.pointerType === 'mouse') Input.held = false; if (e.pointerId === Input.stick) { Input.stick = null; Input.sx = Input.sy = 0; $('#stick').style.display = 'none'; $('#stick i').style.transform = ''; } };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
$('#tHit').onpointerdown = e => { e.preventDefault(); Input.mouseAim = false; Input.tHeld = true; }; for (const k of ['pointerup', 'pointercancel', 'pointerleave']) $('#tHit').addEventListener(k, () => { Input.tHeld = false; });
$('#tDash').onpointerdown = e => { e.preventDefault(); if (G.mode === 'play') dash(); };
$('#prompt').onclick = () => use(); $('#talk').onclick = () => UI.advance();
$('#bBook').onclick = () => UI.book(); $('#bPause').onclick = () => UI.pause(); $('#bSound').onclick = mute;
document.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => UI.close(); });
$('#bQuit').onclick = () => { save(); UI.close(); toTitle(); };
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
function mute() { const m = Sound.toggle(); $('#bSound').textContent = m ? 'Sound off' : 'Sound on'; $('#bSound').blur(); }
function use() { if (G.mode === 'play' && G.near) { Input.keys.clear(); Input.held = false; const n = G.near; G.near = null; n.go(); } }
function toWorld() { Input.wx = (Input.mx - VW / 2) / zoom + G.cam.x; Input.wy = (Input.my - VH / 2) / zoom + G.cam.y; }

function toTitle() { G.mode = 'title'; G.arena = null; G.en = []; G.shots = []; G.zones = []; World.packs.forEach(k => { k.live = false; k.wait = 3; }); $('#hud').hidden = true; $('#title').hidden = false; const has = S.intro; $('#bPlay').textContent = has ? 'Continue' : 'Play'; $('#bNew').hidden = !has; $('#bPlay').focus(); }
async function play() {
  Sound.start(); $('#title').hidden = true; $('#hud').hidden = false; document.activeElement.blur(); Object.assign(P, { x: HUB.x, y: HUB.y + 90, hp: maxHp(), bond: 60, ward: 0, inv: 0, cds: {} }); G.cam.x = P.x; G.cam.y = P.y; lostTrail.length = 0; G.mate = null; bellGame = null; UI.refresh(); checkGate(); G.mode = 'play';
  if (!S.intro) { S.intro = true; save(); G.mode = 'dialog'; await say(null, ['You wake beside a fire that somebody kept burning for you.', 'A bone mask lies next to you, cracked down the middle. It never did fit over your beak.']); UI.endTalk(); G.mode = 'play'; UI.banner('Hearth Grove', 'A rabbit is waving at you'); }
}
let armed = false;
$('#bPlay').onclick = play;
$('#bNew').onclick = e => { if (!armed) { armed = true; e.target.textContent = 'Erase this save?'; return; } armed = false; try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } S = NEW_SAVE(); e.target.textContent = 'Start over'; World.thorns.forEach(t => { if (t.open) { t.open = false; World.solids.push(t); } }); G.fawn = null; play(); };

// ---------- update ----------
function update(dt) {
  G.t += dt; Sound.intensity = G.mode === 'play' && (G.arena || G.en.some(e => e.angry && dist(e, P) < 420)) ? 1 : 0; Sound.music();
  UI.tickTalk(dt, G.t); fx(dt);
  if (G.stop > 0) { G.stop -= dt; return; }
  if (G.mode === 'play') {
    S.time += dt; toWorld(); const m = Input.move(); if (Input.sx || Input.sy) Input.mouseAim = false;
    for (const k of ['dash', 'dashCd', 'inv', 'atk', 'atkCd', 'comboT', 'flash']) P[k] = Math.max(0, P[k] - dt); for (const k in P.cds) P.cds[k] = Math.max(0, P.cds[k] - dt); if ((P.wardT -= dt) < 0) P.ward = 0; if (P.swing && (P.swing.t -= dt) <= 0) P.swing = null;
    P.bond = Math.min(maxBond(), P.bond + dt * 1.6);
    if (P.dash > 0) { P.x += Math.cos(P.da) * 700 * dt; P.y += Math.sin(P.da) * 700 * dt; if (Math.random() < .6) G.parts.push({ x: P.x, y: P.y - 12, vx: 0, vy: 0, r: 10, t: .25, max: .25, col: '#ffc93f' }); }
    else { const v = 245 * (P.atk > 0 ? .45 : 1); P.x += m.x * v * dt; P.y += m.y * v * dt; }
    P.x += P.kx * dt; P.y += P.ky * dt; const f = Math.max(0, 1 - dt * 9); P.kx *= f; P.ky *= f;
    P.run = lerp(P.run, Math.hypot(m.x, m.y), Math.min(1, dt * 14)); if (Math.abs(m.x) > .1 && P.atk <= 0) P.face = m.x < 0 ? -1 : 1;
    if (Input.held || Input.tHeld || Input.keys.has('KeyJ')) attack();
    collide(P, P.r); updateFight(dt); if (G.mode === 'play') updateArena(dt); if (G.mode === 'play') { updateQuests(dt); updateMate(dt); }
    for (const d of G.drops) { d.t += dt; const q = dist(d, P); d.vx *= 1 - dt * 4; d.vy *= 1 - dt * 4; if (d.t > .45 && (q < 170 || d.t > 1.6 && q < 500) && !(d.kind === 'heart' && P.hp >= maxHp())) { const a = angTo(d, P); d.vx = Math.cos(a) * 460; d.vy = Math.sin(a) * 460; } d.x += d.vx * dt; d.y += d.vy * dt; if (d.t > .4 && q < 30) { if (d.kind === 'heart') { if (P.hp >= maxHp()) continue; P.hp++; num(P.x, P.y - 80, '+1 heart', '#ff9db0'); } else S.embers += d.v; d.got = true; Sound.coin(); } }
    G.drops = G.drops.filter(d => !d.got && d.t < 40); G.near = interactable();
    const r = regionAt(P.x, P.y); if (r !== G.region) { if (G.region && !G.arena) UI.banner(REGION[r].name, r === 'court' && !gateOpen() ? 'The thorns are awake' : ''); G.region = r; }
  }
  if (G.mode === 'title') { const a = G.t * .06; G.cam.x = HUB.x - (VW > 720 ? 190 : 0) + Math.sin(a) * 14; G.cam.y = HUB.y + (VW > 720 ? -10 : 130) + Math.cos(a) * 9; }
  else { let tx = P.x, ty = P.y - 20; if (G.arena) { tx = lerp(tx, G.arena.x, .32); ty = lerp(ty, G.arena.y, .32); } if (G.mode === 'dialog') ty += 70; const k = Math.min(1, dt * 6); G.cam.x += (tx - G.cam.x) * k; G.cam.y += (ty - G.cam.y) * k; }
}
function fx(dt) {
  G.shake = Math.max(0, G.shake - dt * 34);
  for (const p of G.parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += p.g * dt; else { p.vx *= 1 - dt * 3; p.vy *= 1 - dt * 3; } } G.parts = G.parts.filter(p => p.t > 0);
  for (const n of G.nums) { n.t -= dt; n.y -= 46 * dt; } G.nums = G.nums.filter(n => n.t > 0); for (const t of G.trail) t.t -= dt; G.trail = G.trail.filter(t => t.t > 0);
  for (const g of G.ghosts) { g.t -= dt; if (g.wait > 0) g.wait -= dt; else { g.x += g.vx * dt; g.y += g.vy * dt; } if (g.say && (g.say.t -= dt) < 0) g.say = null; } G.ghosts = G.ghosts.filter(g => g.t > 0);
  for (const m of lostTrail) if (m.say && (m.say.t -= dt) < 0) m.say = null;
}

// ---------- draw ----------
let PROP;
function makeProps() {
  PROP = {
    cottage: sprite(260, 280, 130, 256, c => {
      groundShadow(c, 96); shape(c, '#f3e2cf', c => { c.moveTo(-72, -112); c.quadraticCurveTo(-86, -40, -74, 0); c.quadraticCurveTo(0, 12, 74, 0); c.quadraticCurveTo(86, -40, 72, -112); }, { lw: 5, shade: 16 });
      shape(c, '#e8433f', c => { c.moveTo(-116, -98); c.bezierCurveTo(-96, -250, 96, -250, 116, -98); c.quadraticCurveTo(0, -136, -116, -98); }, { lw: 5, shade: 18 }); for (const [x, y, r] of [[-52, -160, 15], [2, -192, 18], [58, -152, 13], [12, -146, 9]]) shape(c, '#fff4e4', oval(x, y, r, r * .8), { lw: 0 });
      shape(c, '#8a4f46', c => { c.moveTo(-20, 5); c.lineTo(-20, -44); c.quadraticCurveTo(2, -76, 24, -44); c.lineTo(24, 5); c.closePath(); }, { lw: 4, shade: 6 }); shape(c, '#ffd166', oval(15, -22, 3.4, 3.4), { lw: 2 }); for (const x of [-48, 51]) { shape(c, '#ffd166', oval(x, -62, 15, 17), { lw: 4 }); line(c, INK, 3, c => { c.moveTo(x, -78); c.lineTo(x, -46); c.moveTo(x - 14, -62); c.lineTo(x + 14, -62); }); }
    }),
    shrine: sprite(170, 200, 85, 180, c => {
      groundShadow(c, 62); shape(c, '#7d728f', c => c.roundRect(-58, -26, 116, 32, 9), { lw: 4, shade: 6 }); shape(c, '#978cab', c => c.roundRect(-42, -50, 84, 28, 7), { lw: 4, shade: 6 }); c.save(); c.translate(0, -48); critter(c, { kind: 'bird', body: '#a9a0bb', belly: '#c3bbd1', dark: '#8a8099', beak: '#c3bbd1', wing: '#978cab' }, { t: .2, blink: true, scale: 1.05 }); c.restore();
    }),
    carrot: sprite(30, 40, 15, 30, c => { shape(c, '#ff8a3c', oval(0, -2, 7, 6), { lw: 2.6 }); for (const a of [-.5, 0, .5]) { c.save(); c.translate(0, -7); c.rotate(a); shape(c, '#6fc36a', oval(0, -9, 3.4, 10), { lw: 2 }); c.restore(); } }),
  };
  World.props.push({ x: 2420, y: 2280, s: PROP.cottage, k: 1, f: 1, tree: true }, { x: HUB.x - 330, y: HUB.y - 40, s: PROP.shrine, k: 1, f: 1 }); World.solids.push({ x: 2420, y: 2262, r: 72 }, { x: HUB.x - 330, y: HUB.y - 52, r: 44 }, { x: HUB.x, y: HUB.y, r: 38, low: true });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) World.small.push({ x: GARDEN.x - 98 + i * 39, y: GARDEN.y - 66 + j * 42, s: PROP.carrot, k: 1, f: 1 });
}
function shadow(x, y, r, z = 0) { ctx.fillStyle = 'rgba(25,5,40,.34)'; ctx.beginPath(); ctx.ellipse(x - 3, y + 1, r * (1 - z / 400), r * .38 * (1 - z / 400), 0, 0, TAU); ctx.fill(); }
function at(x, y, spec, o) { ctx.save(); ctx.translate(x, y); critter(ctx, spec, o); ctx.restore(); }
function bubble(x, y, text) {
  ctx.font = '700 17px "Alegreya Sans", sans-serif'; const words = text.split(' '), rows = ['']; for (const w of words) { const l = rows[rows.length - 1]; if (l && ctx.measureText(l + ' ' + w).width > 210) rows.push(w); else rows[rows.length - 1] = l ? l + ' ' + w : w; }
  const w = Math.max(...rows.map(r => ctx.measureText(r).width)) + 22, h = rows.length * 19 + 12; y = Math.max(y, G.cam.y - VH / 2 / zoom + (G.arena && G.arena.boss && VW > 720 ? 92 : 16) / zoom + h); ctx.fillStyle = '#f7efe2'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h, w, h, 11); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 6, y - 2); ctx.lineTo(x + 1, y + 10); ctx.lineTo(x + 8, y - 2); ctx.stroke(); ctx.fill(); ctx.beginPath(); ctx.roundRect(x - w / 2, y - h, w, h, 11); ctx.fill(); ctx.fillStyle = INK; ctx.textAlign = 'center'; rows.forEach((r, i) => ctx.fillText(r, x, y - h + 20 + i * 19));
}
function flame(x, y, k, t) { for (const [col, s] of [['#e8433f', 1], ['#ff8a3c', .74], ['#ffe08a', .44]]) { const w = Math.sin(t * 9 + s * 5) * 6 * k; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 25 * k * s, y); ctx.bezierCurveTo(x - 34 * k * s, y - 34 * k * s, x - 6 * k * s + w, y - 42 * k * s, x + w, y - 82 * k * s); ctx.bezierCurveTo(x + 12 * k * s + w, y - 46 * k * s, x + 34 * k * s, y - 32 * k * s, x + 25 * k * s, y); ctx.quadraticCurveTo(x, y + 9 * k * s, x - 25 * k * s, y); ctx.fill(); } }
function mark(x, y, t, col = '#ffd166') { const b = Math.sin(t * 4) * 4; ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x - 5, y - 24 + b, 10, 19, 5); ctx.stroke(); ctx.fill(); ctx.beginPath(); ctx.arc(x, y + 4 + b, 5, 0, TAU); ctx.stroke(); ctx.fill(); }

function draw() {
  const title = G.mode === 'title', t = G.t; zoom = clamp(Math.sqrt(VW * VH / (1240 * 740)), .52, 1.7) * (title ? 1.42 : 1);
  const hw = VW / 2 / zoom, hh = VH / 2 / zoom; if (hw * 2 < W) G.cam.x = clamp(G.cam.x, hw, W - hw); if (hh * 2 < H) G.cam.y = clamp(G.cam.y, hh, H - hh);
  const sx = (Math.random() - .5) * G.shake, sy = (Math.random() - .5) * G.shake, cx = G.cam.x + sx, cy = G.cam.y + sy, k = dpr * zoom;
  ctx.setTransform(k, 0, 0, k, cv.width / 2 - cx * k, cv.height / 2 - cy * k); ctx.imageSmoothingQuality = 'medium';
  const x0 = cx - hw, y0 = cy - hh, sw = hw * 2, sh = hh * 2, seen = (o, m) => o.x > x0 - m && o.x < x0 + sw + m && o.y > y0 - m && o.y < y0 + sh + m;
  ctx.drawImage(World.ground, x0 / 2, y0 / 2, sw / 2, sh / 2, x0, y0, sw, sh);
  for (const s of World.small) if (seen(s, 40)) stamp(ctx, s.s, s.x, s.y, s.k, s.f);
  const lights = [[HUB.x, HUB.y - 20, 430 + Math.sin(t * 8) * 10, '#ffb45e'], [HUB.x - 330, HUB.y - 90, 170, '#ff9a5e'], [2420, 2220, 190, '#ffc870']]; if (!title) lights.push([P.x, P.y - 20, 270, '#ffe2b0']);
  // danger zones and aim lines
  for (const z of G.zones) { const p = 1 - z.t / z.max; ctx.fillStyle = 'rgba(232,40,60,.24)'; ctx.strokeStyle = '#ff4a5a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(232,40,60,.4)'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * clamp(p, 0, 1), 0, TAU); ctx.fill(); lights.push([z.x, z.y, z.r * 1.4, '#ff4a5a']); }
  for (const e of G.en) if (e.st === 'wind' && e.mv.line) { const p = 1 - e.tm / e.wmax, w = e.mv.thin ? 10 : e.r * 1.7; ctx.save(); ctx.translate(e.x, e.y - 6); ctx.rotate(e.dir); ctx.fillStyle = 'rgba(232,40,60,.22)'; ctx.fillRect(0, -w / 2, e.mv.line, w); ctx.fillStyle = 'rgba(255,74,90,.5)'; ctx.fillRect(0, -w / 2, e.mv.line * p, w); ctx.restore(); }

  // everything with a standing height, sorted by its feet
  const list = [], push = (y, fn) => list.push([y, fn]);
  for (const p of World.props) if (seen(p, 260)) push(p.y, () => { const cover = p.tree && !title && P.y < p.y && P.y > p.y - 190 && Math.abs(P.x - p.x) < 82; p.a = lerp(p.a === undefined ? 1 : p.a, cover ? .42 : 1, .15); ctx.globalAlpha = p.a; stamp(ctx, p.s, p.x, p.y, p.k, p.f); ctx.globalAlpha = 1; });
  for (const p of World.thorns) { p.k2 = lerp(p.k2 === undefined ? 1 : p.k2, p.open ? 0 : 1, .04); if (p.k2 > .05) push(p.y, () => stamp(ctx, p.s, p.x, p.y, p.k * p.k2, p.f)); }
  push(HUB.y + 6, () => { for (const a of [.4, -.4, 1.5]) { ctx.save(); ctx.translate(HUB.x, HUB.y); ctx.rotate(a); ctx.fillStyle = '#7a4a4a'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(-40, -8, 80, 16, 8); ctx.fill(); ctx.stroke(); ctx.restore(); } flame(HUB.x, HUB.y, 1.25, t); });
  for (const id in FRIENDS) {
    const f = FRIENDS[id], fr = title || isFriend(id); if (!title && (S.mate === id || G.arena && G.arena.id === id && G.arena.type === 'duel')) continue; let q = npcPos(id); if (title) { const i = Object.keys(FRIENDS).indexOf(id), a = -2.95 + i / 8 * 2.75; q = { x: HUB.x + Math.cos(a) * 205, y: HUB.y + Math.sin(a) * 150 + 20 }; } if (!seen(q, 140)) continue;
    push(q.y, () => { shadow(q.x, q.y, 25 * f.spec.size); at(q.x, q.y, f.spec, { t: t + q.x, face: fr ? (q.x > HUB.x ? -1 : 1) : f.face || (P.x < q.x ? -1 : 1), blink: (t + q.x) % 3.7 < .13, mood: fr && (t + q.x * 1.3) % 9 < 4 ? 'happy' : null }); });
    if (!fr) { lights.push([q.x, q.y - 30, 190, '#ffe2b0']); if (seen(q, 0) && G.mode === 'play') { const qq = Q(id), ready = qq && (id === 'clover' ? qq.n >= 4 : id === 'bramble' ? qq.got.length >= 5 : id === 'pip' ? qq.got.length >= 3 : false); if (!qq || ready || id === 'otto') overlay.push(() => mark(q.x, q.y - 118 * f.spec.size, t, ready ? '#7fd6b4' : '#ffd166')); } }
  }
  if (S.won && G.fawn === undefined || S.fawn) { const q = { x: HUB.x - 60, y: HUB.y + 150 }; if (!title) push(q.y, () => { shadow(q.x, q.y, 22); at(q.x, q.y, FAWN, { t, mood: 'happy' }); }); } else if (G.fawn) push(G.fawn.y, () => { shadow(G.fawn.x, G.fawn.y, 22); at(G.fawn.x, G.fawn.y, FAWN, { t, face: -1 }); });
  const b = Q('bramble'); if (b && !isFriend('bramble')) GLOWCAPS.forEach((g, i) => { if (!b.got.includes(i) && seen(g, 60)) { push(g.y, () => stamp(ctx, SPR.small.glow[1], g.x, g.y, 1.9 + Math.sin(t * 3) * .1)); lights.push([g.x, g.y - 15, 150, '#7ff5e4']); glows.push([g.x, g.y - 18, 60, '#7ff5e4']); } });
  const pq = Q('pip'); LOST.forEach((m, i) => { if (!isFriend('pip') && !(pq && pq.got.includes(i)) && seen(m, 60)) { push(m.y, () => { shadow(m.x, m.y, 13); at(m.x + Math.sin(t * 30) * .8, m.y, { ...FRIENDS.pip.spec, wear: null, size: .5 }, { t }); }); lights.push([m.x, m.y - 15, 120, '#ffe2b0']); if (pq) overlay.push(() => mark(m.x, m.y - 62, t)); } });
  if (!isFriend('pip')) lostTrail.forEach(m => { push(m.y, () => { shadow(m.x, m.y, 13); at(m.x, m.y, { ...FRIENDS.pip.spec, wear: null, size: .5 }, { t: t + m.x * .01, run: m.run, face: m.face }); }); if (m.say) overlay.push(() => bubble(m.x, m.y - 58, m.say.text)); });
  for (const c of BELLS) if (seen(c, 90)) { push(c.y, () => { shadow(c.x, c.y, 26); const w = Math.sin(t * 22) * c.lit * .35; ctx.lineJoin = ctx.lineCap = 'round'; for (const [col, lw] of [[INK, 13], ['#8a5a4a', 7]]) line(ctx, col, lw, k => { k.moveTo(c.x - 25, c.y); k.lineTo(c.x - 25, c.y - 82); k.lineTo(c.x + 25, c.y - 82); k.lineTo(c.x + 25, c.y); }); ctx.save(); ctx.translate(c.x, c.y - 78); ctx.rotate(w); shape(ctx, INK, oval(0, 43, 5, 5), { lw: 0 }); shape(ctx, c.lit > .15 ? '#fff' : c.col, k => { k.moveTo(-6, 4); k.bezierCurveTo(-17, 10, -13, 30, -21, 39); k.quadraticCurveTo(0, 46, 21, 39); k.bezierCurveTo(13, 30, 17, 10, 6, 4); k.closePath(); }, { shade: 4 }); ctx.restore(); }); if (c.lit > 0) { lights.push([c.x, c.y - 50, 260 * c.lit, c.col]); glows.push([c.x, c.y - 52, 120 * c.lit, c.col]); } }
  for (const e of G.en) push(e.y, () => {
    const s = e.spec.size || 1; shadow(e.x, e.y, 25 * s, e.z); const wind = e.st === 'wind'; let o = { t: t + e.seed, run: e.run, face: e.face, mask: !e.duel, flash: e.flash > 0, squash: (e.sq || 0) + (wind ? (1 - e.tm / e.wmax) * .16 : 0), attack: e.st === 'act', mood: e.duel ? 'angry' : null, tilt: e.st === 'act' && e.mv.line && !e.mv.thin ? .3 : 0 }; if (e.st === 'spawn') ctx.globalAlpha = clamp(1 - e.tm / .55, 0, 1);
    if (e.guard) { o.squash = .28; } at(e.x + (wind && e.tm < .2 ? Math.sin(t * 60) * 2 : 0), e.y - e.z, e.spec, o); ctx.globalAlpha = 1; if (e.guard) { ctx.strokeStyle = '#d3e59a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(e.x, e.y - 36, 54, 0, TAU); ctx.stroke(); } if (e.stun > 0) for (let i = 0; i < 3; i++) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(e.x + Math.cos(t * 5 + i * 2.1) * 24 * s, e.y - 88 * s + Math.sin(t * 5 + i * 2.1) * 7, 5, 0, TAU); ctx.fill(); }
    if (!e.boss && !e.duel && e.hp < e.max) { ctx.fillStyle = INK; ctx.fillRect(e.x - 24, e.y + 9, 48, 8); ctx.fillStyle = '#e8433f'; ctx.fillRect(e.x - 22, e.y + 11, 44 * e.hp / e.max, 4); }
  });
  for (const e of G.en) { if (e.say) overlay.push(() => bubble(e.x, e.y - 98 * (e.spec.size || 1) - e.z - (e.spec.hat || e.spec.kind === 'deer' ? 26 : 0), e.say.text)); if (e.boss) lights.push([e.x, e.y - 50, 300, '#ff6a6a']); }
  for (const g of G.ghosts) { push(g.y, () => { ctx.globalAlpha = g.spirit ? Math.min(.85, g.t * 2) : Math.min(1, g.t * 1.6); at(g.x, g.y - (g.spirit ? (1 - g.t / g.max) * 16 : 0), g.spec, { t, run: g.wait > 0 || g.spirit ? 0 : 1, face: g.face || (g.vx < 0 ? -1 : 1), mood: 'happy', attack: g.spirit }); ctx.globalAlpha = 1; }); if (g.say) overlay.push(() => bubble(g.x, g.y - 96 * (g.spec.size || 1), g.say.text)); if (g.spirit) glows.push([g.x, g.y - 30, 90, '#7fd6b4']); }
  if (G.mate && !title) { const m = G.mate; push(m.y, () => { shadow(m.x, m.y, 22 * m.spec.size); at(m.x, m.y, m.spec, { t, run: m.run, face: m.face, attack: m.atk > 0, tilt: m.atk > 0 ? .25 : 0, blink: t % 4.1 < .13 }); }); if (m.say) overlay.push(() => bubble(m.x, m.y - 104 * m.spec.size, m.say.text)); }
  if (title) push(HUB.y + 118, () => { shadow(HUB.x + 20, HUB.y + 118, 24); at(HUB.x + 20, HUB.y + 118, { ...BIRDY, size: 1 }, { t, blink: t % 3.2 < .13 }); });
  else push(P.y, () => { shadow(P.x, P.y, 19); if (P.inv > 0 && P.dash <= 0 && Math.sin(t * 40) > .3 && G.mode === 'play') ctx.globalAlpha = .45; at(P.x, P.y, BIRDY, { t, run: P.run, face: P.face, flash: P.flash > 0, attack: P.atk > 0, tilt: P.dash > 0 ? .5 : P.atk > 0 ? .2 : 0, squash: P.dash > 0 ? .14 : 0, blink: t % 3.2 < .12 }); ctx.globalAlpha = 1; if (P.ward > 0) for (let i = 0; i < P.ward; i++) { const a = t * 2 + i / 3 * TAU; ctx.fillStyle = '#8fbf6a'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(P.x + Math.cos(a) * 42, P.y - 26 + Math.sin(a) * 18, 13, 16, 0, 0, TAU); ctx.fill(); ctx.stroke(); } });
  for (const d of G.drops) push(d.y, () => { const y = d.y - 9 - Math.abs(Math.sin(d.t * 5)) * 7; ctx.lineJoin = 'round'; if (d.kind === 'heart') shape(ctx, '#e8433f', c => { c.moveTo(d.x, y + 11); c.bezierCurveTo(d.x - 22, y - 5, d.x - 9, y - 19, d.x, y - 7); c.bezierCurveTo(d.x + 9, y - 19, d.x + 22, y - 5, d.x, y + 11); }); else shape(ctx, '#ffb02e', c => { c.moveTo(d.x, y - 10); c.quadraticCurveTo(d.x + 10, y + 1, d.x, y + 7); c.quadraticCurveTo(d.x - 10, y + 1, d.x, y - 10); }, { lw: 2.4 }); });
  if (G.arena) { const A = G.arena, n = Math.round(A.r / 11), kk = Math.min(1, A.t * 3) * .62; if (A.type !== 'duel') for (let i = 0; i < n; i++) { const a = i / n * TAU, x = A.x + Math.cos(a) * (A.r + 14), y = A.y + Math.sin(a) * (A.r + 14); if (seen({ x, y }, 80)) push(y, () => stamp(ctx, SPR.thorn[i % 3], x, y, kk, i % 2 ? 1 : -1)); } else { ctx.strokeStyle = '#fff4e4'; ctx.lineWidth = 7; ctx.setLineDash([30, 20]); ctx.lineDashOffset = -t * 40; ctx.beginPath(); ctx.arc(A.x, A.y, A.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } }
  list.sort((a, b) => a[0] - b[0]); for (const [, fn] of list) fn();

  // blade sweep, shots, sparks
  if (P.swing && !title) { const s = P.swing, p = 1 - s.t / .17, dir = s.i % 2 ? -1 : 1, a1 = s.a - 1.25 * dir, a2 = lerp(a1, s.a + 1.35 * dir, Math.min(1, p * 1.5)); ctx.save(); ctx.translate(P.x, P.y - 20); ctx.globalAlpha = Math.min(1, s.t * 14); for (const [col, o, w] of [[INK, 0, 27], [s.i === 2 ? '#ffd166' : '#fff4e4', 0, 19], ['#fff', 5, 6]]) { ctx.strokeStyle = col; ctx.lineWidth = w * (.5 + p * .5); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, s.R * .74 + o, a1, a2, dir < 0); ctx.stroke(); } ctx.restore(); }
  for (const q of G.trail) { ctx.strokeStyle = `rgba(185,138,240,${q.t * 2})`; ctx.lineWidth = 16 * q.t * 2.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(q.x1, q.y1); ctx.lineTo(q.x2, q.y2); ctx.stroke(); }
  for (const s of G.shots) {
    const a = Math.atan2(s.vy, s.vx); ctx.save(); ctx.translate(s.x, s.y - 8);
    if (s.kind === 'mouse') { ctx.translate(0, 14); critter(ctx, { ...FRIENDS.pip.spec, size: .6 }, { t: t + s.oy, run: 1, face: s.vx < 0 ? -1 : 1, mood: 'angry' }); }
    else if (s.kind === 'wave') { ctx.rotate(a); ctx.globalAlpha = Math.min(1, s.t * 4); shape(ctx, '#3a9fc4', c => { c.moveTo(-34, -78); c.quadraticCurveTo(52, -48, 46, 0); c.quadraticCurveTo(52, 48, -34, 78); c.quadraticCurveTo(12, 0, -34, -78); }, { lw: 4 }); shape(ctx, '#d6f6ff', c => { c.moveTo(-8, -62); c.quadraticCurveTo(46, -38, 42, 0); c.quadraticCurveTo(46, 38, -8, 62); c.quadraticCurveTo(28, 0, -8, -62); }, { lw: 0 }); }
    else if (s.kind === 'quill') { ctx.rotate(a); shape(ctx, '#fbe6cb', poly(-17, -4, 18, 0, -17, 4), { lw: 3 }); }
    else { shape(ctx, s.col, oval(0, 0, s.r, s.r), { lw: 3.4 }); shape(ctx, '#fff4e4', oval(s.r * .2, -s.r * .2, s.r * .42, s.r * .42), { lw: 0 }); glows.push([s.x, s.y - 8, s.r * 3, s.col]); lights.push([s.x, s.y, 85, s.col]); }
    ctx.restore();
  }
  for (const p of G.parts) { const q = p.t / p.max; if (p.ring) { ctx.globalAlpha = q; ctx.strokeStyle = p.col; ctx.lineWidth = 12 * q; ctx.beginPath(); ctx.arc(p.x, p.y, p.ring * (1.1 - q * .7), 0, TAU); ctx.stroke(); } else { ctx.globalAlpha = Math.min(1, q * 2); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (.4 + q * .6), 0, TAU); ctx.fill(); } } ctx.globalAlpha = 1;
  // drifting motes
  const reg = REGION[regionAt(G.cam.x, G.cam.y)]; ctx.fillStyle = reg.mote; for (let i = 0; i < 34; i++) { const x = x0 + (((i * 197.3 + t * (14 + i % 7 * 5) - x0) % sw) + sw) % sw, y = y0 + (((i * 131.7 + t * (i % 2 ? 22 : -16) - y0) % sh) + sh) % sh; ctx.globalAlpha = .3 + .4 * Math.abs(Math.sin(t + i)); ctx.beginPath(); ctx.arc(x + Math.sin(t + i) * 14, y, 1.6 + i % 3, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;

  // light: multiply a small, soft light map over the scene
  for (let i = 0; i < 3; i++) amb[i] = lerp(amb[i], reg.amb[i] * (G.slow > 0 ? .8 : 1), .03); const lk = lightCv.width / sw; lc.setTransform(1, 0, 0, 1, 0, 0); lc.globalCompositeOperation = 'source-over'; lc.globalAlpha = 1; lc.fillStyle = `rgb(${amb.map(Math.round)})`; lc.fillRect(0, 0, lightCv.width, lightCv.height); lc.globalCompositeOperation = 'lighter'; lc.setTransform(lk, 0, 0, lk, -x0 * lk, -y0 * lk); lc.globalAlpha = .55; for (const [x, y, r, c] of lights) if (seen({ x, y }, r)) glow(lc, x, y, r, c);
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(lightCv, x0, y0, sw, sh); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .45; glow(ctx, HUB.x, HUB.y - 36, 130 + Math.sin(t * 9) * 7, '#ff8a3c'); for (const g of glows) glow(ctx, ...g); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; glows.length = 0;
  const vg = ctx.createRadialGradient(cx, cy, Math.min(hw, hh) * .8, cx, cy, Math.hypot(hw, hh)); vg.addColorStop(0, 'rgba(35,10,50,0)'); vg.addColorStop(1, 'rgba(35,10,50,.62)'); ctx.fillStyle = vg; ctx.fillRect(x0, y0, sw, sh);

  for (const fn of overlay) fn(); overlay.length = 0; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; for (const n of G.nums) { ctx.font = `800 ${23 * n.k}px "Alegreya Sans", sans-serif`; ctx.globalAlpha = Math.min(1, n.t * 3); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.strokeText(n.text, n.x, n.y); ctx.fillStyle = n.col; ctx.fillText(n.text, n.x, n.y); } ctx.globalAlpha = 1;
  if (G.mode === 'play' && !G.arena) { const o = objectives().find(o => o.at); if (o && dist(P, o.at) > 260) { const a = angTo(P, o.at); ctx.save(); ctx.translate(P.x + Math.cos(a) * 84, P.y - 24 + Math.sin(a) * 84); ctx.rotate(a); shape(ctx, '#ffd166', poly(-9, -11, 14, 0, -9, 11, -4, 0), { lw: 3 }); ctx.restore(); } }
}
const overlay = [], glows = [];
function drawMini() {
  const c = $('#mini').getContext('2d'), s = 1 / 15; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(World.mini, 0, 0); c.lineWidth = 3; c.strokeStyle = INK; const dot = (o, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(o.x * s, o.y * s, r, 0, TAU); c.stroke(); c.fill(); };
  for (const [id, k] of Object.entries(CAMPS)) { dot(k, 11, S.seals.includes(id) ? '#7fd6b4' : '#e8433f'); } dot(COURT, 13, S.won ? '#7fd6b4' : '#e8b84a'); dot(HUB, 8, '#ff8a3c'); for (const id in FRIENDS) if (!isFriend(id)) dot(FRIENDS[id], 7, '#ffd166'); for (const o of objectives()) if (o.at) { c.strokeStyle = '#fff'; c.beginPath(); c.arc(o.at.x * s, o.at.y * s, 15 + Math.sin(G.t * 5) * 2, 0, TAU); c.stroke(); c.strokeStyle = INK; break; } dot(P, 9, '#fff');
}

let last = 0, frame = 0;
function loop(now) { const dt = Math.min(.04, (now - last) / 1000 || 0); last = now; update(dt); draw(); if (G.mode !== 'title') { UI.frame(); if (frame++ % 6 === 0) drawMini(); } requestAnimationFrame(loop); }
function boot(data) { load(data && data.v ? data : null); resize(); buildSprites(); buildWorld(); makeProps(); checkGate(); toTitle(); requestAnimationFrame(loop); setInterval(() => { if (G.mode === 'play') save(); }, 15000); }
{ const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => S); if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data); }
