// Everything on screen is drawn in code: critters, trees, props and the painted ground.
const INK = '#23122b';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
function seeded(s) {
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

let flashFill = null; // when set, every shape is drawn in this colour (hit flash)

// Fill + soft shadow plane + ink outline. `path` must only add to the current path.
function shape(c, fill, path, { lw = 3, shade = 0 } = {}) {
  c.beginPath(); path(c);
  c.fillStyle = flashFill || fill; c.fill();
  if (shade && !flashFill) {
    c.save(); c.clip();
    c.beginPath(); c.rect(-300, -300, 600, 600);
    c.translate(shade, -shade); path(c);
    c.fillStyle = 'rgba(45,10,70,.2)'; c.fill('evenodd');
    c.restore();
    c.beginPath(); path(c);
  }
  if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
}
const oval = (x, y, rx, ry, rot = 0) => c => { c.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot)); c.ellipse(x, y, rx, ry, rot, 0, TAU); };
const poly = (...p) => c => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
function line(c, col, w, path) { c.beginPath(); path(c); c.strokeStyle = flashFill || col; c.lineWidth = w; c.stroke(); }

const BACK = { // drawn behind the body
  fox(c, s, t) {
    const w = Math.sin(t * 3) * 4;
    shape(c, s.body, c => { c.moveTo(-10, -10); c.bezierCurveTo(-30, 0, -48, -14 + w, -40, -40 + w); c.bezierCurveTo(-28, -36 + w, -20, -26, -8, -20); }, { shade: 4 });
    shape(c, s.belly, c => { c.moveTo(-42, -22 + w); c.quadraticCurveTo(-46, -32 + w, -40, -40 + w); c.quadraticCurveTo(-32, -37 + w, -28, -32 + w); c.quadraticCurveTo(-36, -30 + w, -42, -22 + w); }, { lw: 2 });
  },
  cat(c, s, t) { const w = Math.sin(t * 3) * 6; line(c, INK, 11, c => { c.moveTo(-10, -10); c.bezierCurveTo(-34, -4, -22, -32, -34 + w, -44); }); line(c, s.body, 6, c => { c.moveTo(-10, -10); c.bezierCurveTo(-34, -4, -22, -32, -34 + w, -44); }); },
  mouse(c, s, t) { const w = Math.sin(t * 4) * 5; line(c, INK, 6, c => { c.moveTo(-10, -8); c.bezierCurveTo(-28, 0, -26, -20, -38, -16 + w); }); line(c, s.inner, 3, c => { c.moveTo(-10, -8); c.bezierCurveTo(-28, 0, -26, -20, -38, -16 + w); }); },
  hedgehog(c, s) {
    shape(c, s.dark, c => { for (let i = 0; i <= 18; i++) { const a = 2.0 + i / 18 * 4.0, r = i % 2 ? 42 : 29; const x = Math.cos(a) * r - 3, y = -37 + Math.sin(a) * r * 1.02; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); }, { shade: 5 });
  },
  turtle(c, s) {
    shape(c, s.dark, oval(-7, -20, 27, 23), { shade: 6 });
    for (const [x, y] of [[-20, -26], [-24, -13], [-10, -36]]) shape(c, s.shell, oval(x, y, 6, 5), { lw: 2 });
  },
  otter(c, s, t) { shape(c, s.body, c => { c.moveTo(-8, -14); c.quadraticCurveTo(-32, -8, -36, -2 + Math.sin(t * 3) * 3); c.quadraticCurveTo(-22, 4, -6, -3); }); },
  rabbit(c, s) { shape(c, s.belly, oval(-17, -10, 7, 7)); },
  bird(c, s, t) { for (const a of [-.35, 0, .3]) { c.save(); c.translate(-12, -14); c.rotate(a + Math.sin(t * 5) * .05); shape(c, s.dark, oval(-12, 2, 13, 5)); c.restore(); } },
  moth(c, s, t) {
    const f = .75 + Math.abs(Math.sin(t * 9)) * .35;
    for (const k of [-1, 1]) { c.save(); c.scale(k * f, 1); shape(c, s.dark, oval(26, -34, 21, 17, -.5)); shape(c, s.belly, oval(28, -36, 8, 7), { lw: 2 }); shape(c, s.dark, oval(20, -14, 13, 11, .5)); c.restore(); }
  },
  bat(c, s, t) {
    const f = Math.sin(t * 11) * 9;
    for (const k of [-1, 1]) { c.save(); c.scale(k, 1); shape(c, s.dark, c => { c.moveTo(8, -26); c.quadraticCurveTo(26, -50 - f, 46, -38 - f); c.quadraticCurveTo(39, -30, 40, -18 - f / 2); c.quadraticCurveTo(31, -23, 27, -11); c.quadraticCurveTo(19, -18, 8, -10); c.closePath(); }); c.restore(); }
  },
};
BACK.owl = BACK.bird; BACK.crow = BACK.bird;

