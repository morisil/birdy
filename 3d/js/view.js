// Turns the game state into the 3D scene every frame, and runs the camera.
const View = { yaw: 0, zoom: 1, cam: { yaw: 0, pitch: .85, d: 20, x: HUB.x * U, y: 0, z: HUB.y * U }, kept: new Map(), frame: 0, glows: [], lamps: [], amb: [178, 160, 200], dpr: 1, slowFrames: 0 };
const canvas = $('#view'), over = $('#over'), ctx = over.getContext('2d');
let VW = 1, VH = 1;
const V3 = new T.Vector3(), COL = new T.Color(), DUM = new T.Object3D();

function openView() {
  const r = View.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }), sc = View.scene = new T.Scene(), touch = document.body.classList.contains('touch');
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; sc.fog = new T.Fog('#3a6670', 26, 62); View.camera = new T.PerspectiveCamera(38, 1, .3, 160);
  const sun = View.sun = new T.DirectionalLight('#fff', 2.6); sun.castShadow = true; sun.shadow.mapSize.setScalar(touch ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 70 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; sun.shadow.radius = 2.5;
  View.hemi = new T.HemisphereLight('#fff', '#6a4a80', 1.6); sc.add(sun, sun.target, View.hemi);
  const lamp = (c, d) => { const l = new T.PointLight(c, 0, d, 1.4); sc.add(l); return l; }; View.fire = lamp('#ff9a4a', 15); View.own = lamp('#ffd9a0', 8); View.pool = [lamp('#fff', 8), lamp('#fff', 8), lamp('#fff', 8)];
  // sky, moon and stars: seen when the camera drops low
  View.sky = new T.Mesh(new T.SphereGeometry(120, 24, 14), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: new T.Color() } }, vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'uniform vec3 a; varying float h; void main(){ gl_FragColor = vec4(mix(a, vec3(.09,.05,.17), smoothstep(-.02,.42,h)), 1.); }' })); sc.add(View.sky);
  const R = seeded(3), st = []; for (let i = 0; i < 260; i++) { const a = R() * TAU, e = .12 + R() * 1.2; st.push(Math.cos(a) * Math.cos(e) * 110, Math.sin(e) * 110, Math.sin(a) * Math.cos(e) * 110); } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(st, 3)); View.stars = new T.Points(sg, new T.PointsMaterial({ color: '#fff4e4', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: .8 })); sc.add(View.stars);
  const moon = View.moon = new T.Mesh(new T.CircleGeometry(7, 40), new T.MeshBasicMaterial({ color: '#fff4d6', fog: false })); moon.position.set(-34, 40, -90); sc.add(moon);
  buildScenery(sc);
  // pooled effects
  const g = document.createElement('canvas'); g.width = g.height = 64; const gc = g.getContext('2d'), gr = gc.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.42)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gc.fillStyle = gr; gc.fillRect(0, 0, 64, 64); const gt = new T.CanvasTexture(g);
  View.halo = Array.from({ length: 46 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: gt, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.visible = false; sc.add(s); return s; });
  View.sparks = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ fog: false }), 500); View.sparks.frustumCulled = false; View.sparks.setColorAt(0, COL); sc.add(View.sparks);
  View.dashes = new T.InstancedMesh(new T.BoxGeometry(.62, .1, .16), new T.MeshBasicMaterial({ color: '#fff4e4' }), 44); View.dashes.frustumCulled = false; View.dashes.visible = false; sc.add(View.dashes);
  const mg = new T.BufferGeometry(); mg.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(210), 3)); View.motes = new T.Points(mg, new T.PointsMaterial({ map: gt, size: .3, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); View.motes.frustumCulled = false; sc.add(View.motes);
  const tear = lathe([[.1, -4], [22, 4], [25, 20], [14, 48], [5, 70], [.1, 86]], 12); View.flames = [['#e8433f', 1.25], ['#ff8a3c', .95], ['#ffe08a', .6]].map(([c, k], i) => { const m = new T.Mesh(tear, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: i === 2 ? 1 : .86, depthWrite: i === 2, fog: false })); m.renderOrder = 2 + i; m.userData.k = k; sc.add(m); return m; });
  View.swing = decal(3); View.swing.renderOrder = 6; sc.add(View.swing); View.decals = []; resize();
}
// Flat shapes that follow the ground. mode 0: danger circle, 1: aim lane, 2: shock ring, 3: blade sweep
function decal(mode) {
  const g = mode === 1 ? new T.PlaneGeometry(1, 1, 16, 3) : new T.RingGeometry(.0001, 1, 40, mode === 3 ? 2 : 5); g.userData.flat = g.attributes.position.array.slice();
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { p: { value: 0 }, c: { value: new T.Color() }, a: { value: new T.Vector2() }, o: { value: 1 } },
    vertexShader: 'attribute vec2 q; varying vec2 v; void main(){ v = q; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float p, o; uniform vec3 c; uniform vec2 a; varying vec2 v; void main(){ float r = length(v), al = 0.; vec3 k = c;
      ${mode === 0 ? 'al = r > .94 ? .95 : r < p ? .55 : .26;' : mode === 1 ? 'float e = abs(v.y); al = (e > .43 || v.x > .485 ) ? .8 : (v.x + .5 < p ? .58 : .24);' : mode === 2 ? 'float w = abs(r - p); al = smoothstep(.16 * o + .01, 0., w) * o;' : 'float an = atan(v.y, v.x) - a.x; an = mod(an * a.y + 12.566370, 6.2831853); float s = an / max(p, .01); if (s > 1. || r < .42 + .4 * (1. - s)) discard; al = o * (.25 + .75 * s); k = r > .9 || r < .47 + .4 * (1. - s) ? vec3(.137,.07,.168) : mix(c, vec3(1.), step(.7, r) * step(r, .8));'}
      gl_FragColor = vec4(k, al); }` }));
  g.setAttribute('q', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); const f = g.userData.flat; for (let i = 0; i < g.attributes.position.count; i++) g.attributes.q.setXY(i, f[i * 3], f[i * 3 + 1]);
  m.frustumCulled = false; m.renderOrder = 1; return m;
}
function lay(m, x, y, sx, sy, a, lift = 2.4) { // drape a decal over the ground
  const f = m.geometry.userData.flat, p = m.geometry.attributes.position, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < p.count; i++) { const u = f[i * 3] * sx, v = f[i * 3 + 1] * sy, X = x + u * c - v * s, Y = y + u * s + v * c; p.setXYZ(i, X * U, y3(X, Y) + lift * U, Y * U); } p.needsUpdate = true;
}
function resize() { VW = innerWidth; VH = innerHeight; const cap = document.body.classList.contains('touch') ? 1.5 : 2; View.dpr = Math.min(devicePixelRatio || 1, cap, Math.max(1, Math.sqrt(4.4e6 / (VW * VH)))) * (View.cut || 1); View.r.setPixelRatio(View.dpr); View.r.setSize(VW, VH, false); View.camera.aspect = VW / VH; const d = Math.min(devicePixelRatio || 1, 2); over.width = VW * d; over.height = VH * d; ctx.setTransform(d, 0, 0, d, 0, 0); }

// Objects that live as long as something in the game state does. key: any object or string.
function keep(key, make, update) { let k = View.kept.get(key); if (!k) { k = make(); View.scene.add(k.root || k); View.kept.set(key, k); } k.seenAt = View.frame; update(k); return k; }
function sweep() { for (const [key, k] of View.kept) if (k.seenAt !== View.frame) { if (k.free) k.free(); else { k.removeFromParent(); if (k.userData.own) k.traverse(o => { if (o.material) o.material.dispose(); }); } View.kept.delete(key); } }
const actor = (key, spec, masked, o) => keep(key, () => new Critter(spec, masked), m => m.pose(o));
const halo = (x, y, z, r, c, a = .5) => View.glows.push([x * U, y3(x, y) + z * U, y * U, r * U, c, a]);
const lampAt = (x, y, z, c, i) => View.lamps.push({ x, y, z, c, i, d: Math.hypot(x - P.x, y - P.y) });
const orb = (c, r, o = {}) => () => { const g = new T.Group(), m = new T.Mesh(SPL, new T.MeshBasicMaterial({ color: c, fog: false, ...o })); g.add(m); m.scale.setScalar(r * U); if (!o.transparent) { const e = new T.Mesh(SPL, new T.MeshBasicMaterial({ color: INK, side: T.BackSide })); e.scale.setScalar((r + 3) * U); g.add(e); } g.userData.own = true; return g; };
const moving = (o, fall) => { const q = o._p || (o._p = { x: o.x, y: o.y, a: fall }), dx = o.x - q.x, dy = o.y - q.y; if (dx * dx + dy * dy > .6) q.a = Math.atan2(dy, dx); q.x = o.x; q.y = o.y; return q.a; };
const near3 = (o, m) => Math.hypot(o.x - G.cam.x, o.y - G.cam.y) < m;

let waveGeo, heartGeo, emberGeo;
function sync(dt) {
  const t = G.t, title = G.mode === 'title', sc = View.scene; View.frame++; View.glows.length = View.lamps.length = 0; SHARED.uTime.value = t; const say = [];
  // --- cast ---
  const ids = Object.keys(FRIENDS);
  for (const id of ids) {
    const f = FRIENDS[id], fr = title || isFriend(id); if (!title && (S.mate === id || G.arena && G.arena.id === id && G.arena.type === 'duel')) continue; const q = title ? titleSpot(ids.indexOf(id)) : npcPos(id); if (!near3(q, 1700)) continue;
    const talking = G.focus === id, home = Math.atan2(HUB.y - q.y, HUB.x - q.x), see = !title && dist(P, q) < 330;
    actor(id, f.spec, false, { t, x: q.x, y: q.y, heading: see ? angTo(q, P) : fr ? home : Math.PI / 2, dt, blink: (t + q.x) % 3.7 < .13, talk: talking && UI.talk && UI.talk.n < UI.talk.text.length, mood: UI.talk && talking ? UI.talk.mood : fr && (t + q.x * 1.3) % 9 < 4 ? 'happy' : null });
    if (!fr && G.mode === 'play') { const qq = Q(id), ready = qq && (id === 'clover' ? qq.n >= 4 : id === 'bramble' ? qq.got.length >= 5 : id === 'pip' ? qq.got.length >= 3 : false); if (!qq || ready || id === 'otto') say.push(['mark', q.x, q.y, 128 * f.spec.size, ready ? '#7fd6b4' : '#ffd166']); }
  }
  if (S.fawn && !title) { const q = { x: HUB.x - 40, y: HUB.y + 190 }; actor('fawn', FAWN, false, { t, ...q, heading: angTo(q, HUB), dt, mood: 'happy' }); } else if (G.fawn) actor('fawn', FAWN, false, { t, ...G.fawn, heading: angTo(G.fawn, P), dt, talk: UI.talk && UI.talk.n < UI.talk.text.length, blink: t % 3.1 < .12 });
  for (const e of G.en) {
    const s = e.spec.size || 1, wind = e.st === 'wind', act = e.st === 'act', lane = e.mv && e.mv.line, idle = moving(e, Math.PI / 2), aimed = e.angry || e.arena || e.duel; if (!near3(e, 1700)) continue;
    actor(e, e.spec, !e.duel, { t, x: e.x + (wind && e.tm < .2 ? Math.sin(t * 60) * 2.5 : 0), y: e.y, z: e.z, heading: (wind || act) && lane ? e.dir : aimed ? angTo(e, P) : idle, run: act && lane && !e.mv.thin ? 1 : e.run, attack: act ? clamp(e.tm / e.mv.act, .01, 1) : 0, squash: (e.sq || 0) + (wind ? (1 - e.tm / e.wmax) * .2 : 0) + (e.guard ? .25 : 0), tilt: act && lane && !e.mv.thin ? .5 : wind && lane ? -.22 : 0, flash: e.flash > 0, alpha: e.st === 'spawn' ? clamp(1 - e.tm / .55, .05, 1) : 1, mood: e.duel ? 'angry' : null, dt });
    if (e.guard) keep('g' + e.seed, orb('#d3e59a', 1, { transparent: true, opacity: .34, depthWrite: false }), g => { place(g, e.x, e.y, 38 * s); g.scale.setScalar(58 * s); });
    if (e.stun > 0) for (let i = 0; i < 3; i++) keep('st' + e.seed + i, orb('#ffd166', 4), g => place(g, e.x + Math.cos(t * 5 + i * 2.1) * 26 * s, e.y + Math.sin(t * 5 + i * 2.1) * 26 * s, 92 * s));
    if (e.boss) lampAt(e.x, e.y, 90, '#ff5a5a', 14); if (e.say) say.push(['say', e.x, e.y, (e.spec.hat || e.spec.kind === 'deer' ? 118 : 94) * s + e.z, e.say.text]); if (!e.boss && !e.duel && e.hp < e.max) say.push(['hp', e.x, e.y, -6, e.hp / e.max]);
  }
  for (const g of G.ghosts) { const go = g.wait > 0 || g.spirit ? 0 : 1; actor(g, g.spec, false, { t, x: g.x, y: g.y, z: g.spirit ? (1 - g.t / g.max) * 24 : 0, heading: g.spirit ? g.head : go ? Math.atan2(g.vy, g.vx) : angTo(g, P), run: go, dt, mood: 'happy', attack: g.spirit ? clamp(g.t / g.max, .01, 1) : 0, alpha: g.spirit ? Math.min(.8, g.t * 2) : Math.min(1, g.t * 1.6) }); if (g.say) say.push(['say', g.x, g.y, 104 * (g.spec.size || 1), g.say.text]); if (g.spirit) halo(g.x, g.y, 40, 110, '#7fd6b4', .5); }
  if (G.mate && !title) { const m = G.mate, a = moving(m, 0); actor('mate' + m.id, m.spec, false, { t, x: m.x, y: m.y, heading: m.atk > 0 || m.run < .1 ? angTo(m, nearest(P, 380) || P) : a, run: m.run, attack: m.atk > 0 ? m.atk / .2 : 0, dt, blink: t % 4.1 < .13, talk: G.focus === m.id && UI.talk && UI.talk.n < UI.talk.text.length }); if (m.say) say.push(['say', m.x, m.y, 104 * m.spec.size, m.say.text]); }
  const kid = { ...FRIENDS.pip.spec, wear: null, size: .5 }, pq = Q('pip'); LOST.forEach((m, i) => { if (!isFriend('pip') && !(pq && pq.got.includes(i)) && near3(m, 1500)) { actor('kid' + i, kid, false, { t, x: m.x + Math.sin(t * 34) * .9, y: m.y, heading: Math.PI / 2, dt }); if (pq) say.push(['mark', m.x, m.y, 70, '#ffd166']); lampAt(m.x, m.y, 30, '#ffe2b0', 5); } });
  if (!isFriend('pip')) lostTrail.forEach((m, i) => { actor('trail' + i, kid, false, { t, x: m.x, y: m.y, heading: moving(m, 0), run: m.run, dt }); if (m.say) say.push(['say', m.x, m.y, 62, m.say.text]); });
  if (title) actor('birdy', BLADED, false, { t, x: HUB.x + 128 * Math.sin(TITLE_YAW + .5), y: HUB.y + 128 * Math.cos(TITLE_YAW + .5), heading: Math.PI / 2 - TITLE_YAW + .25, dt, blink: t % 3.2 < .13 });
  else { const inv = P.inv > 0 && P.dash <= 0 && G.mode === 'play'; actor('birdy', BLADED, false, { t, x: P.x, y: P.y, heading: G.mode === 'dialog' && G.focus && spotOf(G.focus) ? angTo(P, spotOf(G.focus)) : P.head, run: P.dash > 0 ? 1 : G.mode === 'play' ? P.run : 0, rest: G.mode === 'dialog', dt, attack: P.atk > 0 ? P.atk / .16 : 0, tilt: P.dash > 0 ? .8 : 0, squash: P.dash > 0 ? -.12 : 0, flash: P.flash > 0 || inv && Math.sin(t * 40) > .55, blink: t % 3.2 < .12 }); for (let i = 0; i < P.ward; i++) { const a = t * 2.4 + i / 3 * TAU; keep('ward' + i, orb('#8fbf6a', 15), g => { place(g, P.x + Math.cos(a) * 46, P.y + Math.sin(a) * 46, 32); g.rotation.y = -a; g.scale.set(.45, 1.1, 1); }); } }
  // --- telegraphs, sweeps and rings ---
  const flat = (k, mode, x, y, sx, sy, a, p, c, o = 1) => keep(k, () => { const m = decal(mode); m.userData.own = true; return m; }, m => { lay(m, x, y, sx, sy, a); m.material.uniforms.p.value = p; m.material.uniforms.o.value = o; m.material.uniforms.c.value.set(c).convertLinearToSRGB(); });
  for (const z of G.zones) if (z.foe) { flat(z, 0, z.x, z.y, z.r, z.r, 0, clamp(1 - z.t / z.max, 0, 1), '#ff3c50'); lampAt(z.x, z.y, 30, '#ff4a5a', 6); }
  for (const e of G.en) if (e.st === 'wind' && e.mv.line) { const L = e.mv.line; flat('l' + e.seed, 1, e.x + Math.cos(e.dir) * L / 2, e.y + Math.sin(e.dir) * L / 2, L, e.mv.thin ? 14 : e.r * 1.9, e.dir, 1 - e.tm / e.wmax, '#ff3c50'); }
  for (const r of G.rings) { const q = r.t / r.max; flat(r, 2, r.x, r.y, r.r * 1.15, r.r * 1.15, 0, (1 - q) * .86, r.col, q); }
  const w = View.swing, s = title ? null : P.swing; w.visible = !!s; if (s) { const q = 1 - s.t / .17, dir = s.i % 2 ? -1 : 1; lay(w, P.x, P.y, s.R * 1.06, s.R * 1.06, 0, 26); const u = w.material.uniforms; u.a.value.set(s.a - 1.3 * dir, dir); u.p.value = Math.min(1, q * 1.6) * 2.6; u.o.value = Math.min(1, s.t * 12); u.c.value.set(s.i === 2 ? '#ffd166' : '#fff4e4').convertLinearToSRGB(); }
  for (const q of G.trail) keep(q, () => { const m = new T.Mesh(BOX, new T.MeshBasicMaterial({ color: '#b98af0', transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.userData.own = true; return m; }, m => { const a = Math.atan2(q.y2 - q.y1, q.x2 - q.x1), l = Math.hypot(q.x2 - q.x1, q.y2 - q.y1); place(m, (q.x1 + q.x2) / 2, (q.y1 + q.y2) / 2, 30); m.rotation.y = -a; m.scale.set(l * U, 34 * q.t * 2 * U, 10 * q.t * U); m.material.opacity = q.t * 2; });
  // --- shots and pickups ---
  for (const s of G.shots) {
    const a = Math.atan2(s.vy, s.vx);
    if (s.kind === 'mouse') actor(s, { ...FRIENDS.pip.spec, size: .62 }, false, { t: t + (s.oy || 0), x: s.x, y: s.y, heading: a, run: 1, mood: 'angry', dt });
    else if (s.kind === 'wave') { waveGeo = waveGeo || new Build().add(lathe([[60, -6], [82, 16], [84, 40], [66, 60], [46, 58], [60, 46], [60, 26], [46, -6]], 26, -1.15, 2.3), '', { p: [0, 0, -40], tint: v => v.y > 50 ? '#e8fbff' : v.y > 28 ? '#5cc0dd' : '#2f8fb8' }).done(); keep(s, () => { const g = new T.Group(), m = toon(); m.side = T.DoubleSide; g.add(new T.Mesh(waveGeo, m), new T.Mesh(waveGeo, inkMat(2.6))); g.userData.own = true; return g; }, g => { place(g, s.x, s.y); g.rotation.y = Math.PI / 2 - a; g.scale.setScalar(U * Math.min(1, s.t * 5) * Math.min(1, (s.max - s.t) * 9 + .3)); }); if (Math.random() < .7) G.parts.push({ x: s.x + rand(-50, 50), y: s.y + rand(-50, 50), z: 50, vx: s.vx * .5, vy: s.vy * .5, vz: 90, r: 6, t: .4, max: .4, col: pick(['#e8fbff', '#5cc0dd']), g: 500 }); }
    else if (s.kind === 'quill') keep(s, () => { const g = new T.Group(), m = new T.Mesh(CONE, new T.MeshBasicMaterial({ color: '#fbe6cb' })), e = new T.Mesh(CONE, new T.MeshBasicMaterial({ color: INK, side: T.BackSide })); m.scale.set(.1, .9, .1); e.scale.set(.19, 1.05, .19); for (const k of [m, e]) k.rotation.x = Math.PI / 2; g.add(m, e); g.userData.own = true; return g; }, g => { place(g, s.x, s.y, 26); g.rotation.y = Math.PI / 2 - a; });
    else { keep(s, orb(s.col, s.r), g => { place(g, s.x, s.y, 26); g.scale.setScalar(1 + Math.sin(t * 18) * .08); }); halo(s.x, s.y, 26, s.r * 4.2, s.col, .8); lampAt(s.x, s.y, 26, s.col, 5); }
  }
  heartGeo = heartGeo || new Build().add(SPL, '#ff4b52', { p: [-6, 5, 0], s: [8, 8, 5.4], r: [0, 0, .5] }).add(SPL, '#ff4b52', { p: [6, 5, 0], s: [8, 8, 5.4], r: [0, 0, -.5] }).add(CONE, '#ff4b52', { p: [0, -6, 0], s: [11.5, 17, 5], r: [Math.PI, 0, 0] }).done(); emberGeo = emberGeo || new Build().add(lathe([[.1, -8], [7.4, -2], [5.4, 5], [.1, 14]], 10), '#ffb02e', { glow: 1.7 }).done();
  for (const d of G.drops) if (near3(d, 1200)) { keep(d, () => { const h = d.kind === 'heart' ? heartGeo : emberGeo, g = new T.Group(); g.add(new T.Mesh(h, DROPS[0]), new T.Mesh(h, DROPS[1])); g.scale.setScalar(U); return g; }, g => { place(g, d.x, d.y, 16 + Math.abs(Math.sin(d.t * 5)) * 9); g.rotation.y = t * 2.4; }); halo(d.x, d.y, 20, 34, d.kind === 'heart' ? '#ff6a70' : '#ffb02e', .35); }
  const b = Q('bramble'); if (b && !isFriend('bramble')) GLOWCAPS.forEach((c, i) => { if (!b.got.includes(i) && near3(c, 1500)) { keep('cap' + i, () => solo('cap-teal'), g => { place(g, c.x, c.y); g.scale.setScalar(U * (2.2 + Math.sin(t * 3) * .12)); }); halo(c.x, c.y, 34, 105, '#7ff5e4', .65); lampAt(c.x, c.y, 50, '#7ff5e4', 9); } });
  // --- fixtures ---
  for (const { b, g } of Props.bells) { g.rotation.z = Math.sin(t * 22) * b.lit * .5; if (b.lit > 0) { halo(b.x, b.y, 56, 150 * b.lit, b.col, .8); lampAt(b.x, b.y, 60, b.col, 20 * b.lit); } }
  for (const p of Props.gate) { p.k = lerp(p.k, p.t.open ? 0 : 1, 1 - Math.exp(-dt * 2.4)); p.g.visible = p.k > .03; p.g.scale.setScalar(1.15 * U * p.k); place(p.g, p.t.x, p.t.y); }
  const A = G.arena, wall = A && A.type !== 'duel', n = wall ? Math.min(Props.barrier.length, Math.round(A.r / 9)) : 0; Props.barrier.forEach((g, i) => { g.visible = i < n; if (i < n) { const a = i / n * TAU; place(g, A.x + Math.cos(a) * (A.r + 16), A.y + Math.sin(a) * (A.r + 16)); g.scale.setScalar(U * .68 * clamp(A.t * 3 - (i % 5) * .15, .01, 1)); } });
  View.dashes.visible = !!A && !wall; if (A && !wall) { for (let i = 0; i < 44; i++) { const a = i / 44 * TAU + t * .12; place(DUM, A.x + Math.cos(a) * A.r, A.y + Math.sin(a) * A.r, 4); DUM.rotation.set(0, Math.PI / 2 - a, 0); DUM.scale.setScalar(1); DUM.updateMatrix(); View.dashes.setMatrixAt(i, DUM.matrix); } View.dashes.instanceMatrix.needsUpdate = true; }
  View.flames.forEach((m, i) => { place(m, HUB.x, HUB.y, 12); const k = m.userData.k * U; m.scale.set(k * (1 + Math.sin(t * 11 + i) * .07), k * (1.02 + Math.sin(t * 8.3 + i * 2) * .13), k * (1 + Math.cos(t * 9 + i) * .07)); m.rotation.set(Math.sin(t * 5 + i) * .07, t * 1.2 + i, Math.cos(t * 6 + i) * .08); });
  if (Math.random() < dt * 9 && G.parts.length < 460) G.parts.push({ x: HUB.x + rand(-14, 14), y: HUB.y + rand(-14, 14), z: 60, vx: rand(-14, 14), vy: rand(-14, 14), vz: rand(50, 100), r: 2.6, t: 1.6, max: 1.6, col: '#ffb45e', g: -10 });
  halo(HUB.x, HUB.y, 46, 210 + Math.sin(t * 9) * 10, '#ff8a3c', .32); for (const [x, y, z] of Props.flames) halo(x, y, z, 70, '#ffc870', .5); halo(HUB.x - 330, HUB.y - 40, 60, 120, '#ff9a5e', .28);
  // --- pooled instances ---
  let i = 0; for (const p of G.parts) { const q = p.t / p.max, r = p.r * (.35 + q * .65) * U; DUM.position.set(p.x * U, y3(p.x, p.y) + Math.max(2, p.z) * U, p.y * U); DUM.rotation.set(0, 0, 0); DUM.scale.setScalar(r); DUM.updateMatrix(); View.sparks.setMatrixAt(i, DUM.matrix); View.sparks.setColorAt(i, COL.set(p.col)); if (++i >= 500) break; } View.sparks.count = i; View.sparks.instanceMatrix.needsUpdate = true; View.sparks.instanceColor.needsUpdate = true;
  View.halo.forEach((h, k) => { const g = View.glows[k]; h.visible = !!g; if (g) { h.position.set(g[0], g[1], g[2]); h.scale.setScalar(g[3] * 2); h.material.color.set(g[4]); h.material.opacity = g[5]; } });
  View.lamps.sort((a, b) => a.d - b.d); View.pool.forEach((l, k) => { const g = View.lamps[k]; l.intensity = g ? g.i : 0; if (g) { l.position.set(g.x * U, y3(g.x, g.y) + (g.z + 20) * U, g.y * U); l.color.set(g.c); } });
  sweep(); camera(dt); light(dt); overlay(say);
}
const BLADED = { ...BIRDY, blade: true }, DROPS = [toon(), inkMat(2)];
const TITLE_YAW = .62, titleSpot = i => { const a = -Math.PI / 2 - TITLE_YAW + ((i + (i > 3 ? 1 : 0)) / 9 - .47) * Math.PI * 1.04; return { x: HUB.x + Math.cos(a) * 205, y: HUB.y + Math.sin(a) * 205 }; };
const spotOf = id => id === 'fawn' ? G.fawn : G.mate && G.mate.id === id ? G.mate : FRIENDS[id] ? npcPos(id) : null;

// Pick the over-the-shoulder angle with the fewest trees and walls in the way, preferring a small turn.
function clearShot(x, y, a, d) {
  let best = View.yaw, score = 1e9; for (const o of [2.2, -2.2, 1.7, -1.7, 2.7, -2.7]) { const q = a + o, ex = x + Math.cos(q) * d, ey = y + Math.sin(q) * d, yaw = Math.PI / 2 - q; let s = Math.abs(Math.atan2(Math.sin(yaw - View.yaw), Math.cos(yaw - View.yaw))) + (Math.abs(o) === 2.2 ? 0 : .3);
    for (const w of World.solids) { if (w.r < 11 || w.low && w.r > 60) continue; const t = clamp(((w.x - x) * (ex - x) + (w.y - y) * (ey - y)) / (d * d), 0, 1.05); if (t > .12 && Math.hypot(w.x - x - (ex - x) * t, w.y - y - (ey - y) * t) < w.r + 34) s += 4; } if (s < score) { score = s; best = yaw; } }
  return best;
}
function camera(dt) {
  const c = View.cam, t = G.t, A = G.arena, wide = VW > 720, tall = clamp(VH / VW, .5, 2); let x = P.x, y = P.y, z = 26, yaw = View.yaw, pitch = .77, d = (tall > 1 ? 25 : 20.5) * View.zoom, ox = 0, oy = 0, rate = 7;
  const who = G.mode === 'dialog' && G.focus ? spotOf(G.focus) : null;
  if (G.mode === 'title') { x = HUB.x; y = HUB.y - 20; z = 40; yaw = TITLE_YAW + Math.sin(t * .11) * .1; pitch = wide ? .3 : .6; d = wide ? 11.5 : 23; ox = wide ? -.19 : 0; oy = wide ? 0 : .27; }
  else if (who) { // over-the-shoulder two-shot, from whichever side is closer to where the camera already is
    x = (P.x + who.x) / 2; y = (P.y + who.y) / 2; z = 46; d = wide ? 7.8 : 10.5; if (View.shotFor !== G.focus) { View.shotFor = G.focus; View.shot = clearShot(x, y, Math.atan2(who.y - P.y, who.x - P.x), d / U); } yaw = View.shot; pitch = .3; oy = wide ? .13 : .1; rate = 4; }
  else if (G.mode === 'dialog') { View.shotFor = null; pitch = .55; d *= .72; oy = .08; rate = 3; }
  else if (A) { x = lerp(x, A.x, .32); y = lerp(y, A.y, .32); d *= A.type === 'king' ? 1.14 : 1.02; if (A.t < 1.5) { pitch = .5; d *= .8; rate = 3; } }
  if (G.mode !== 'dialog') View.shotFor = null;
  if (dt === 0 || View.snap) { rate = 1e6; dt = .1; View.snap = false; } const k = 1 - Math.exp(-dt * rate);
  c.x = lerp(c.x, x * U, k); c.z = lerp(c.z, y * U, k); c.y = lerp(c.y, y3(x, y) + z * U, k); c.yaw = turn(c.yaw, yaw, 1 - Math.exp(-dt * Math.min(rate, 1e6) * 1.2)); c.pitch = lerp(c.pitch, pitch, k * .8 + (rate > 1e5 ? .2 : 0)); c.d = lerp(c.d, d, k * .8 + (rate > 1e5 ? .2 : 0)); c.ox = lerp(c.ox || 0, ox, k); c.oy = lerp(c.oy || 0, oy, k);
  const m = View.camera, j = G.shake * .012, h = Math.cos(c.pitch) * c.d; m.position.set(c.x + Math.sin(c.yaw) * h + rand(-j, j), c.y + Math.sin(c.pitch) * c.d + rand(-j, j), c.z + Math.cos(c.yaw) * h); const floor = y3(m.position.x / U, m.position.z / U) + .5; if (m.position.y < floor) m.position.y = floor; m.lookAt(c.x, c.y, c.z);
  m.setViewOffset(VW, VH, c.ox * VW, c.oy * VH, VW, VH); m.updateMatrixWorld(); G.cam.x = c.x / U; G.cam.y = c.z / U;
  const f = who ? { x: c.x, y: c.y, z: c.z } : title3(); V3.set(f.x, f.y, f.z).applyMatrix4(m.matrixWorldInverse); const dep = -V3.z; V3.set(f.x, f.y, f.z).project(m); SHARED.uFocus.value.set((V3.x + 1) / 2 * VW * View.dpr, (V3.y + 1) / 2 * VH * View.dpr, dep - (who ? 1.2 : 0), (G.mode === 'title' ? wide ? .001 : 1.1 : who ? .75 : .24) * Math.min(VW, VH) * View.dpr * (who ? 1 : clamp(20 / c.d, .6, 1.6)));
  View.sky.position.copy(m.position); View.stars.position.copy(m.position); View.moon.position.set(m.position.x - 34, 44, m.position.z - 92); View.moon.lookAt(m.position);
}
const title3 = () => G.mode === 'title' ? { x: HUB.x * U, y: 1.2, z: HUB.y * U } : { x: P.x * U, y: y3(P.x, P.y) + 1, z: P.y * U };
function light(dt) {
  const c = View.cam, r = REGION[regionAt(G.cam.x, G.cam.y)], k = 1 - Math.exp(-dt * 1.8), a = View.amb; for (let i = 0; i < 3; i++) a[i] = lerp(a[i], r.amb[i] * (G.slow > 0 ? .75 : 1), k);
  COL.setRGB(a[0] / 215, a[1] / 215, a[2] / 215, T.SRGBColorSpace); View.hemi.color.copy(COL); View.sun.color.copy(COL).lerp(V.warm, .45); const night = G.mode === 'title' ? .62 : 1; View.sun.intensity = 2.05 * night; View.hemi.intensity = 1.6 * night; waterMat.uniforms.uLight.value.setRGB(a[0] / 190, a[1] / 190, a[2] / 190);
  const f = View.scene.fog; f.color.lerp(COL.set(r.fog), k); f.near = c.d + 9; f.far = c.d + 48; View.sky.material.uniforms.a.value.copy(f.color).convertLinearToSRGB(); View.r.setClearColor(f.color);
  const s = 42 / View.sun.shadow.mapSize.x, x = Math.round(c.x / s) * s, z = Math.round(c.z / s) * s; View.sun.target.position.set(x, 0, z - 2); View.sun.position.set(x - 13, 27, z + 9);
  View.fire.position.set(HUB.x * U, 2.6, HUB.y * U); View.fire.intensity = 15 + Math.sin(G.t * 11) * 1.6 + Math.sin(G.t * 17) * 1.2; View.own.position.set(P.x * U, y3(P.x, P.y) + 2.6, P.y * U + .6); View.own.intensity = G.mode === 'title' ? 0 : 1.1;
  const p = View.motes.geometry.attributes.position, R = 26; View.motes.material.color.set(r.mote); for (let i = 0; i < p.count; i++) { const w = (q, o) => o + ((q - o) % R + R * 1.5) % R - R / 2; p.setXYZ(i, w(i * 7.31 + G.t * (.3 + i % 5 * .1), c.x), c.y + .3 + (i * 1.37 % 5) + Math.sin(G.t + i) * .4, w(i * 4.77 + G.t * (i % 2 ? .4 : -.3), c.z)); } p.needsUpdate = true;
}
const V = { warm: new T.Color('#fff0d2') };

// ---------- words and marks over the scene ----------
function spot2(x, y, z) { V3.set(x * U, y3(x, y) + z * U, y * U).project(View.camera); return V3.z > 1 ? null : { x: (V3.x + 1) / 2 * VW, y: (1 - V3.y) / 2 * VH }; }
function bubble(x, y, text) {
  ctx.font = '700 17px "Alegreya Sans", sans-serif'; const rows = ['']; for (const w of text.split(' ')) { const l = rows[rows.length - 1]; if (l && ctx.measureText(l + ' ' + w).width > 210) rows.push(w); else rows[rows.length - 1] = l ? l + ' ' + w : w; }
  const w = Math.max(...rows.map(r => ctx.measureText(r).width)) + 22, h = rows.length * 19 + 12; x = clamp(x, w / 2 + 8, VW - w / 2 - 8); y = Math.max(y, h + (G.arena && G.arena.boss && VW > 720 ? 92 : 14)); ctx.fillStyle = '#f7efe2'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h, w, h, 11); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 6, y - 2); ctx.lineTo(x + 1, y + 10); ctx.lineTo(x + 8, y - 2); ctx.stroke(); ctx.fill(); ctx.beginPath(); ctx.roundRect(x - w / 2, y - h, w, h, 11); ctx.fill(); ctx.fillStyle = INK; ctx.textAlign = 'center'; rows.forEach((r, i) => ctx.fillText(r, x, y - h + 20 + i * 19));
}
function mark(x, y, col) { y += Math.sin(G.t * 4) * 4; ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(x - 5, y - 24, 10, 19, 5); ctx.stroke(); ctx.fill(); ctx.beginPath(); ctx.arc(x, y + 4, 5, 0, TAU); ctx.stroke(); ctx.fill(); }
function overlay(say) {
  ctx.clearRect(0, 0, VW, VH); if (G.mode === 'title') return;
  for (const [kind, x, y, z, v] of say) { if (kind === 'say' && G.mode === 'dialog') continue; const q = spot2(x, y, z); if (!q || q.x < -80 || q.x > VW + 80 || q.y < -60 || q.y > VH + 80) continue; if (kind === 'say') bubble(q.x, q.y, v); else if (kind === 'mark') mark(q.x, q.y, v); else { ctx.fillStyle = INK; ctx.fillRect(q.x - 24, q.y + 8, 48, 8); ctx.fillStyle = '#e8433f'; ctx.fillRect(q.x - 22, q.y + 10, 44 * v, 4); } }
  ctx.textAlign = 'center'; ctx.lineJoin = 'round'; for (const n of G.nums) { const q = spot2(n.x, n.y, n.z); if (!q) continue; ctx.font = `800 ${23 * n.k}px "Alegreya Sans", sans-serif`; ctx.globalAlpha = Math.min(1, n.t * 3); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.strokeText(n.text, q.x, q.y); ctx.fillStyle = n.col; ctx.fillText(n.text, q.x, q.y); } ctx.globalAlpha = 1;
  if (G.mode === 'play' && !G.arena) { const o = objectives().find(o => o.at); if (o && dist(P, o.at) > 260) { const a = angTo(P, o.at), q = spot2(P.x + Math.cos(a) * 92, P.y + Math.sin(a) * 92, 8), q2 = spot2(P.x + Math.cos(a) * 112, P.y + Math.sin(a) * 112, 8); if (q && q2) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.atan2(q2.y - q.y, q2.x - q.x)); ctx.fillStyle = '#ffd166'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-9, -11); ctx.lineTo(14, 0); ctx.lineTo(-9, 11); ctx.lineTo(-4, 0); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); } } }
}
function render(ms) { // draw, and quietly lower the resolution if this machine cannot keep up
  View.r.render(View.scene, View.camera); if (ms > 24 && ms < 200 && document.visibilityState === 'visible') View.slowFrames++; else View.slowFrames = Math.max(0, View.slowFrames - .5);
  if (View.slowFrames > 70 && (View.cut || 1) > .5) { View.cut = (View.cut || 1) * .8; View.slowFrames = 0; resize(); }
}
