// The cast in 3D. Each critter is assembled from soft primitives using the same colours as the
// original drawings, merged per limb, toon-shaded, and given an ink outline by an inverted hull.
const T = THREE;
const SHARED = { uTime: { value: 0 }, uFocus: { value: new T.Vector4(0, 0, -99, 1) } }; // focus: screen x, y, depth, radius
const ramp = (() => { const t = new T.DataTexture(new Uint8Array([120, 120, 120, 255, 196, 196, 196, 255, 255, 255, 255, 255, 255, 255, 255, 255]), 4, 1); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();

// wind: foliage sways. fade: things between the camera and Birdy turn to a stipple.
function dress(m, { outline = 0, wind = 0, fade = false } = {}) {
  m.onBeforeCompile = s => {
    s.uniforms.uTime = SHARED.uTime; s.uniforms.uFocus = SHARED.uFocus;
    s.vertexShader = 'attribute vec3 aOut;\nuniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position${outline ? ` + aOut * ${outline.toFixed(3)}` : ''};
      ${wind ? `{ vec2 ip = vec2(0.);\n#ifdef USE_INSTANCING\n ip = instanceMatrix[3].xz;\n#endif\n float k = max(0., position.y) * ${wind.toFixed(4)}; transformed.x += sin(uTime * 1.7 + ip.x * .7 + ip.y * .4) * k; transformed.z += cos(uTime * 1.3 + ip.y * .8) * k * .6; }` : ''}`);
    if (fade) s.fragmentShader = 'uniform vec4 uFocus;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { float dep = 1. / gl_FragCoord.w, q = distance(gl_FragCoord.xy, uFocus.xy) / uFocus.w; if (dep < uFocus.z - .9 && q < 1. && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) < .84 * smoothstep(1., .55, q)) discard; }`);
  };
  m.customProgramCacheKey = () => [outline, wind, fade].join();
  return m;
}
const toon = o => dress(new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }), o);
const inkMat = (w, o = {}) => dress(new T.MeshBasicMaterial({ color: INK, side: T.BackSide }), { outline: w, ...o });

// ---------- geometry kit ----------
const SPH = new T.SphereGeometry(1, 18, 13), SPL = new T.SphereGeometry(1, 10, 8), CONE = new T.ConeGeometry(1, 1, 10, 1), SPIKE = new T.ConeGeometry(1, 1, 5, 1), CYL = new T.CylinderGeometry(1, 1, 1, 16, 1), BOX = new T.BoxGeometry(1, 1, 1);
const lathe = (pts, seg = 18, a0 = 0, a1 = TAU) => new T.LatheGeometry(new T.SplineCurve(pts.map(p => new T.Vector2(...p))).getPoints(pts.length * 3), seg, a0, a1);
const ring = (R, r, arc = TAU, s1 = 6, s2 = 22) => new T.TorusGeometry(R, r, s1, s2, arc);
function tube(pts, r0, r1, seg = 14, side = 7) { // tapered limb along a curve
  const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), g = new T.TubeGeometry(c, seg, 1, side), a = g.attributes.position, m = new T.Vector3(), v = new T.Vector3();
  for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, m); const r = lerp(r0, r1, i / seg); for (let j = 0; j <= side; j++) { const k = i * (side + 1) + j; v.fromBufferAttribute(a, k).sub(m).multiplyScalar(r).add(m); a.setXYZ(k, v.x, v.y, v.z); } }
  return g;
}
class Build {
  constructor() { this.list = []; }
  // s: scale, r: rotation, p: position, out: outline weight, f: bend each vertex, tint: colour by vertex
  add(geo, col, { p = [0, 0, 0], r = [0, 0, 0], s = 1, out = 1, f, tint, glow = 1 } = {}) {
    const g = geo.clone(), n = g.attributes.position.count, sc = typeof s === 'number' ? [s, s, s] : s, v = new T.Vector3();
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...sc)));
    const P3 = g.attributes.position; if (f) { for (let i = 0; i < n; i++) { v.fromBufferAttribute(P3, i); f(v); P3.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); }
    const sum = new Map(), key = i => `${P3.getX(i).toFixed(2)},${P3.getY(i).toFixed(2)},${P3.getZ(i).toFixed(2)}`, N = g.attributes.normal, O = new Float32Array(n * 3), C = new Float32Array(n * 3), c = new T.Color();
    for (let i = 0; i < n; i++) { const k = key(i), q = sum.get(k) || sum.set(k, new T.Vector3()).get(k); q.x += N.getX(i); q.y += N.getY(i); q.z += N.getZ(i); }
    for (let i = 0; i < n; i++) { v.copy(sum.get(key(i))).normalize().multiplyScalar(out); O.set([v.x, v.y, v.z], i * 3); c.set(tint ? tint(v.fromBufferAttribute(P3, i), i) : col); C.set([c.r * glow, c.g * glow, c.b * glow], i * 3); }
    g.setAttribute('aOut', new T.BufferAttribute(O, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); this.list.push(g); return this;
  }
  done(o = [0, 0, 0]) { // merge, with `o` moved to the origin so the part can pivot there
    let nv = 0, ni = 0; for (const g of this.list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const out = new T.BufferGeometry(), idx = new Uint32Array(ni); let a = 0, b = 0; const arr = {}; for (const k of ['position', 'normal', 'aOut', 'color']) arr[k] = new Float32Array(nv * 3);
    for (const g of this.list) { for (const k in arr) arr[k].set(g.attributes[k].array, a * 3); const n = g.attributes.position.count; if (g.index) for (let i = 0; i < g.index.count; i++) idx[b++] = g.index.getX(i) + a; else for (let i = 0; i < n; i++) idx[b++] = a + i; a += n; g.dispose(); }
    for (const k in arr) out.setAttribute(k, new T.BufferAttribute(arr[k], 3)); out.setIndex(new T.BufferAttribute(idx, 1)); return out.translate(-o[0], -o[1], -o[2]);
  }
}