const EARS = { // drawn before the head, so the head overlaps their base
  mouse(c, s) { for (const x of [-20, 19]) { shape(c, s.body, oval(x, -65, 14, 14), { shade: 3 }); shape(c, s.inner, oval(x, -64, 8, 8), { lw: 0 }); } },
  bear(c, s) { for (const x of [-18, 18]) { shape(c, s.body, oval(x, -63, 9, 9)); shape(c, s.inner, oval(x, -62, 4.5, 4.5), { lw: 0 }); } },
  otter(c, s) { for (const x of [-20, 20]) shape(c, s.body, oval(x, -58, 6, 6)); },
  rabbit(c, s, t) { const w = Math.sin(t * 2.4) * .06; for (const [x, a] of [[-10, -.2], [10, .24]]) { c.save(); c.translate(x, -58); c.rotate(a + w); shape(c, s.body, oval(0, -20, 8.5, 25), { shade: 3 }); shape(c, s.inner, oval(0, -18, 4, 17), { lw: 0 }); c.restore(); } },
  fox(c, s) { for (const k of [-1, 1]) { shape(c, s.body, c => { c.moveTo(k * 5, -61); c.quadraticCurveTo(k * 13, -84, k * 25, -86); c.quadraticCurveTo(k * 29, -66, k * 23, -51); }); shape(c, s.inner, c => { c.moveTo(k * 12, -64); c.quadraticCurveTo(k * 17, -76, k * 23, -78); c.quadraticCurveTo(k * 25, -66, k * 21, -58); }, { lw: 0 }); } },
  hedgehog(c, s) { for (const x of [-15, 17]) { shape(c, s.body, oval(x, -61, 7, 7)); shape(c, s.inner, oval(x, -60, 3.5, 3.5), { lw: 0 }); } },
  owl(c, s) { for (const k of [-1, 1]) shape(c, s.dark, poly(k * 6, -62, k * 25, -80, k * 23, -52)); },
  bird(c, s, t) { for (const [a, l] of [[-.7, 13], [-.25, 17], [.2, 13]]) { c.save(); c.translate(0, -63); c.rotate(a + Math.sin(t * 6) * .06); shape(c, s.body, oval(0, -l * .7, 4.5, l * .8)); c.restore(); } },
  frog(c, s) { for (const x of [-13, 14]) shape(c, s.body, oval(x, -63, 10, 10)); },
  boar(c, s) { for (const k of [-1, 1]) shape(c, s.dark, c => { c.moveTo(k * 8, -62); c.quadraticCurveTo(k * 22, -80, k * 31, -64); c.quadraticCurveTo(k * 27, -55, k * 19, -54); }); shape(c, s.dark, poly(-8, -62, -7, -75, -1, -67, 3, -77, 6, -66, 12, -73, 11, -60)); },
  ram(c, s) { for (const k of [-1, 1]) { c.save(); c.scale(k, 1); line(c, INK, 15, c => { c.arc(25, -51, 11, -2.4, 2.4); }); line(c, s.horn, 9, c => { c.arc(25, -51, 11, -2.4, 2.4); }); line(c, INK, 1.6, c => { for (let i = 0; i < 6; i++) { const a = -1.9 + i * .7; c.moveTo(25 + 7 * Math.cos(a), -51 + 7 * Math.sin(a)); c.lineTo(25 + 15 * Math.cos(a), -51 + 15 * Math.sin(a)); } }); c.restore(); } for (const x of [-12, 0, 12]) shape(c, s.belly, oval(x, -65, 9, 8)); },
  deer(c, s) {
    for (const k of [-1, 1]) {
      const antler = c => { c.moveTo(k * 8, -62); c.bezierCurveTo(k * 12, -84, k * 32, -80, k * 34, -106); c.moveTo(k * 17, -79); c.quadraticCurveTo(k * 11, -92, k * 15, -103); c.moveTo(k * 28, -87); c.quadraticCurveTo(k * 40, -88, k * 46, -98); };
      if (s.antlers !== false) { line(c, INK, 9.5, antler); line(c, s.horn, 4.5, antler); }
      shape(c, s.body, oval(k * 26, -56, 12, 6, -k * .35)); shape(c, s.inner, oval(k * 27, -56, 7, 3, -k * .35), { lw: 0 });
    }
  },
  moth(c, s) { for (const k of [-1, 1]) { line(c, INK, 4, c => { c.moveTo(k * 6, -62); c.quadraticCurveTo(k * 10, -80, k * 22, -82); }); for (let i = 0; i < 4; i++) line(c, INK, 2, c => { c.moveTo(k * (10 + i * 3.5), -73 - i * 2.6); c.lineTo(k * (15 + i * 3.5), -68 - i * 3); }); } },
  bat(c, s) { for (const k of [-1, 1]) { shape(c, s.body, c => { c.moveTo(k * 4, -61); c.quadraticCurveTo(k * 14, -92, k * 27, -84); c.quadraticCurveTo(k * 29, -66, k * 22, -51); }); shape(c, s.inner, oval(k * 18, -70, 4, 9, k * .3), { lw: 0 }); } },
  turtle() {},
};
EARS.cat = EARS.fox; EARS.crow = EARS.bird;

