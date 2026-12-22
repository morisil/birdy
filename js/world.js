// Builds the map once from a fixed seed: painted ground, trees, rocks, paths.
const World = { solids: [], props: [], small: [], ground: null, mini: null, thorns: [], packs: [] };
const PATHS = [];
function buildWorld() {
  const R = seeded(2026), rr = (a, b) => a + R() * (b - a);
  const curve = (...p) => PATHS.push(p);
  const F = FRIENDS;
  curve([HUB.x, HUB.y], [2380, 1500], [2420, 1250], [GATE.x, GATE.y - 60]);
  curve([HUB.x, HUB.y], [2050, 2150], [1800, 2350], [F.bramble.x, F.bramble.y + 50], [1300, 2560], [1000, 2760], [CAMPS.glow.x, CAMPS.glow.y]);
  curve([F.bramble.x, F.bramble.y + 50], [1250, 2300], [F.sable.x, F.sable.y]);
  curve([HUB.x, HUB.y], [2780, 2200], [3060, 2430], [F.otto.x, F.otto.y + 40], [3650, 2500], [3900, 2760], [CAMPS.marsh.x, CAMPS.marsh.y]);
  curve([3650, 2500], [3800, 2380], [F.dumpling.x, F.dumpling.y]);
  curve([HUB.x, HUB.y], [2850, 1650], [3080, 1280], [F.rusk.x, F.rusk.y], [3700, 640], [CAMPS.ember.x, CAMPS.ember.y]);
  curve([3080, 1280], [3450, 1200], [F.pip.x, F.pip.y + 30]);
  curve([HUB.x, HUB.y], [1950, 1650], [1720, 1050], [F.juno.x, F.juno.y], [1050, 640], [CAMPS.frost.x, CAMPS.frost.y]);
  curve([1720, 1050], [1350, 1120], [F.hoot.x, F.hoot.y + 30]);
  const segs = []; for (const p of PATHS) for (let i = 1; i < p.length; i++) segs.push([...p[i - 1], ...p[i]]);
  const pathDist = (x, y) => Math.min(...segs.map(([a, b, c, d]) => { const t = clamp(((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2), 0, 1); return Math.hypot(x - a - t * (c - a), y - b - t * (d - b)); }));

  const clear = [{ ...HUB, r: 330 }, { x: 2070, y: 1860, r: 120 }, { x: 2420, y: 2270, r: 130 }, { ...GARDEN, r: 200 }, { x: GARDEN.x, y: GARDEN.y + 170, r: 170 }, { ...COURT, r: 560 }, ...Object.values(CAMPS).map(c => ({ x: c.x, y: c.y, r: c.r + 70 })),
    ...Object.values(F).map(f => ({ x: f.x, y: f.y, r: f.type === 'duel' ? 330 : 120 })), ...GLOWCAPS.map(g => ({ ...g, r: 70 })), ...LOST.map(g => ({ ...g, r: 80 })), ...PONDS.map(p => ({ ...p, r: p.r + 45 })), ...BELLS.map(b => ({ x: b.x, y: b.y, r: 70 }))];
  const free = (x, y, pad = 0) => clear.every(k => Math.hypot(x - k.x, y - k.y) > k.r + pad);

  const spots = [];
  const put = (x, y, gap) => { if (spots.some(s => Math.hypot(x - s.x, y - s.y) < gap)) return false; spots.push({ x, y }); return true; };
  // border forest, then the interior
  for (let i = 0; i < 2600; i++) {
    const edge = i < 900, x = edge ? (R() < .5 ? rr(0, W) : R() < .5 ? rr(0, 130) : rr(W - 130, W)) : rr(100, W - 100);
    const y = edge && x > 130 && x < W - 130 ? (R() < .5 ? rr(30, 130) : rr(H - 90, H)) : rr(60, H - 40);
    const outer = x < 130 || x > W - 130 || y < 130 || y > H - 90;
    if (!free(x, y, 20) || pathDist(x, y) < 95 || !put(x, y, outer ? 74 : 128)) continue;
    const reg = regionAt(x, y), rock = !outer && R() < .16, set = SPR[reg === 'court' ? 'ember' : reg];
    if (reg === 'court' && !outer) { World.props.push({ x, y, s: SPR.rock.court, k: rr(.8, 1.5), f: R() < .5 ? 1 : -1 }); World.solids.push({ x, y, r: 34 }); continue; }
    const s = rock ? SPR.rock[reg] : set[Math.floor(R() * set.length)], k = rock ? rr(.7, 1.2) : rr(.82, 1.18);
    World.props.push({ x, y, s, k, f: R() < .5 ? 1 : -1, tree: !rock }); World.solids.push({ x, y, r: rock ? 36 * k : 24 * k });
  }
  for (const p of PONDS) World.solids.push({ x: p.x, y: p.y, r: p.r, low: true });
  for (let i = 0; i < 52; i++) { // the thorn wall round the court
    const a = i / 52 * TAU, x = COURT.x + Math.cos(a) * 490, y = COURT.y + Math.sin(a) * 490;
    const t = { x, y, s: SPR.thorn[i % 3], k: 1.15, f: i % 2 ? 1 : -1, r: 34 };
    if (y < 20) continue;
    if (Math.abs(x - GATE.x) < 85 && y > COURT.y) { t.gate = true; World.thorns.push(t); } else World.props.push(t);
    World.solids.push(t);
  }
  for (let i = 0; i < 2300; i++) {
    const x = rr(30, W - 30), y = rr(30, H - 30); if (pathDist(x, y) < 44 || Math.hypot(x - HUB.x, (y - HUB.y) / .86) < 275 || Math.hypot(x - COURT.x, y - COURT.y) < 440 || Object.values(CAMPS).some(k => Math.hypot(x - k.x, y - k.y) < k.r - 10) || Math.abs(x - GARDEN.x) < 140 && Math.abs(y - GARDEN.y) < 105 || PONDS.some(p => Math.hypot(x - p.x, y - p.y) < p.r + 14)) continue;
    const set = SPR.small[regionAt(x, y)]; World.small.push({ x, y, s: set[Math.floor(R() * set.length)], k: rr(.8, 1.35), f: R() < .5 ? 1 : -1 });
  }
  for (const [id, x, y] of [['glow', 1500, 2850], ['glow', 1050, 2550], ['glow', 1850, 2850], ['glow', 700, 2450], ['marsh', 3100, 2850], ['marsh', 3700, 2850], ['marsh', 3500, 3300], ['marsh', 4350, 2300], ['ember', 2950, 950], ['ember', 3560, 1020], ['ember', 3650, 420], ['ember', 4330, 1080], ['frost', 1800, 800], ['frost', 1250, 1000], ['frost', 1100, 420], ['frost', 520, 1080]])
    World.packs.push({ id, x, y, wait: 0, live: false });
  paintGround(R, rr);
}

function paintGround(R, rr) {
  const cv = document.createElement('canvas'); cv.width = W / 2; cv.height = H / 2; const c = cv.getContext('2d'); c.scale(.5, .5);
  c.lineCap = c.lineJoin = 'round';
  // regions as overlapping blobs, so the borders look hand-painted
  for (let y = 0; y < H + 60; y += 60) for (let x = 0; x < W + 60; x += 60) { c.fillStyle = REGION[regionAt(x + rr(-45, 45), y + rr(-45, 45))].g; c.beginPath(); c.arc(x, y, 62, 0, TAU); c.fill(); }
  for (let i = 0; i < 1500; i++) { const x = rr(0, W), y = rr(0, H), g = REGION[regionAt(x, y)]; c.globalAlpha = .28; c.fillStyle = R() < .5 ? g.d : g.l; c.beginPath(); c.ellipse(x, y, rr(20, 100), rr(12, 44), rr(-.3, .3), 0, TAU); c.fill(); }
  c.globalAlpha = 1;
  const trace = p => { c.beginPath(); c.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); c.lineTo(...p[p.length - 1]); };
  for (const [w, col] of [[92, 'rgba(50,18,60,.32)'], [76, '#d3a585'], [54, '#e2bb99']]) for (const p of PATHS) { trace(p); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
  for (const p of PATHS) for (let i = 1; i < p.length; i++) for (let k = 0; k < 6; k++) { const t = R(); c.fillStyle = 'rgba(120,70,80,.35)'; c.beginPath(); c.ellipse(lerp(p[i - 1][0], p[i][0], t) + rr(-22, 22), lerp(p[i - 1][1], p[i][1], t) + rr(-22, 22), rr(4, 10), rr(3, 6), 0, 0, TAU); c.fill(); }
  const disc = (x, y, r, col, sq = 1) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, r * sq, 0, 0, TAU); c.fill(); };
  // hearth plaza
  disc(HUB.x, HUB.y, 268, 'rgba(50,18,60,.3)', .86); disc(HUB.x, HUB.y, 256, '#d3a585', .86);
  for (let ring = 0; ring < 4; ring++) { const n = 10 + ring * 8, rad = 66 + ring * 52; for (let i = 0; i < n; i++) { const a = i / n * TAU + ring * .4; c.fillStyle = ['#ecd0b2', '#dfb896', '#f3dcc2'][Math.floor(R() * 3)]; c.beginPath(); c.ellipse(HUB.x + Math.cos(a) * rad, HUB.y + Math.sin(a) * rad * .86, 20, 16, a, 0, TAU); c.fill(); } }
  // garden beds
  for (let i = 0; i < 4; i++) { c.fillStyle = INK; c.beginPath(); c.roundRect(GARDEN.x - 124, GARDEN.y - 84 + i * 42, 248, 30, 14); c.fill(); c.fillStyle = '#7a4a4a'; c.beginPath(); c.roundRect(GARDEN.x - 120, GARDEN.y - 81 + i * 42, 240, 23, 11); c.fill(); }
  // ponds
  for (const p of PONDS) { const ice = regionAt(p.x, p.y) === 'frost'; disc(p.x, p.y, p.r + 16, 'rgba(50,18,60,.35)', .9); disc(p.x, p.y, p.r + 7, INK, .9); disc(p.x, p.y, p.r + 1, ice ? '#d5ecfa' : '#2f8a96', .9); disc(p.x + 6, p.y + 8, p.r * .8, ice ? '#e9f6ff' : '#46a9ab', .84); for (let i = 0; i < 5; i++) { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 4; const x = p.x + rr(-.5, .5) * p.r, y = p.y + rr(-.5, .5) * p.r; c.beginPath(); c.moveTo(x - 16, y); c.lineTo(x + 16, y); c.stroke(); } if (!ice) for (let i = 0; i < 3; i++) { const a = rr(0, TAU), x = p.x + Math.cos(a) * p.r * .68, y = p.y + Math.sin(a) * p.r * .58; c.fillStyle = '#7fb556'; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 17, .4, TAU); c.closePath(); c.fill(); c.stroke(); } }
  // old stump rings in the camps and the court: wobbly growth rings, a few cracks, and a wreath of leaves
  const stump = (x, y, r, col) => {
    disc(x, y, r, 'rgba(40,10,45,.5)'); c.strokeStyle = c.fillStyle = col; const wob = (a, k) => r * k * (1 + .035 * Math.sin(a * 3 + k * 9) + .02 * Math.sin(a * 7 + k * 4));
    for (const k of [.12, .24, .37, .51, .66, .8]) { c.lineWidth = k > .7 ? 8 : 5; c.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, q = wob(a, k); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.stroke(); }
    c.lineWidth = 5; for (const [a, k0, k1] of [[.5, .37, .8], [1.9, .24, .6], [3.3, .51, .8], [4.4, .3, .8], [5.6, .6, .8]]) { c.beginPath(); c.moveTo(x + Math.cos(a) * r * k0, y + Math.sin(a) * r * k0); c.lineTo(x + Math.cos(a + .07) * r * (k0 + k1) / 2, y + Math.sin(a + .07) * r * (k0 + k1) / 2); c.lineTo(x + Math.cos(a) * r * k1, y + Math.sin(a) * r * k1); c.stroke(); }
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; c.beginPath(); c.ellipse(x + Math.cos(a) * r * .92, y + Math.sin(a) * r * .92, r * .058, r * .022, a + Math.PI / 2 + (i % 2 ? .55 : -.55), 0, TAU); c.fill(); }
  };
  for (const k of Object.values(CAMPS)) stump(k.x, k.y, k.r, 'rgba(232,67,63,.55)');
  disc(COURT.x, COURT.y, 470, '#3b1631');
  for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) { const x = COURT.x - 468 + i * 36, y = COURT.y - 468 + j * 36; if (Math.hypot(x + 17 - COURT.x, y + 17 - COURT.y) < 440) { c.fillStyle = (i + j) % 2 ? '#6e2c4c' : '#572140'; c.fillRect(x + 1.5, y + 1.5, 33, 33); } }
  stump(COURT.x, COURT.y, 400, 'rgba(232,184,74,.6)');
  for (const f of Object.values(FRIENDS)) if (f.type === 'duel') { c.strokeStyle = 'rgba(255,244,228,.6)'; c.lineWidth = 7; c.setLineDash([34, 22]); c.beginPath(); c.arc(f.x, f.y, 250, 0, TAU); c.stroke(); c.setLineDash([]); }
  World.ground = cv;
  const m = document.createElement('canvas'); m.width = 320; m.height = 240; const mc = m.getContext('2d'); mc.drawImage(cv, 0, 0, 320, 240);
  mc.fillStyle = 'rgba(35,18,43,.3)'; for (const p of World.props) if (p.tree) { mc.beginPath(); mc.arc(p.x / 15, p.y / 15, 2.6, 0, TAU); mc.fill(); }
  World.mini = m;
}
