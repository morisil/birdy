// Input, the main loop and start-up for the 3D edition.
const Input = {
  keys: new Set(), mouseAim: false, mx: 0, my: 0, wx: 0, wy: 0, held: false, stick: null, sx: 0, sy: 0,
  move() { const k = this.keys, h = (a, b) => k.has(a) || k.has(b) ? 1 : 0; let x = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft') + this.sx, y = h('KeyS', 'ArrowDown') - h('KeyW', 'ArrowUp') + this.sy; const d = Math.max(1, Math.hypot(x, y)), c = Math.cos(View.yaw), s = Math.sin(View.yaw); x /= d; y /= d; return { x: x * c + y * s, y: y * c - x * s }; }, // relative to the camera,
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
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  Sound.start(); if (e.pointerType === 'mouse') { if (UI.talk) UI.advance(); Input.mouseAim = true; Input.mx = e.clientX; Input.my = e.clientY; toWorld(); if (e.button === 2) { if (G.mode === 'play') dash(); } else Input.held = true; return; }
  document.body.classList.add('touch'); if (UI.talk) { UI.advance(); return; }
  if (Input.stick != null) { Input.turnId = e.pointerId; Input.turnX = e.clientX; } else { Input.stick = e.pointerId; Input.ox = e.clientX; Input.oy = e.clientY; canvas.setPointerCapture(e.pointerId); const s = $('#stick'); s.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; }
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { Input.mx = e.clientX; Input.my = e.clientY; return; }
  if (e.pointerId === Input.turnId) { View.yaw -= (e.clientX - Input.turnX) * .008; Input.turnX = e.clientX; } // a second finger turns the camera
  if (e.pointerId === Input.stick) { let x = (e.clientX - Input.ox) / 48, y = (e.clientY - Input.oy) / 48; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } Input.sx = x; Input.sy = y; $('#stick i').style.transform = `translate(${x * 34}px,${y * 34}px)`; }
});
const lift = e => { if (e.pointerId === Input.turnId) Input.turnId = null; if (e.pointerType === 'mouse') Input.held = false; if (e.pointerId === Input.stick) { Input.stick = null; Input.sx = Input.sy = 0; $('#stick').style.display = 'none'; $('#stick i').style.transform = ''; } };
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
const RAY = new T.Raycaster(), PLANE = new T.Plane(new T.Vector3(0, 1, 0)), HITP = new T.Vector3();
function toWorld() { RAY.setFromCamera({ x: Input.mx / VW * 2 - 1, y: 1 - Input.my / VH * 2 }, View.camera); PLANE.constant = -y3(P.x, P.y) - .5; if (RAY.ray.intersectPlane(PLANE, HITP)) { Input.wx = HITP.x / U; Input.wy = HITP.z / U; } }
canvas.addEventListener('wheel', e => { e.preventDefault(); View.zoom = clamp(View.zoom * Math.exp(e.deltaY * .0012), .62, 1.4); }, { passive: false });

function toTitle() { G.mode = 'title'; G.arena = null; G.en = []; G.shots = []; G.zones = []; World.packs.forEach(k => { k.live = false; k.wait = 3; }); $('#hud').hidden = true; $('#title').hidden = false; const has = S.intro; $('#bPlay').textContent = has ? 'Continue' : 'Play'; $('#bNew').hidden = !has; $('#bPlay').focus(); }
async function play() {
  Sound.start(); $('#title').hidden = true; $('#hud').hidden = false; document.activeElement.blur(); Object.assign(P, { x: HUB.x, y: HUB.y + 90, hp: maxHp(), bond: 60, ward: 0, inv: 0, cds: {}, head: -.6 }); View.yaw = 0; lostTrail.length = 0; G.mate = null; bellGame = null; UI.refresh(); checkGate(); G.mode = 'play';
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
    P.bond = Math.min(maxBond(), P.bond + dt * 1.6); View.yaw += ((Input.keys.has('KeyR') ? 1 : 0) - (Input.keys.has('KeyQ') ? 1 : 0)) * dt * 2.2;
    if (P.dash > 0) { P.x += Math.cos(P.da) * 700 * dt; P.y += Math.sin(P.da) * 700 * dt; if (Math.random() < .6) G.parts.push({ x: P.x, y: P.y, z: 28, vx: 0, vy: 0, vz: 0, r: 12, t: .28, max: .28, col: '#ffc93f', g: 0 }); }
    else { const v = 245 * (P.atk > 0 ? .45 : 1); P.x += m.x * v * dt; P.y += m.y * v * dt; }
    P.x += P.kx * dt; P.y += P.ky * dt; const f = Math.max(0, 1 - dt * 9); P.kx *= f; P.ky *= f;
    P.run = lerp(P.run, Math.hypot(m.x, m.y), Math.min(1, dt * 14)); if (P.atk > 0) P.head = P.aim; else if (P.dash > 0) P.head = P.da; else if (Math.hypot(m.x, m.y) > .1) P.head = Math.atan2(m.y, m.x);
    if (Input.held || Input.tHeld || Input.keys.has('KeyJ')) attack();
    collide(P, P.r); updateFight(dt); if (G.mode === 'play') updateArena(dt); if (G.mode === 'play') { updateQuests(dt); updateMate(dt); }
    for (const d of G.drops) { d.t += dt; const q = dist(d, P); d.vx *= 1 - dt * 4; d.vy *= 1 - dt * 4; if (d.t > .45 && (q < 170 || d.t > 1.6 && q < 500) && !(d.kind === 'heart' && P.hp >= maxHp())) { const a = angTo(d, P); d.vx = Math.cos(a) * 460; d.vy = Math.sin(a) * 460; } d.x += d.vx * dt; d.y += d.vy * dt; if (d.t > .4 && q < 30) { if (d.kind === 'heart') { if (P.hp >= maxHp()) continue; P.hp++; num(P.x, P.y, 90, '+1 heart', '#ff9db0'); } else S.embers += d.v; d.got = true; Sound.coin(); } }
    G.drops = G.drops.filter(d => !d.got && d.t < 40); G.near = interactable();
    const r = regionAt(P.x, P.y); if (r !== G.region) { if (G.region && !G.arena) UI.banner(REGION[r].name, r === 'court' && !gateOpen() ? 'The thorns are awake' : ''); G.region = r; }
  }
}
function fx(dt) {
  G.shake = Math.max(0, G.shake - dt * 34);
  for (const p of G.parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= p.g * dt; const f = 1 - dt * 2.6; p.vx *= f; p.vy *= f; if (p.z < 3 && p.vz < 0) { p.z = 3; p.vz *= -.45; } } for (const r of G.rings) r.t -= dt; G.rings = G.rings.filter(r => r.t > 0); G.parts = G.parts.filter(p => p.t > 0);
  for (const n of G.nums) { n.t -= dt; n.z += 60 * dt; } G.nums = G.nums.filter(n => n.t > 0); for (const t of G.trail) t.t -= dt; G.trail = G.trail.filter(t => t.t > 0);
  for (const g of G.ghosts) { g.t -= dt; if (g.wait > 0) g.wait -= dt; else { g.x += g.vx * dt; g.y += g.vy * dt; } if (g.say && (g.say.t -= dt) < 0) g.say = null; } G.ghosts = G.ghosts.filter(g => g.t > 0);
  for (const m of lostTrail) if (m.say && (m.say.t -= dt) < 0) m.say = null;
}