function eyes(c, o, x1 = -6, x2 = 13, y = -45, r = 1) {
  if (o.blink || o.mood === 'happy') {
    line(c, INK, 3, c => { for (const x of [x1, x2]) { c.moveTo(x - 5, y + 1); c.quadraticCurveTo(x, y + (o.mood === 'happy' ? -6 : 5), x + 5, y + 1); } });
    return;
  }
  for (const x of [x1, x2]) {
    shape(c, INK, oval(x, y, 4.8 * r, 6.8 * r), { lw: 0 });
    shape(c, '#fff', oval(x + 1.6, y - 2.6, 1.9 * r, 2.3 * r), { lw: 0 });
    shape(c, 'rgba(255,255,255,.55)', oval(x - 1.4, y + 3, 1.1, 1.3), { lw: 0 });
  }
  if (o.mood === 'angry') line(c, INK, 3.2, c => { c.moveTo(x1 - 6, y - 12); c.lineTo(x1 + 5, y - 7); c.moveTo(x2 + 6, y - 12); c.lineTo(x2 - 5, y - 7); });
}
const blush = c => { for (const x of [-14, 20]) shape(c, 'rgba(255,90,110,.38)', oval(x, -36, 4.6, 3), { lw: 0 }); };
const smile = (c, x, y, o) => o.talk ? shape(c, '#8e2440', oval(x, y + 1.5, 3.6, 2 + Math.abs(Math.sin(o.t * 14)) * 3), { lw: 2 }) : line(c, INK, 2.2, c => { c.moveTo(x - 5, y - 1); c.quadraticCurveTo(x - 2.5, y + 3, x, y); c.quadraticCurveTo(x + 2.5, y + 3, x + 5, y - 1); });