// ---------- critter anatomy (units match the old drawings: about 85 tall, facing +z) ----------
const HC = [0, 48, 1], HR = [26, 22.5, 23];
const onFace = (x, y, push = 0) => [x, y, HC[2] + HR[2] * Math.sqrt(Math.max(0, 1 - (x / HR[0]) ** 2 - ((y - HC[1]) / HR[1]) ** 2)) + push];
const both = f => { f(-1); f(1); };

const EARS3 = {
  mouse(h, s) { both(k => h.add(SPH, s.body, { p: [k * 21, 67, -3], s: [14.5, 14.5, 5], r: [0, k * -.25, 0] }).add(SPL, s.inner, { p: [k * 20.6, 66.5, 1], s: [9, 9, 3], r: [0, k * -.25, 0], out: 0 })); },
  bear(h, s) { both(k => h.add(SPH, s.body, { p: [k * 18.5, 65, -1], s: [9.5, 9.5, 6] }).add(SPL, s.inner, { p: [k * 18, 65, 3.4], s: [5, 5, 3], out: 0 })); },
  otter(h, s) { both(k => h.add(SPL, s.body, { p: [k * 21, 62, -1], s: [6, 6, 4.5] })); },
  rabbit(h, s) { both(k => h.add(SPH, s.body, { p: [k * 13, 88, -4], s: [8, 26, 5.5], r: [-.15, 0, k * -.2] }).add(SPL, s.inner, { p: [k * 13.2, 87, -.2], s: [4.4, 19, 3], r: [-.15, 0, k * -.2], out: 0 })); },
  fox(h, s) { both(k => h.add(CONE, s.body, { p: [k * 17, 73, -1], s: [11, 31, 6], r: [-.08, 0, k * -.3], f: v => { v.z += (v.y - 73) * .05; } }).add(CONE, s.inner, { p: [k * 16.8, 71, 2.6], s: [6.6, 20, 3.6], r: [-.08, 0, k * -.3], out: 0 })); },
  owl(h, s) { both(k => h.add(CONE, s.dark, { p: [k * 17, 71, 2], s: [8, 27, 6], r: [.1, 0, k * -.55] })); },
  bird(h, s) { for (const [a, l, z] of [[.55, 12, -3], [.1, 16, -1], [-.35, 12, 2]]) h.add(SPL, s.body, { p: [0, 71 + l * .35, z - a * 12], s: [4, l * .85, 4.6], r: [-a, 0, 0] }); },
  frog(h, s) { both(k => h.add(SPH, s.body, { p: [k * 13, 66, 6], s: 10.5 })); },
  boar(h, s) { both(k => h.add(CONE, s.dark, { p: [k * 22, 66, 2], s: [9, 20, 5], r: [.35, 0, k * -1] })); for (let i = 0; i < 5; i++) h.add(SPIKE, s.dark, { p: [0, 69 - i * 1.6 - (i > 2 ? i * 1.5 : 0), 9 - i * 7], s: [5, 15, 6], r: [-.25 - i * .22, 0, 0] }); },
  ram(h, s) { both(k => { const pts = []; for (let i = 0; i <= 10; i++) { const a = 1.9 - i * .52, r = 14 - i * .62; pts.push([k * (22 + i * .95), 54 + Math.sin(a) * r, -3 + Math.cos(a) * r]); } h.add(tube(pts, 6.6, 2, 24, 8), s.horn); }); for (const [x, y, z, r] of [[0, 69, 2, 10], [-11, 66, 4, 8.5], [11, 66, 4, 8.5], [0, 65, -10, 11], [-14, 58, -12, 10], [14, 58, -12, 10], [0, 50, -18, 11]]) h.add(SPL, s.belly, { p: [x, y, z], s: r }); },
  deer(h, s) { both(k => { if (s.antlers !== false) { h.add(tube([[k * 9, 65, -2], [k * 15, 80, -6], [k * 29, 88, -6], [k * 35, 108, -2]], 3.6, 1.6), s.horn).add(tube([[k * 17, 81, -6], [k * 14, 93, -2], [k * 17, 104, 2]], 2.6, 1.2, 8), s.horn).add(tube([[k * 29, 88, -6], [k * 40, 91, -8], [k * 47, 101, -6]], 2.6, 1.2, 8), s.horn); } h.add(SPH, s.body, { p: [k * 29, 57, -2], s: [13, 6.4, 4], r: [0, k * .35, k * .3] }).add(SPL, s.inner, { p: [k * 29.6, 57, 1], s: [8, 3.4, 2.4], r: [0, k * .35, k * .3], out: 0 }); }); },
  moth(h, s) { both(k => { h.add(tube([[k * 7, 67, 6], [k * 10, 80, 8], [k * 22, 86, 10]], 1.5, 1, 10, 5), s.dark); for (let i = 0; i < 5; i++) h.add(SPIKE, s.dark, { p: [k * (10 + i * 2.7), 80 + i * 1.3, 8], s: [1.1, 13 - i, 1.1], r: [0, 0, k * -.7], out: .5 }); }); },
  bat(h, s) { both(k => h.add(CONE, s.body, { p: [k * 18, 76, -1], s: [11, 36, 5], r: [-.05, 0, k * -.32] }).add(CONE, s.inner, { p: [k * 17.8, 74, 2.4], s: [6.5, 25, 3], r: [-.05, 0, k * -.32], out: 0 })); },
  hedgehog(h, s) {
    both(k => h.add(SPL, s.body, { p: [k * 19, 64, 5], s: [6.5, 6.5, 4] }).add(SPL, s.inner, { p: [k * 19, 64, 7.6], s: [3.4, 3.4, 2], out: 0 }));
    h.add(SPH, s.dark, { p: [0, 49, -4], s: [28, 25, 23] }); const up = new T.Vector3(0, 1, 0), q = new T.Quaternion(), e = new T.Euler();
    for (let i = 0; i < 60; i++) { const y = 1 - (i + .5) / 60 * 1.6, a = i * 2.39996, r = Math.sqrt(1 - y * y), d = new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); if (d.z > .3 - Math.max(0, d.y) * .25) continue; e.setFromQuaternion(q.setFromUnitVectors(up, d)); h.add(SPIKE, i % 3 ? s.dark : '#8d6675', { p: [d.x * 33, 49 + d.y * 30, -4 + d.z * 28], s: [5, 18, 5], r: [e.x, e.y, e.z] }); }
  },
  turtle() {},
};
EARS3.cat = EARS3.fox; EARS3.crow = EARS3.bird;

