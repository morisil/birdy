// DOM layer: heads-up display, dialogue box, friends book, screens. Also saving.
const $ = s => document.querySelector(s);
const KEY = 'birdy-hollow-crown';
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode: play on without a save */ } }
function load(from) { let d = from; if (!d || !d.v) try { d = JSON.parse(localStorage.getItem(KEY)); } catch { d = null; } if (d && d.v === 1) { const n = NEW_SAVE(); S = { ...n, ...d, up: { ...n.up, ...d.up } }; return true; } return false; }

const HEART = '<svg viewBox="0 0 32 30"><path d="M16 27C4 18 2 13 3 8c1-5 9-7 13 0 4-7 12-5 13 0 1 5-1 10-13 19z"/></svg>';
const UI = {
  calm: matchMedia('(prefers-reduced-motion: reduce)').matches, seen: {},
  refresh() { // rebuild the skill bar
    $('#skills').innerHTML = [0, 1, 2, 3].map(i => S.equip[i] ? `<button data-i="${i}" aria-label="${SKILLS[FRIENDS[S.equip[i]].skill].name}" title="${SKILLS[FRIENDS[S.equip[i]].skill].name}"><canvas width="144" height="144"></canvas><i></i><kbd>${i + 1}</kbd></button>` : `<button class="none" tabindex="-1" aria-label="Empty skill slot"><kbd>${i + 1}</kbd></button>`).join('');
    document.querySelectorAll('#skills button[data-i]').forEach(b => { const i = +b.dataset.i; portrait(b.querySelector('canvas'), FRIENDS[S.equip[i]].spec, { low: 1.02 }); b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); cast(i); }; });
    this.seen = {};
  },
  put(k, v, f) { if (this.seen[k] !== v) { this.seen[k] = v; f(v); } }, // touch the DOM only when a value changed
  frame() {
    const mh = maxHp();
    this.put('hp', P.hp + '/' + mh, () => { $('#hearts').innerHTML = Array.from({ length: mh }, (_, i) => i < P.hp ? HEART.replace('<svg', '<svg class="on"') : HEART).join(''); $('#hearts').ariaLabel = `${P.hp} of ${mh} hearts`; });
    this.put('bond', Math.round(P.bond / maxBond() * 100), v => { $('#bond i').style.width = v + '%'; });
    this.put('emb', S.embers, v => { $('#embers b').textContent = v; });
    this.put('obj', objectives().map(o => o.text).join('\n'), v => { $('#track ul').innerHTML = v.split('\n').filter(Boolean).map(t => `<li>${t}</li>`).join(''); });
    const b = G.arena && G.arena.boss; this.put('bn', b ? b.def.name : '', v => { $('#boss').hidden = !v; $('#boss span').textContent = v; }); if (b) this.put('bh', Math.max(0, b.hp / b.max * 100).toFixed(1), v => { $('#boss i').style.width = v + '%'; });
    S.equip.forEach((id, i) => { const k = SKILLS[FRIENDS[id].skill], el = $('#skills').children[i]; this.put('cd' + i, Math.ceil(clamp((P.cds[id] || 0) / k.cd, 0, 1) * 40), v => { el.querySelector('i').style.height = v * 2.5 + '%'; }); this.put('poor' + i, P.bond < k.cost, v => el.classList.toggle('poor', v)); });
    this.put('mode', G.mode, v => $('#hud').classList.toggle('talking', v === 'dialog')); const it = G.mode === 'play' ? G.near : null; this.put('pr', it ? it.label : '', v => { $('#prompt').hidden = !v; $('#prompt span').textContent = v; });
  },
  hurt() { const h = $('#hurt'); h.classList.add('on'); setTimeout(() => h.classList.remove('on'), 60); },
  lowBond() { const b = $('#bond'); b.classList.remove('low'); void b.offsetWidth; b.classList.add('low'); num(P.x, P.y - 80, 'Land hits to fill your bond', '#7fd6b4'); },
  banner(t, s) { const b = $('#banner'); b.querySelector('h2').textContent = t; b.querySelector('p').textContent = s; b.classList.add('on'); clearTimeout(this.bt); this.bt = setTimeout(() => b.classList.remove('on'), 2600); },
  fell(n) { $('#fell').hidden = false; $('#fell p').textContent = (S.friends.length ? `${FRIENDS[S.friends[S.friends.length - 1]].name} carries you home to the fire.` : 'Someone kind carries you home to the fire.') + (n ? ` ${n} embers were lost on the way.` : ''); },
  rise() { $('#fell').hidden = true; },

  // --- dialogue ---
  talk: null,
  show(id, text, opts, mood) {
    const spec = id === 'fawn' ? FAWN : id ? FRIENDS[id].spec : null, box = $('#talk'); box.hidden = false; box.classList.toggle('solo', !spec); $('#banner').classList.remove('on');
    box.querySelector('h3').textContent = id === 'fawn' ? (S.fawn ? 'Fennel' : 'A small fawn') : id ? FRIENDS[id].name : ''; const p = box.querySelector('p'), o = box.querySelector('.opts'); p.textContent = ''; o.innerHTML = ''; box.querySelector('small').hidden = !!opts; box.querySelector('small').textContent = document.body.classList.contains('touch') ? 'Tap to continue' : 'Space to continue';
    return new Promise(done => {
      this.talk = { spec, text, n: 0, born: performance.now(), mood, voice: id && FRIENDS[id] ? FRIENDS[id].voice : 480, p, opts, done };
      if (opts) opts.forEach((t, i) => { const b = document.createElement('button'); b.textContent = t; b.onclick = e => { e.stopPropagation(); this.choose(i); }; o.append(b); if (!i) b.focus({ preventScroll: true }); });
    });
  },
  choose(i) { const k = this.talk; if (!k || performance.now() - k.born < 260) return; this.talk = null; Sound.coin(); k.done(i); },
  advance() { const k = this.talk; if (!k || k.opts) return; if (k.n < k.text.length) { if (performance.now() - k.born > 120) { k.n = k.text.length; k.p.textContent = k.text; } } else { this.talk = null; k.done(); } },
  tickTalk(dt, t) { const k = this.talk; if (!k) return; const before = Math.floor(k.n); k.n = Math.min(k.text.length, k.n + dt * 48); const now = Math.floor(k.n); if (now !== before) { k.p.textContent = k.text.slice(0, now); if (now % 3 === 0 && /\w/.test(k.text[now - 1])) Sound.blip(k.voice); } if (k.spec) portrait($('#talk canvas'), k.spec, { t, talk: k.n < k.text.length, mood: k.mood, blink: t % 3.4 < .12, low: 1.02 }); },
  endTalk() { this.talk = null; $('#talk').hidden = true; if (document.activeElement) document.activeElement.blur(); },

  // --- screens ---
  book() {
    if (G.mode !== 'play') return; G.mode = 'menu'; $('#book').hidden = false;
    const draw = () => {
      $('#bookNote').textContent = `${S.friends.length} of 9 friends. Carry up to four skills, and pick one friend to walk with you.`;
      $('#cards').innerHTML = Object.entries(FRIENDS).map(([id, f]) => { const y = isFriend(id), m = S.met.includes(id), k = SKILLS[f.skill]; return `<article class="${y ? 'yes' : ''}"><canvas width="168" height="168" data-id="${id}"></canvas><div><h3>${m || y ? f.name : 'A stranger'}</h3>${y ? `<b>${k.name}, ${k.cost} bond</b><p>${k.text}</p>` : `<p>${m ? f.how : 'Somewhere in ' + REGION[f.region].name}.</p>${m ? `<b>Teaches ${k.name}</b>` : ''}`}</div>${y ? `<div class="row"><button data-eq="${id}" aria-pressed="${S.equip.includes(id)}">${S.equip.includes(id) ? 'Skill in slot ' + (S.equip.indexOf(id) + 1) : 'Carry skill'}</button><button data-mate="${id}" aria-pressed="${S.mate === id}">${S.mate === id ? 'Walking with you' : 'Walk together'}</button></div>` : ''}</article>`; }).join('');
      document.querySelectorAll('#cards canvas').forEach(c => { const id = c.dataset.id, seen = isFriend(id) || S.met.includes(id); if (!seen) flashAll(c, FRIENDS[id].spec); else portrait(c, FRIENDS[id].spec, { mood: isFriend(id) ? 'happy' : null }); });
      document.querySelectorAll('[data-eq]').forEach(b => { b.onclick = () => { const id = b.dataset.eq, i = S.equip.indexOf(id); if (i >= 0) S.equip.splice(i, 1); else { if (S.equip.length === 4) S.equip.shift(); S.equip.push(id); } save(); this.refresh(); draw(); $(`[data-eq=${id}]`).focus(); }; });
      document.querySelectorAll('[data-mate]').forEach(b => { b.onclick = () => { const id = b.dataset.mate; S.mate = S.mate === id ? null : id; save(); draw(); $(`[data-mate=${id}]`).focus(); }; });
    };
    draw(); $('#book [data-close]').focus();
  },
  pause() { if (G.mode !== 'play') return; G.mode = 'menu'; $('#pause').hidden = false; $('#pause button').focus(); save(); },
  close() { for (const s of ['#book', '#pause', '#end']) $(s).hidden = true; if (G.mode === 'menu') G.mode = 'play'; if (document.activeElement) document.activeElement.blur(); },
  newFriend(id) {
    const f = FRIENDS[id], k = SKILLS[f.skill], c = $('#card'); c.hidden = false; portrait(c.querySelector('canvas'), f.spec, { mood: 'happy', low: 1 });
    c.querySelector('h2').textContent = `${f.name} is your friend`; const p = c.querySelectorAll('p'), slot = S.equip.indexOf(id); p[0].textContent = `${f.name} moves to the hearth and shares a skill with you.`; c.querySelector('h3').textContent = k.name; p[1].textContent = k.text + (slot >= 0 ? ` Press ${slot + 1} to use it.` : ' Open the friends book to carry it.');
    return new Promise(done => { const b = c.querySelector('button'); b.onclick = () => { c.hidden = true; b.blur(); done(); }; setTimeout(() => b.focus(), 350); });
  },
  victory() {
    G.mode = 'menu'; S.fawn = true; save(); const e = $('#end'); e.hidden = false; const c = e.querySelector('canvas').getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 720, 300);
    const all = [...S.friends.map(id => FRIENDS[id].spec), FAWN], half = Math.ceil(all.length / 2), front = all.slice(half); front.splice(front.length >> 1, 0, { ...BIRDY, size: 1 });
    for (const [row, y, k] of [[all.slice(0, half), 168, 1.3], [front, 288, 1.4]]) row.forEach((sp, i) => { c.save(); c.translate(360 + (i - (row.length - 1) / 2) * 114, y); critter(c, sp, { t: i, scale: k, mood: 'happy' }); c.restore(); });
    const m = Math.floor(S.time / 60); e.querySelector('p').textContent = `${S.freed} animals freed and ${S.friends.length + 1} friends made in ${m} minute${m === 1 ? '' : 's'}. Tonight the whole forest sings around one fire.`; e.querySelector('button').focus();
  },
};
function flashAll(cv, spec) { portrait(cv, spec); const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#8b6d97'; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over'; }
const say = async (id, lines, mood) => { for (const t of lines) await UI.show(id, t, null, mood); };
const ask = (id, q, opts) => UI.show(id, q, opts);