const FACE = {
  plain(c, s, o, w = 11, h = 8, nose = INK, nr = 3) { shape(c, s.belly, oval(4, -35, w, h), { lw: 0 }); eyes(c, o); blush(c); shape(c, nose, oval(4, -39, nr + 1, nr), { lw: 0 }); smile(c, 4, -33, o); },
  mouse(c, s, o) { FACE.plain(c, s, o, 10, 7, '#e8637a'); whiskers(c); },
  rabbit(c, s, o) { FACE.plain(c, s, o, 10, 7, '#e8637a', 2.4); shape(c, '#fff', c => c.rect(1.5, -32, 5, 5), { lw: 1.5 }); },
  bear(c, s, o) { FACE.plain(c, s, o, 12, 9, INK, 4); },
  otter(c, s, o) { shape(c, s.belly, oval(4, -35, 16, 11), { lw: 0 }); eyes(c, o); blush(c); shape(c, INK, oval(4, -40, 5, 3.4), { lw: 0 }); smile(c, 4, -33, o); whiskers(c); },
  hedgehog(c, s, o) { FACE.plain(c, s, o, 10, 7, INK, 3.6); },
  cat(c, s, o) { FACE.plain(c, s, o, 9, 6, '#e8637a', 2.2); whiskers(c); },
  fox(c, s, o) { shape(c, s.belly, c => { c.moveTo(-23, -42); c.quadraticCurveTo(-8, -42, 4, -33); c.quadraticCurveTo(14, -42, 25, -42); c.quadraticCurveTo(20, -26, 2, -25.5); c.quadraticCurveTo(-18, -26, -23, -42); }, { lw: 0 }); eyes(c, o); blush(c); shape(c, INK, oval(4, -38, 4, 3), { lw: 0 }); smile(c, 4, -32, o); },
  deer(c, s, o) { FACE.plain(c, s, o, 11, 8, INK, 4); for (const [x, y] of [[-14, -54], [-4, -59], [6, -56]]) shape(c, s.belly, oval(x, y, 2, 2), { lw: 0 }); },
  bird(c, s, o) { shape(c, s.belly, oval(4, -36, 17, 11), { lw: 0 }); eyes(c, o); blush(c); beak(c, s, o); },
  owl(c, s, o) { for (const x of [-7, 14]) shape(c, s.belly, oval(x, -44, 12, 13), { lw: 2 }); eyes(c, o, -6, 13, -44, 1.15); if (s.glasses) line(c, s.glasses, 2.4, c => { c.arc(-7, -44, 11, 0, TAU); c.moveTo(25, -44); c.arc(14, -44, 11, 0, TAU); }); beak(c, s, o); },
  frog(c, s, o) { shape(c, s.belly, oval(3, -33, 20, 8), { lw: 0 }); eyes(c, o, -12, 15, -62); blush(c); line(c, INK, 2.6, c => { c.moveTo(-14, -37); c.quadraticCurveTo(3, -28, 20, -37); }); },
  boar(c, s, o) { eyes(c, o, -8, 15, -48); blush(c); shape(c, s.inner, oval(4, -37, 11, 8), { lw: 2.4 }); for (const x of [0, 8]) shape(c, INK, oval(x, -37, 1.8, 2.8), { lw: 0 }); for (const k of [-9, 17]) shape(c, '#fff4dd', poly(k - 3, -31, k, -42, k + 4, -31), { lw: 2 }); },
  turtle(c, s, o) { eyes(c, o); blush(c); smile(c, 4, -34, o); },
};
FACE.crow = FACE.bird; FACE.ram = FACE.plain; FACE.moth = FACE.turtle; FACE.bat = FACE.cat;
function whiskers(c) { line(c, 'rgba(35,18,43,.6)', 1.4, c => { for (const k of [-1, 1]) for (const d of [-2, 2]) { c.moveTo(4 + k * 12, -35 + d); c.lineTo(4 + k * 26, -36 + d * 2.4); } }); }
function beak(c, s, o) { const g = o.talk ? Math.abs(Math.sin(o.t * 14)) * 5 : 0; if (g > 1) shape(c, '#b9452f', poly(0, -37, 9, -37, 6, -31 + g), { lw: 2 }); shape(c, s.beak || '#ffb02e', c => { c.moveTo(-3, -39); c.quadraticCurveTo(5, -45, 14, -38); c.quadraticCurveTo(7, -34, 5, -31); c.quadraticCurveTo(2, -35, -3, -39); }, { lw: 2.4 }); }

function mask(c, s, o) { // the bone mask of the Hollow Court
  shape(c, '#f7efe2', c => { c.moveTo(-19, -55); c.quadraticCurveTo(4, -70, 27, -55); c.quadraticCurveTo(28, -38, 14, -30); c.lineTo(4, -23); c.lineTo(-6, -30); c.quadraticCurveTo(-20, -38, -19, -55); }, { shade: 4 });
  for (const [x, a] of [[-6, .35], [14, -.35]]) { shape(c, INK, oval(x, -45, 6.4, 5, a), { lw: 0 }); shape(c, s.eye || '#ff3b46', oval(x + 1, -45, 2.4, 2.4), { lw: 0 }); }
  line(c, '#d92b3f', 2.4, c => { for (const k of [-5, 0, 5]) { c.moveTo(4 + k, -60 + Math.abs(k) * .4); c.lineTo(4 + k * .6, -54); } });
  line(c, INK, 1.8, c => { c.moveTo(-1, -31); c.lineTo(9, -31); });
}