const TAIL3 = { // [pivot, builder]
  fox: [[0, 12, -14], (b, s) => { b.add(SPH, s.body, { p: [0, 22, -30], s: [10.5, 11, 21], r: [.75, 0, 0] }).add(SPH, s.belly, { p: [0, 36, -43], s: [8.4, 8.4, 12], r: [.9, 0, 0] }); }],
  cat: [[0, 10, -13], (b, s) => b.add(tube([[0, 10, -12], [0, 7, -26], [3, 20, -36], [0, 38, -33], [-3, 46, -38]], 4, 3.2, 20), s.body).add(SPL, s.body, { p: [-3, 46.5, -38], s: 3.4 })],
  mouse: [[0, 8, -14], (b, s) => b.add(tube([[0, 8, -12], [0, 4, -26], [6, 8, -36], [2, 18, -44]], 2.4, 1, 18, 6), s.inner)],
  otter: [[0, 9, -13], (b, s) => b.add(tube([[0, 11, -9], [0, 5, -24], [0, 3, -44]], 8.5, 2, 12), s.body, { s: [1.15, 1, 1] })],
  rabbit: [[0, 12, -15], (b, s) => b.add(SPL, s.belly, { p: [0, 13, -18], s: 7.5 })],
  bird: [[0, 14, -13], (b, s) => { for (const a of [-.4, 0, .4]) b.add(SPL, s.dark, { p: [Math.sin(a) * 14, 19, -14 - Math.cos(a) * 10], s: [4.4, 2.6, 13], r: [.45, a + Math.PI * 0, 0], f: null }); }],
  bear: [[0, 10, -16], (b, s) => b.add(SPL, s.body, { p: [0, 12, -18], s: 5.5 })],
  boar: [[0, 14, -15], (b, s) => b.add(tube([[0, 14, -15], [2, 18, -22], [-2, 21, -24], [1, 25, -27]], 1.8, 1.1, 14, 5), s.dark)],
  deer: [[0, 13, -15], (b, s) => b.add(SPL, s.belly, { p: [0, 15, -18], s: [4.6, 7.5, 4.6], r: [-.5, 0, 0] })],
  turtle: [[0, 20, -8], (b, s) => { b.add(SPH, s.dark, { p: [0, 21, -9], s: [24, 23, 17] }); for (const [x, y, r] of [[0, 23, 8.5], [-13, 29, 5.6], [13, 29, 5.6], [-13, 13, 5.6], [13, 13, 5.6], [0, 38, 5], [0, 7, 4.6]]) { const q = Math.sqrt(Math.max(0, 1 - (x / 24) ** 2 - ((y - 21) / 23) ** 2)); b.add(SPL, s.shell, { p: [x, y, -9 - 17 * q + .8], s: [r, r, 2.6], r: [(y - 21) * .035, x * .045, 0], out: .6 }); } }],
};
TAIL3.owl = TAIL3.crow = TAIL3.bird; TAIL3.hedgehog = [[0, 16, -8], (b, s) => { b.add(SPH, s.dark, { p: [0, 19, -7], s: [18, 17, 13] }); for (let i = 0; i < 14; i++) { const x = (i % 5 - 2) * 7, y = 9 + Math.floor(i / 5) * 9; b.add(SPIKE, s.dark, { p: [x, y, -20 + Math.abs(x) * .3], s: [4.4, 15, 4.4], r: [-1.35 + (y - 18) * .03, 0, -x * .05] }); } }];
TAIL3.ram = TAIL3.rabbit;