function drawMini() {
  const c = $('#mini').getContext('2d'), s = 1 / 15; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(World.mini, 0, 0); c.lineWidth = 3; c.strokeStyle = INK; const dot = (o, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(o.x * s, o.y * s, r, 0, TAU); c.stroke(); c.fill(); };
  for (const [id, k] of Object.entries(CAMPS)) { dot(k, 11, S.seals.includes(id) ? '#7fd6b4' : '#e8433f'); } dot(COURT, 13, S.won ? '#7fd6b4' : '#e8b84a'); dot(HUB, 8, '#ff8a3c'); for (const id in FRIENDS) if (!isFriend(id)) dot(FRIENDS[id], 7, '#ffd166'); for (const o of objectives()) if (o.at) { c.strokeStyle = '#fff'; c.beginPath(); c.arc(o.at.x * s, o.at.y * s, 15 + Math.sin(G.t * 5) * 2, 0, TAU); c.stroke(); c.strokeStyle = INK; break; } dot(P, 9, '#fff'); c.fillStyle = '#fff'; c.save(); c.translate(P.x * s, P.y * s); c.rotate(-View.yaw); c.beginPath(); c.moveTo(-8, -13); c.lineTo(0, -25); c.lineTo(8, -13); c.closePath(); c.stroke(); c.fill(); c.restore(); // which way the camera looks
}

let last = 0, frame = 0;
function loop(now) { const ms = now - last, dt = Math.min(.04, ms / 1000 || 0); last = now; update(dt); sync(dt); render(ms); if (G.mode !== 'title') { UI.frame(); if (frame++ % 6 === 0) drawMini(); } requestAnimationFrame(loop); }
function placeProps() { // hearth fixtures that also block movement
  World.solids.push({ x: 2640, y: 1560, r: 86 }, { x: HUB.x - 330, y: HUB.y - 40, r: 62 }, { x: HUB.x, y: HUB.y, r: 56, low: true }); for (const [x, y] of [[2205, 1720], [2600, 1735], [2120, 1985], [2690, 1880]]) World.solids.push({ x, y, r: 12, low: true }); for (const b of BELLS) for (const k of [-26, 26]) World.solids.push({ x: b.x + k, y: b.y, r: 9, low: true });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) World.small.push({ x: GARDEN.x - 98 + i * 39, y: GARDEN.y - 66 + j * 42, s: 'carrot', k: 1 });
}
function boot(data) {
  load(data && data.v ? data : null); if (document.body.classList.contains('touch')) World.detail = .5; buildWorld(); placeProps();
  try { openView(); } catch (e) { console.error(e); $('#title p').textContent = 'This edition needs WebGL, and the browser could not start it. Try another browser, or turn on hardware acceleration.'; $('#bPlay').hidden = true; return; }
  addEventListener('resize', resize); View.snap = true; checkGate(); toTitle(); requestAnimationFrame(loop); setInterval(() => { if (G.mode === 'play') save(); }, 15000);
}
{ const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => S); if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data); }