const WEAR = {
  scarf(c, s, t, run) {
    const w = Math.sin(t * 7) * 4;
    shape(c, s.cloth, c => { c.moveTo(-10, -28); c.quadraticCurveTo(-26, -30 + w, -37 - run * 9, -22 + w - run * 6); c.lineTo(-33 - run * 9, -13 + w - run * 5); c.quadraticCurveTo(-22, -20 + w, -9, -20); }, { lw: 2.6 });
    shape(c, s.cloth, oval(1, -25, 17, 6.5), { shade: 2 });
  },
  cape(c, s) { shape(c, s.cloth, c => { c.moveTo(-14, -30); c.quadraticCurveTo(0, -22, 14, -30); c.quadraticCurveTo(19, -23, 10, -19); c.quadraticCurveTo(0, -15, -11, -19); c.quadraticCurveTo(-19, -23, -14, -30); }); shape(c, '#ffd166', oval(2, -20, 3.4, 3.4), { lw: 2 }); },
  apron(c, s) { shape(c, s.cloth, c => { c.moveTo(-6, -26); c.lineTo(10, -26); c.lineTo(13, -6); c.quadraticCurveTo(2, -2, -9, -6); c.closePath(); }, { lw: 2.4 }); shape(c, '#e8433f', oval(2, -14, 2.8, 2.8), { lw: 0 }); },
  robe() {},
};

// Draws a critter with its feet at (0,0), about 85 units tall, facing right.
function critter(c, s, o = {}) {
  const t = o.t || 0, run = o.run || 0, k = (s.size || 1) * (o.scale || 1);
  const step = Math.sin(t * 13) * run, hop = Math.abs(step) * 5, breathe = Math.sin(t * 2.6) * .016;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.scale(k * (o.face || 1), k);
  c.rotate((o.tilt || 0) + step * .06);
  const sq = o.squash || 0;
  c.scale(1 + sq - breathe, 1 - sq + breathe);
  c.translate(0, -hop);
  flashFill = o.flash ? '#fff' : null;
  if (BACK[s.kind]) BACK[s.kind](c, s, t);
  for (const [x, d] of [[-8, step], [9, -step]]) shape(c, s.feet || s.dark, oval(x + d * 4, -1 + hop - Math.max(0, d) * 6, 7.5, 4.6));
  const robe = s.wear === 'robe';
  shape(c, robe ? s.cloth : s.body, c => { c.moveTo(-13, -31); c.bezierCurveTo(-21, -18, -22, -8, -18 - (robe ? 3 : 0), -3); c.quadraticCurveTo(0, 3, 18 + (robe ? 3 : 0), -3); c.bezierCurveTo(22, -8, 21, -18, 13, -31); c.closePath(); }, { shade: 5 });
  if (robe) line(c, s.trim || '#d92b3f', 3.4, c => { c.moveTo(3, -26); c.lineTo(3, -2); });
  else shape(c, s.belly, oval(4, -13, 10, 9.5), { lw: 0 });
  const arm = o.attack ? -1.5 : step * .7;
  for (const [x, a] of [[-15, .5 + arm * .5], [16, -.5 + arm]]) { c.save(); c.translate(x, -24); c.rotate(a); shape(c, robe ? s.cloth : s.wing || s.body, oval(0, 7, 5.4, 10), { lw: 2.8 }); c.restore(); }
  if (s.wear && !robe && s.wear !== 'scarf') WEAR[s.wear](c, s, t, run);
  if (EARS[s.kind]) EARS[s.kind](c, s, t);
  shape(c, s.body, c => { c.moveTo(27, -45); c.bezierCurveTo(28, -73, -26, -73, -25, -45); c.bezierCurveTo(-26, -21, 27, -21, 27, -45); }, { shade: 6 });
  if (s.kind === 'ram') shape(c, s.dark, oval(4, -42, 17, 17), { lw: 0 });
  if (o.mask) mask(c, s, o); else (FACE[s.kind] || FACE.plain)(c, s, o);
  if (s.wear === 'scarf') WEAR.scarf(c, s, t, run);
  if (s.hat) HATS[s.hat](c, s);
  flashFill = null;
  c.restore();
}
const HATS = {
  crown(c) { shape(c, '#e8b84a', poly(-17, -64, -21, -86, -9, -75, 1, -92, 11, -75, 23, -86, 19, -64), { shade: 3 }); shape(c, '#d92b3f', oval(1, -71, 3.6, 4.4), { lw: 2 }); },
  leaf(c) { shape(c, '#5fae57', c => { c.moveTo(0, -66); c.quadraticCurveTo(-4, -84, 16, -86); c.quadraticCurveTo(18, -70, 0, -66); }); },
  cap(c) { shape(c, '#d4508c', c => { c.moveTo(-31, -61); c.bezierCurveTo(-30, -101, 32, -101, 33, -61); c.quadraticCurveTo(1, -71, -31, -61); }, { shade: 5 }); for (const [x, y, r] of [[-15, -74, 4.4], [2, -82, 5.4], [18, -72, 3.8]]) shape(c, '#ffd6ec', oval(x, y, r, r * .85), { lw: 0 }); },
  lily(c) { shape(c, '#6fae5a', c => { c.moveTo(-33, -62); c.quadraticCurveTo(-28, -76, 1, -77); c.quadraticCurveTo(31, -76, 35, -62); c.quadraticCurveTo(20, -68, 14, -62); c.quadraticCurveTo(-8, -69, -33, -62); }, { shade: 4 }); for (const [a, col] of [[-.9, '#ff9db0'], [.9, '#ff9db0'], [-.45, '#ffc3d0'], [.45, '#ffc3d0'], [0, '#ffe3ea']]) { c.save(); c.translate(1, -75); c.rotate(a); shape(c, col, oval(0, -9, 5, 10), { lw: 2.2 }); c.restore(); } shape(c, '#ffd166', oval(1, -77, 4, 3), { lw: 1.6 }); },
  flower(c) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; shape(c, '#ffd3e0', oval(-14 + Math.cos(a) * 5, -64 + Math.sin(a) * 5, 4, 4), { lw: 1.8 }); } shape(c, '#ffb02e', oval(-14, -64, 3, 3), { lw: 1.5 }); },
};