const WINGS3 = {
  moth(b, s, k) { b.add(SPH, s.dark, { p: [k * 32, 36, -11], s: [24, 18, 2.4], r: [0, k * .25, k * .5] }).add(SPL, s.belly, { p: [k * 35, 38, -9.6], s: [9, 8, 2.4], r: [0, k * .25, 0], out: 0 }).add(SPH, s.dark, { p: [k * 24, 15, -11], s: [15, 12, 2.2], r: [0, k * .25, k * -.5] }).add(SPL, s.belly, { p: [k * 25, 15, -9.6], s: [5, 5, 2], out: 0 }); },
  bat(b, s, k) { const g = new T.Shape([[0, 0], [12, 20], [44, 28], [37, 16], [38, 2], [27, 7], [23, -9], [13, -1], [0, -10]].map(([x, y]) => new T.Vector2(x * k, y))); b.add(new T.ExtrudeGeometry(g, { depth: 2, bevelEnabled: false }), s.dark, { p: [k * 9, 24, -12], r: [0, k * .2, 0] }); },
};

function face(h, s, kind) { // everything on the front of the head except the eyes
  const muzzle = (w, hh, d = 10, y = 40) => h.add(SPH, s.belly, { p: [0, y, 17], s: [w, hh, d], out: 0 }), nose = (c, w, y = 45, z = 26.5) => h.add(SPL, c, { p: [0, y, z], s: [w, w * .72, w * .7], out: 0 });
  const smile = (y = 38.5, z = 27.3) => { for (const x of [-2.6, 2.6]) h.add(ring(2.6, .62, Math.PI, 5, 8), INK, { p: [x, y, z - .2], r: [.25, 0, Math.PI], out: 0 }); };
  const blush = () => both(k => h.add(SPL, '#ff8f9c', { p: onFace(k * 17, 42, -1.2), s: [4.8, 3.1, 1.8], r: [0, k * .7, 0], out: 0 })), whisk = () => both(k => { for (const d of [-.16, .12]) h.add(CYL, INK, { p: [k * 22, 40 + d * 14, 19], s: [.42, 15, .42], r: [0, k * .5, Math.PI / 2 + k * d], out: 0 }); });
  switch (kind) {
    case 'bird': case 'crow': case 'owl':
      if (kind === 'owl') both(k => { h.add(SPH, s.belly, { p: onFace(k * 10.5, 49, -3.4), s: [12.5, 13, 5], r: [0, k * .42, 0], out: .5 }); if (s.glasses) h.add(ring(11, 1, TAU, 6, 24), s.glasses, { p: [k * 11, 49, 26], r: [0, k * .3, 0], out: .5 }); });
      else h.add(SPH, s.belly, { p: [0, 40.5, 8], s: [19, 13, 15.4], out: 0 });
      h.add(CONE, s.beak || '#ffb02e', { p: [0, 43, 31], s: [6.6, 15, 4.6], r: [Math.PI / 2 + .16, 0, 0] }); blush(); break;
    case 'fox': both(k => h.add(SPH, s.belly, { p: [k * 11, 38.5, 11], s: [12.4, 9, 11.4], r: [0, 0, k * .28], out: 0 })); h.add(SPH, s.belly, { p: [0, 39, 20], s: [8.4, 6.6, 11.5], out: .6 }); nose(INK, 3.4, 42, 31); blush(); break;
    case 'frog': h.add(SPH, s.belly, { p: [0, 38, 6], s: [22, 11.5, 18.4], out: 0 }); h.add(tube([[-15, 44, 20], [-7, 40, 24.6], [0, 39, 25.6], [7, 40, 24.6], [15, 44, 20]], 1, 1, 16, 5), INK, { out: 0 }); blush(); break;
    case 'boar': h.add(CYL, s.inner, { p: [0, 42, 26], s: [10, 10, 7.6], r: [Math.PI / 2, 0, 0] }); both(k => h.add(SPL, INK, { p: [k * 3.8, 42.5, 31], s: [1.7, 2.7, 1], out: 0 }).add(CONE, '#fff4dd', { p: [k * 12, 40, 23], s: [2.8, 14, 2.8], r: [.2, 0, k * -.3] })); blush(); break;
    case 'turtle': case 'moth': smile(41, 24.6); blush(); break;
    case 'ram': h.add(SPH, s.dark, { p: [0, 45, 9], s: [17, 17, 18] }); nose('#e59a9a', 3.4, 43, 27); smile(38, 26.4); break;
    case 'otter': muzzle(15, 9.6, 11); nose(INK, 5, 45, 27.4); smile(38.4, 28); blush(); whisk(); break;
    case 'bear': muzzle(12, 9.4, 12); nose(INK, 4.6, 45, 28); smile(38.4, 28.6); blush(); break;
    case 'deer': muzzle(11, 8.6, 13); nose(INK, 4.4, 44.6, 29); smile(38.6, 29.6); blush(); for (const [x, y] of [[-9, 62], [2, 65], [11, 61], [-2, 58]]) h.add(SPL, s.belly, { p: onFace(x, y, -.6), s: [2.2, 2.2, 1.6], out: 0 }); break;
    default: muzzle(10.5, 7.8); nose(kind === 'hedgehog' ? INK : '#e8637a', kind === 'hedgehog' ? 4 : 3, 44.6, 26.6); smile(38.8, 26.8); blush(); if (kind !== 'hedgehog') whisk(); if (kind === 'rabbit') h.add(BOX, '#ffffff', { p: [0, 34.6, 25.6], s: [5, 4.6, 1.6], out: .4 });
  }
}
const eyeSpots = kind => kind === 'frog' ? both2(13, 67, 15.6) : kind === 'ram' ? both2(8.5, 50, 26) : both2(10, 49, onFace(10, 49, -.6)[2]);
const both2 = (x, y, z) => [[-x, y, z], [x, y, z]];

