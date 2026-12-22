// Shared helpers. Game logic runs on a flat map in "steps" (x east, y south); U turns steps into 3D units.
const INK = '#23122b', TAU = Math.PI * 2, U = 1 / 40;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const turn = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t; // lerp between angles the short way
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
function seeded(s) {
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Scenery is referred to by name; scenery.js holds the matching 3D models.
const SPR = {
  hearth: ['hearth0', 'hearth1', 'hearth2'], ember: ['ember0', 'ember1', 'ember2', 'ember3'], frost: ['frost0', 'frost1', 'frost2'],
  glow: ['glow0', 'glow1', 'glow2'], marsh: ['marsh0', 'marsh1', 'marsh2'], thorn: ['thorn0', 'thorn1', 'thorn2'],
  rock: { hearth: 'rock-hearth', ember: 'rock-ember', frost: 'rock-frost', glow: 'rock-glow', marsh: 'rock-marsh', court: 'rock-court' },
  small: { hearth: ['tuft-hearth', 'tuft-hearth', 'tuft-hearth', 'bloom-white', 'bloom-pink'], ember: ['tuft-ember', 'tuft-ember', 'leaf-red', 'leaf-gold'], frost: ['tuft-frost', 'drift', 'bloom-ice'], glow: ['tuft-glow', 'cap-teal', 'cap-pink'], marsh: ['tuft-marsh', 'reed', 'tuft-marsh'], court: ['tuft-court', 'cap-red'] },
};