function portrait(canvas, spec, o = {}) {
  const c = canvas.getContext('2d'), w = canvas.width;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, w);
  c.translate(w * .48, w * (o.low || 1.08)); c.scale(w / 92, w / 92);
  critter(c, { ...spec, size: 1 }, { t: .3, ...o });
}

// ---------- scenery sprites ----------
const SS = 1.5; // sprite supersampling
function sprite(w, h, ax, ay, draw) {
  const cv = document.createElement('canvas'); cv.width = w * SS; cv.height = h * SS;
  const c = cv.getContext('2d'); c.scale(SS, SS); c.translate(ax, ay); c.lineJoin = c.lineCap = 'round'; draw(c);
  return { cv, w, h, ax, ay };
}
function stamp(c, s, x, y, k = 1, flip = 1) { c.save(); c.translate(x, y); c.scale(k * flip, k); c.drawImage(s.cv, -s.ax, -s.ay, s.w, s.h); c.restore(); }

function clump(c, circles, base, light, dark) { // a union of circles with one outline
  c.fillStyle = INK; for (const [x, y, r] of circles) { c.beginPath(); c.arc(x, y, r + 4, 0, TAU); c.fill(); }
  c.fillStyle = dark; for (const [x, y, r] of circles) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  c.fillStyle = base; for (const [x, y, r] of circles) { c.beginPath(); c.arc(x + r * .1, y - r * .14, r * .86, 0, TAU); c.fill(); }
  c.fillStyle = light; for (const [x, y, r] of circles) { c.beginPath(); c.ellipse(x + r * .3, y - r * .42, r * .36, r * .22, .5, 0, TAU); c.fill(); }
}
function trunk(c, col, h, w = 12) {
  shape(c, col, c => { c.moveTo(-w, -h); c.quadraticCurveTo(-w * .7, -h * .4, -w * 1.9, 0); c.quadraticCurveTo(0, 8, w * 1.9, 0); c.quadraticCurveTo(w * .7, -h * .4, w, -h); c.closePath(); }, { lw: 4, shade: 6 });
}
const groundShadow = (c, r) => { c.fillStyle = 'rgba(20,5,35,.32)'; c.beginPath(); c.ellipse(-8, 2, r, r * .34, 0, 0, TAU); c.fill(); };