function maskParts(h, s) { // a bone mask, tapering to a chin
  const bend = v => { if (v.y < 47) { const t = (47 - v.y) / 20; v.x *= 1 - t * .5; v.y -= t * 5; } };
  h.add(SPH, '#f7efe2', { p: [0, 48, 17], s: [23.5, 19, 13.5], f: bend }); both(k => h.add(SPH, INK, { p: [k * 9.4, 48, 27], s: [6.8, 5.6, 4], r: [0, k * .35, k * -.4], out: 0 }).add(SPL, s.eye || '#ff3b46', { p: [k * 9, 48, 30.3], s: 2.4, out: 0, glow: 2.4 }));
  for (const x of [-6, 0, 6]) h.add(SPL, '#d92b3f', { p: [x, 60.5 - Math.abs(x) * .25, 26.2 - Math.abs(x) * .1], s: [1.4, 4.4, 1.6], r: [-.5, 0, -x * .05], out: 0 }); h.add(BOX, INK, { p: [0, 33.6, 28], s: [9, 1.3, 1.4], out: 0 });
}
const HATS3 = {
  crown(h) { h.add(lathe([[17, 66], [18, 70], [19, 76]], 20), '#e8b84a', { out: 1 }).add(lathe([[17, 76], [16, 71], [15.5, 66]], 20), '#a8752a', { out: 0 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + Math.PI / 2; h.add(CONE, '#e8b84a', { p: [Math.cos(a) * 18.4, 82, Math.sin(a) * 18.4], s: [6.4, 18, 3], r: [0, -a + Math.PI / 2, 0] }).add(SPL, '#fff0b8', { p: [Math.cos(a) * 18.6, 92, Math.sin(a) * 18.6], s: 2.6, out: .6 }); } h.add(SPL, '#d92b3f', { p: [0, 73, 19.6], s: [4, 4.8, 2.6], glow: 1.5 }); },
  leaf(h) { h.add(SPL, '#5fae57', { p: [5, 78, 2], s: [6.4, 12, 2], r: [.2, .3, -.6] }); },
  cap(h) { h.add(lathe([[32, 63], [33, 68], [26, 82], [13, 91], [.1, 94]], 20), '#d4508c').add(lathe([[.1, 66], [16, 65], [32, 63]], 20), '#ffc3dc', { out: 0 }); for (const [a, e, r] of [[1.5, .45, 5.4], [.4, .7, 4.6], [2.7, .75, 5], [4, .5, 5.4], [5.2, .6, 4.6], [1.6, 1.2, 5]]) h.add(SPL, '#ffd6ec', { p: [Math.cos(a) * Math.cos(e) * 32, 65 + Math.sin(e) * 28, Math.sin(a) * Math.cos(e) * 32], s: [r, r * .75, r], out: 0, glow: 1.2 }); },
  lily(h) { h.add(new T.CylinderGeometry(25, 23, 3.4, 26, 1), '#6fae5a', { p: [0, 69.5, 0], f: v => { v.y += Math.sin(Math.atan2(v.z, v.x) * 5) * Math.hypot(v.x, v.z) * .05; } }); for (const [n, l, t, col] of [[7, 8, 1.05, '#ff9db0'], [5, 8, .55, '#ffc3d0']]) for (let i = 0; i < n; i++) { const a = i / n * TAU; h.add(SPL, col, { p: [Math.sin(a) * Math.sin(t) * 8, 72 + Math.cos(t) * 8, Math.cos(a) * Math.sin(t) * 8], s: [3.6, l, 2.2], r: [t * Math.cos(a), 0, -t * Math.sin(a)], out: .6 }); } h.add(SPL, '#ffd166', { p: [0, 75, 0], s: [3.6, 4, 3.6], out: .5, glow: 1.3 }); },
  flower(h) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; h.add(SPL, '#ffd3e0', { p: [-17 + Math.cos(a) * 5, 66 + Math.sin(a) * 5, 13], s: [4.2, 4.2, 2], out: .6 }); } h.add(SPL, '#ffb02e', { p: [-17, 66, 14.6], s: 3, out: .4 }); },
};

const modelCache = new Map();
function parts(s, masked) { // geometry for one spec, built once
  const key = JSON.stringify(s) + masked; if (modelCache.has(key)) return modelCache.get(key);
  const k = s.kind, robe = s.wear === 'robe', B = {}, out = { pivots: {}, geo: {} }, get = (n, p = [0, 0, 0]) => { out.pivots[n] = p; return B[n] = new Build(); };
  const body = get('body');
  if (robe) body.add(lathe([[.1, 0], [21, 0], [22, 3], [19, 14], [14, 27], [8, 34], [.1, 35]]), s.cloth, { s: [1, 1, .88] }).add(ring(21.6, 1.7), s.trim || '#d92b3f', { p: [0, 3.4, 0], r: [Math.PI / 2, 0, 0], s: [1, .88, 1], out: 0 }).add(SPL, s.trim || '#d92b3f', { p: [0, 15, 13.2], s: [2.2, 14, 4.4], r: [-.28, 0, 0], out: 0 });
  else body.add(lathe([[.1, 2], [13, 3], [18.5, 9], [18, 18], [13.5, 29], [7, 34], [.1, 35]]), s.body, { s: [1, 1, .9] }).add(SPH, s.belly, { p: [0, 14.5, 5.6], s: [13, 11.5, 12.4], out: 0 });
  if (s.wear === 'scarf') body.add(ring(14, 5.4, TAU, 8, 22), s.cloth, { p: [0, 30, 0], r: [Math.PI / 2, 0, 0], s: [1, .95, .8] });
  if (s.wear === 'cape') body.add(ring(13.4, 4, TAU, 8, 20), s.cloth, { p: [0, 30.5, 0], r: [Math.PI / 2, 0, 0] }).add(lathe([[23.5, 7], [22, 12], [18, 24], [13, 31]], 12, Math.PI * .62, Math.PI * .76), s.cloth, { s: [1, 1, .95] }).add(lathe([[12.4, 31], [17.2, 24], [21.2, 12], [22.7, 7]], 12, Math.PI * .62, Math.PI * .76), s.cloth, { s: [1, 1, .95], out: 0, f: null }).add(SPL, '#ffd166', { p: [0, 28.5, 16.4], s: [3.6, 3.6, 2.2], out: .6 });
  if (s.wear === 'apron') body.add(lathe([[18, 4], [19.8, 9], [19, 19], [14, 29]], 10, -.72, 1.44), s.cloth, { s: [1, 1, .95], out: .7 }).add(SPL, '#e8433f', { p: [0, 14, 18.6], s: [3, 3, 1.4], out: 0 });
  both(q => { const n = q < 0 ? 'legR' : 'legL', a = q < 0 ? 'armR' : 'armL', wing = /bird|owl|crow/.test(k);
    get(n, [q * 8, 8, 0]).add(SPH, s.feet || s.dark, { p: [q * 8.4, 4.4, 4], s: [6.6, 4.6, 9] });
    get(a, [q * 15.5, 27, 0]).add(SPH, robe ? s.cloth : s.wing || s.body, { p: [q * 19, 18, 1], s: wing ? [4, 12, 8.4] : [5.2, 10.4, 5.4], r: [0, 0, q * .32] }); if (!wing) B[a].add(SPL, robe ? s.body : s.dark, { p: [q * 21.6, 9.6, 1.6], s: 4.6, out: robe ? 1 : 0 });
    if (WINGS3[k]) WINGS3[k](get(q < 0 ? 'wingR' : 'wingL', [q * 8, 24, -10]), s, q); });
  if (s.blade) B.armR.add(SPL, '#fff8ea', { p: [-22, 12, 27], s: [1.6, 5.4, 24], f: v => { v.y += (v.z - 10) ** 2 * .006; } }).add(CYL, '#e8433f', { p: [-22, 11.6, 6], s: [2, 11, 2], r: [Math.PI / 2, 0, 0] }).add(SPL, '#ffd166', { p: [-22, 11.6, 12], s: [3.4, 3.4, 2.4], out: .6 });
  if (s.wear === 'scarf') get('scarf', [0, 30, -13]).add(tube([[0, 31, -12], [2, 29, -24], [-1, 23, -36], [2, 19, -47]], 5.4, 7, 14, 8), s.cloth, { s: [1.1, 1, 1], f: v => { v.x *= .55; } });
  if (TAIL3[k] && !robe || k === 'fox') TAIL3[k][1](get('tail', TAIL3[k][0]), s);
  if (robe && /mouse|crow/.test(k)) TAIL3[k][1](get('tail', TAIL3[k][0]), s);
  const head = get('head', [0, 32, 0]); head.add(SPH, s.body, { p: HC, s: HR }); EARS3[k] && EARS3[k](head, s); if (s.hat) HATS3[s.hat](head, s);
  if (masked) maskParts(head, s); else {
    face(head, s, k); const sp = eyeSpots(k), big = k === 'owl' ? 1.15 : 1;
    const open = get('eyes', sp.length ? [0, sp[0][1], 0] : [0, 0, 0]), happy = get('happy', [0, 32, 0]), brows = get('brows', [0, 32, 0]), mouth = get('mouth', [0, 37, 0]);
    sp.forEach(([x, y, z], i) => { if (k === 'owl') z += 2.6; const q = i ? 1 : -1; open.add(SPH, INK, { p: [x, y, z], s: [4.7 * big, 6.7 * big, 2.8], r: [0, q * .4, 0], out: 0 }).add(SPL, '#ffffff', { p: [x - 1.3, y + 2.6, z + 2.4], s: [2, 2.4, 1], out: 0, glow: 1.5 }).add(SPL, '#cfc4e6', { p: [x + 1.6, y - 3, z + 2.2], s: [1.1, 1.2, .8], out: 0 }); happy.add(ring(4.4, 1.25, Math.PI, 6, 12), INK, { p: [x, y - 1.6, z + 1.2], r: [0, q * .4, 0], out: 0 }); brows.add(BOX, INK, { p: [x, y + 8.6, z + .8], s: [11, 2.6, 2.6], r: [0, q * .35, q * .42], out: 0 }); });
    mouth.add(SPL, '#8e2440', { p: [0, 36.6, k === 'frog' ? 24.4 : k === 'fox' ? 29 : 25.6], s: [3.8, 3.6, 2.4], out: .4 });
  }
  for (const n in B) out.geo[n] = B[n].done(out.pivots[n]); modelCache.set(key, out); return out;
}