const SPR = {};
function buildSprites() {
  const R = seeded(11);
  const leafy = (base, light, dark, bark) => [0, 1, 2].map(v => sprite(220, 270, 110, 250, c => {
    groundShadow(c, 62); trunk(c, bark, 95, 11 + v * 2);
    const cs = [[0, -160, 56]]; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + v; cs.push([Math.cos(a) * 46, -142 + Math.sin(a) * 38, 28 + R() * 14]); }
    clump(c, cs, base, light, dark);
  }));
  SPR.hearth = leafy('#3f8f6b', '#79c98c', '#256450', '#6b4152');
  SPR.ember = [...leafy('#e2562f', '#ffab4a', '#a52c33', '#54303f'), ...leafy('#efa02c', '#ffdb70', '#b95a24', '#54303f')];
  SPR.frost = [0, 1, 2].map(v => sprite(200, 300, 100, 280, c => {
    groundShadow(c, 54); trunk(c, '#5b4460', 50, 9);
    for (let i = 0; i < 4; i++) {
      const y = -34 - i * 50, w = 76 - i * 15 + v * 3, h = 80 - i * 6;
      shape(c, ['#2c6a82', '#347a90', '#3f8a9d', '#4d9cab'][i], c => { c.moveTo(0, y - h); c.quadraticCurveTo(w * .4, y - 28, w, y); c.quadraticCurveTo(w * .5, y + 13, 0, y + 7); c.quadraticCurveTo(-w * .5, y + 13, -w, y); c.quadraticCurveTo(-w * .4, y - 28, 0, y - h); }, { lw: 4, shade: 12 });
      shape(c, '#f1f7ff', c => { c.moveTo(0, y - h); c.quadraticCurveTo(w * .3, y - 38, w * .56, y - 25); c.quadraticCurveTo(w * .3, y - 32, w * .16, y - 22); c.quadraticCurveTo(0, y - 38, -w * .22, y - 27); c.quadraticCurveTo(-w * .2, y - 40, 0, y - h); }, { lw: 0 });
    }
  }));
  const shroom = (cap, dark, spot, gill) => sprite(210, 250, 105, 232, c => {
    groundShadow(c, 52);
    shape(c, '#eadff0', c => { c.moveTo(-17, -118); c.quadraticCurveTo(-11, -55, -26, 0); c.quadraticCurveTo(0, 9, 26, 0); c.quadraticCurveTo(11, -55, 17, -118); }, { lw: 4, shade: 9 });
    shape(c, gill, oval(0, -122, 72, 19), { lw: 4 });
    shape(c, cap, c => { c.moveTo(-86, -121); c.bezierCurveTo(-82, -230, 82, -230, 86, -121); c.quadraticCurveTo(0, -152, -86, -121); }, { lw: 4, shade: 13 });
    for (const [x, y, r] of [[-38, -165, 12], [6, -184, 15], [46, -158, 10], [-8, -155, 7]]) { c.fillStyle = dark; c.beginPath(); c.arc(x - 1, y + 2, r, 0, TAU); c.fill(); c.fillStyle = spot; c.beginPath(); c.arc(x, y, r * .88, 0, TAU); c.fill(); }
  });
  SPR.glow = [shroom('#8b4bc4', '#5c2b93', '#7ff5e4', '#5fd6d0'), shroom('#d4508c', '#93285f', '#ffd6ec', '#ff9ccb'), ...leafy('#4a4a92', '#7f7fd0', '#30306a', '#4b2f56').slice(0, 2)];
  SPR.marsh = [0, 1, 2].map(v => sprite(240, 260, 120, 238, c => {
    groundShadow(c, 60); trunk(c, '#5c4a48', 110, 12);
    clump(c, [[0, -160, 48], [-46, -142, 36], [46, -142, 36], [-20, -180, 30], [24, -182, 32]], '#6f9a45', '#b3cf62', '#43683a');
    for (let i = 0; i < 9; i++) { const x = -76 + i * 19, l = 48 + R() * 44; line(c, INK, 10, c => { c.moveTo(x, -138); c.quadraticCurveTo(x * 1.14, -110, x * 1.1, -138 + l); }); line(c, i % 2 ? '#86ad4c' : '#5f8a41', 5.5, c => { c.moveTo(x, -140); c.quadraticCurveTo(x * 1.14, -110, x * 1.1, -138 + l); }); }
  }));
  const rock = (a, top) => sprite(110, 90, 55, 74, c => { groundShadow(c, 44); shape(c, a, c => { c.moveTo(-42, 0); c.quadraticCurveTo(-46, -38, -18, -52); c.quadraticCurveTo(14, -62, 34, -34); c.quadraticCurveTo(48, -12, 40, 1); c.quadraticCurveTo(0, 10, -42, 0); }, { lw: 4, shade: 10 }); shape(c, top, c => { c.moveTo(-18, -51); c.quadraticCurveTo(14, -61, 32, -36); c.quadraticCurveTo(12, -41, 0, -34); c.quadraticCurveTo(-12, -40, -18, -51); }, { lw: 0 }); });
  SPR.rock = { hearth: rock('#7d728f', '#9bc48a'), ember: rock('#8a5560', '#d98a5a'), frost: rock('#7289a8', '#f1f7ff'), glow: rock('#594a83', '#8fe0d8'), marsh: rock('#5f7068', '#a4bf62'), court: rock('#5a3450', '#8c4a64') };
  SPR.thorn = [0, 1, 2].map(v => sprite(100, 140, 50, 124, c => {
    groundShadow(c, 32);
    for (const [x, h, b] of [[-12, 70 + v * 10, -22], [10, 98 - v * 8, 14], [0, 56, 4]]) { const p = c => { c.moveTo(x, 0); c.quadraticCurveTo(x + b, -h * .5, x + b * .4, -h); }; line(c, INK, 17, p); line(c, '#8c2243', 10, p); for (const q of [.25, .5, .75]) shape(c, '#f7efe2', poly(x + b * q, -h * q - 5, x + b * q + (q === .5 ? -17 : 17), -h * q - 13, x + b * q, -h * q + 5), { lw: 2 }); }
  }));
  const tuft = (a, b) => sprite(40, 30, 20, 26, c => { for (const [x, h, d] of [[-9, 13, -5], [-3, 20, -2], [4, 18, 3], [10, 12, 6]]) shape(c, h > 15 ? a : b, c => { c.moveTo(x - 3, 0); c.quadraticCurveTo(x + d * .2, -h * .6, x + d, -h); c.quadraticCurveTo(x + d * .6 + 3, -h * .5, x + 3, 0); }, { lw: 0 }); });
  const bloom = col => sprite(30, 34, 15, 30, c => { line(c, '#2f6a4c', 2.5, c => { c.moveTo(0, 0); c.lineTo(0, -14); }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; shape(c, col, oval(Math.cos(a) * 5, -18 + Math.sin(a) * 5, 4, 4), { lw: 0 }); } shape(c, '#ffd166', oval(0, -18, 2.8, 2.8), { lw: 0 }); });
  const shroomlet = (cap) => sprite(34, 34, 17, 30, c => { shape(c, '#eadff0', c => c.rect(-3, -13, 6, 13), { lw: 2 }); shape(c, cap, c => { c.moveTo(-12, -11); c.quadraticCurveTo(0, -32, 12, -11); c.closePath(); }, { lw: 2 }); });
  const reed = sprite(40, 70, 20, 64, c => { for (const [x, h] of [[-8, 42], [1, 56], [9, 36]]) { line(c, '#517c3f', 3, c => { c.moveTo(x, 0); c.lineTo(x + 2, -h); }); shape(c, '#7a4a35', oval(x + 2, -h, 3.6, 8), { lw: 2 }); } });
  const leaf = col => sprite(24, 16, 12, 10, c => shape(c, col, c => { c.moveTo(-9, 0); c.quadraticCurveTo(0, -9, 9, 0); c.quadraticCurveTo(0, 7, -9, 0); }, { lw: 0 }));
  const drift = sprite(70, 26, 35, 18, c => shape(c, '#f1f7ff', c => { c.moveTo(-32, 4); c.quadraticCurveTo(-10, -16, 8, -8); c.quadraticCurveTo(26, -8, 32, 4); c.closePath(); }, { lw: 0 }));
  SPR.small = {
    hearth: [tuft('#66b57d', '#3f8f6b'), tuft('#66b57d', '#3f8f6b'), bloom('#fff4e4'), bloom('#ff9db0')],
    ember: [tuft('#e8924a', '#b9543c'), leaf('#ffb347'), leaf('#d9422f'), leaf('#ff7a3c')],
    frost: [tuft('#a9cfdf', '#7aa9c4'), drift, bloom('#cfe6ff')],
    glow: [tuft('#6a63b8', '#4a4392'), shroomlet('#7ff5e4'), shroomlet('#d4508c')],
    marsh: [tuft('#9dbb55', '#6a8f45'), reed, tuft('#9dbb55', '#6a8f45')],
    court: [tuft('#8c3a5c', '#612644'), shroomlet('#e8433f')],
  };
  SPR.light = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); return cv; })();
}
const tinted = {};
function lightSprite(col) {
  if (tinted[col]) return tinted[col];
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  c.drawImage(SPR.light, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, 128, 128);
  return tinted[col] = cv;
}
function glow(c, x, y, r, col) { c.drawImage(lightSprite(col), x - r, y - r, r * 2, r * 2); }