const INK_MAT = inkMat(1.7), HEADED = ['eyes', 'happy', 'brows', 'mouth'];
class Critter {
  constructor(spec, masked = false) {
    this.spec = spec; this.masked = masked; this.root = new T.Group(); this.lean = new T.Group(); this.root.add(this.lean); this.mat = toon(); this.ink = INK_MAT; this.j = {};
    const p = parts(spec, masked);
    for (const n in p.geo) { const g = new T.Group(), m = new T.Mesh(p.geo[n], this.mat); m.castShadow = true; g.add(m); if (!HEADED.includes(n)) { const o = new T.Mesh(p.geo[n], this.ink); g.add(o); } this.j[n] = g; g.position.set(...p.pivots[n]); g.userData.y = p.pivots[n][1]; }
    for (const n in this.j) { const g = this.j[n]; if (HEADED.includes(n)) { g.position.y -= 32; this.j.head.add(g); } else this.lean.add(g); }
    this.head = null; this.ph = rand(0, 9);
  }
  // heading is a map angle; attack runs 1 -> 0 through a swing
  pose({ t, x, y, z = 0, heading, run = 0, attack = 0, squash = 0, tilt = 0, flash = false, alpha = 1, mood, talk, blink, scale = 1, rest, dt = .016 }) {
    const j = this.j, s = this.spec, step = Math.sin((t + this.ph) * 13) * run, fly = !!j.wingL, breathe = Math.sin((t + this.ph) * 2.6), k = (s.size || 1) * scale * U;
    this.head = this.head == null || dt === 0 ? heading : turn(this.head, heading, 1 - Math.exp(-dt * 16));
    this.root.position.set(x * U, y3(x, y) + z * U, y * U); this.root.rotation.y = Math.PI / 2 - this.head; const q = squash - breathe * .012; this.root.scale.set(k * (1 + q), k * (1 - q), k * (1 + q));
    const hop = fly ? 9 + Math.sin((t + this.ph) * 5) * 3 : Math.abs(step) * 6; this.lean.position.y = hop; this.lean.rotation.set(tilt + run * .1, 0, step * .07);
    j.legL.rotation.x = step * .95; j.legR.rotation.x = -step * .95; if (fly) j.legL.rotation.x = j.legR.rotation.x = .5;
    j.armL.rotation.set(-step * .8, 0, .12 + breathe * .05); j.armR.rotation.set(step * .8, 0, -.12 - breathe * .05);
    if (rest) j.armR.rotation.set(1.15, 0, -.12);
    if (attack > 0) { const a = 1 - attack; j.armR.rotation.set(-2.3 + a * 2.6, .9 - a * 1.8, -.5); j.armL.rotation.set(-.9, 0, .5); this.lean.rotation.y = .5 - a * 1.1; } else this.lean.rotation.y = 0;
    j.head.rotation.set(breathe * .02 - tilt * .5 + (talk ? Math.sin(t * 11) * .045 : 0), Math.sin((t + this.ph) * .7) * .1 * (1 - run), -step * .05 + (talk ? Math.sin(t * 5) * .05 : 0));
    if (j.tail) j.tail.rotation.set(0, s.kind === 'turtle' ? 0 : Math.sin((t + this.ph) * 3.4) * .3, 0); if (j.scarf) j.scarf.rotation.set(-.25 + run * .5 + Math.sin(t * 9) * .1, Math.sin(t * 6) * .22, 0);
    if (fly) { const f = Math.sin((t + this.ph) * (s.kind === 'bat' ? 17 : 13)) * .65; j.wingL.rotation.y = f; j.wingR.rotation.y = -f; }
    if (j.eyes) { const shut = blink; j.eyes.visible = mood !== 'happy'; j.happy.visible = mood === 'happy'; j.brows.visible = mood === 'angry'; j.eyes.scale.y = shut ? .12 : 1; j.mouth.visible = !!talk; if (talk) j.mouth.scale.y = .35 + Math.abs(Math.sin(t * 14)) * .9; }
    if (this.mat.emissive) this.mat.emissive.setScalar(flash ? .9 : 0);
    const clear = alpha < .995; if (clear !== this.mat.transparent) { this.mat.transparent = clear; this.mat.needsUpdate = true; if (clear && this.ink === INK_MAT) { this.ink = INK_MAT.clone(); dress(this.ink, { outline: 1.7 }); this.ink.transparent = true; this.root.traverse(o => { if (o.material === INK_MAT) o.material = this.ink; }); } } this.mat.opacity = alpha; if (this.ink !== INK_MAT) this.ink.opacity = alpha;
    return this;
  }
  free() { this.root.removeFromParent(); this.mat.dispose(); if (this.ink !== INK_MAT) this.ink.dispose(); }
}

// ---------- portraits for the dialogue box, skill bar and friends book ----------
const Studio = {
  r: null, cast: new Map(),
  open() {
    this.r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); this.r.setPixelRatio(1); this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(24, 1, .1, 60);
    const sun = new T.DirectionalLight('#fff3dc', 1.9); sun.position.set(3, 5, 6); this.scene.add(sun, new T.HemisphereLight('#ffffff', '#a87fc0', 1.55));
  },
  shot(w, h, draw) { if (!this.r) this.open(); this.r.getSize(this.v || (this.v = new T.Vector2())); if (this.v.x !== w || this.v.y !== h) this.r.setSize(w, h, false); this.cam.aspect = w / h; draw(this.scene, this.cam); this.cam.updateProjectionMatrix(); this.r.render(this.scene, this.cam); return this.r.domElement; },
  who(spec) { const k = JSON.stringify(spec); if (!this.cast.has(k)) this.cast.set(k, new Critter(spec)); return this.cast.get(k); },
};
function portrait(canvas, spec, o = {}) {
  const c = canvas.getContext('2d'), w = canvas.width, m = Studio.who(spec), t = o.t === undefined ? .3 : o.t;
  const img = Studio.shot(w, w, (sc, cam) => { sc.add(m.root); m.pose({ x: 0, y: 0, heading: Math.PI / 2 - .32, t, mood: o.mood, talk: o.talk, blink: o.blink, scale: 1 / (spec.size || 1), dt: 0 }); m.root.position.set(0, 0, 0); const tall = spec.kind === 'rabbit' ? .28 : spec.hat || spec.kind === 'fox' || spec.kind === 'cat' ? .1 : 0; cam.position.set(.4, 1.55 + tall, 6.1 + tall * 2); cam.lookAt(0, 1.16 + tall, 0); });
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, w); c.drawImage(img, 0, 0); m.root.removeFromParent();
}
function groupPortrait(canvas, back, front) {
  const w = canvas.width, h = canvas.height, all = []; [[back, -1.5], [front, .5]].forEach(([row, z]) => row.forEach((spec, i) => { const m = new Critter(spec); all.push(m); m.pose({ x: 0, y: 0, heading: Math.PI / 2, t: i, mood: 'happy', scale: 1.05, dt: 0 }); m.root.position.set((i - (row.length - 1) / 2) * 1.85, z < 0 ? .75 : 0, z); }));
  const img = Studio.shot(w, h, (sc, cam) => { all.forEach(m => sc.add(m.root)); cam.position.set(0, 3.1, 11.2); cam.lookAt(0, 1.45, 0); }); const c = canvas.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.drawImage(img, 0, 0); all.forEach(m => m.free());
}
