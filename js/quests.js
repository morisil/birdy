// Conversations, friend tasks, duels and the ending.
const Q = id => S.quest[id], isFriend = id => S.friends.includes(id);
const NEED = 4; // friends needed before the gate will open
const gateOpen = () => S.seals.length === 4 && S.friends.length >= NEED;
let bellGame = null;

const ACCEPT = {
  clover: ['My carrots! My radishes! You saved them all!', 'I have nothing grand to give. Only tea, and me. Will you have us both?', 'Then it is settled. We are friends, Birdy. Nobody can put a mask on that.'],
  bramble: ['Five perfect caps. And you did not eat a single one. I am impressed.', 'Most folk keep away from my prickles. You walked right up.', 'I accept you, Birdy. Where you go, my quills go too.'],
  otto: ['That is it! That is my river song, note for note!', 'A friend is someone who listens. You listened.', 'So we are friends now. Whistle, and the river will come running.'],
  pip: ['Dot! Button! Crumb! You are all here!', 'I was so scared, and you brought them back. All of them.', 'We are small, but there are lots of us. We are your friends now. All four!'],
  hoot: ['Correct! All three. Splendid. Hoo-hoo!', 'I have asked those riddles for forty years. The answer to the last one was the point.', 'I would be honoured to call you my friend. Take my Hush. Use it when the world is too loud.'],
  rusk: ['Ha! Stop, stop. You have beaten me fair and square.', 'I promised my flame to whoever could out-dance me. I did not expect someone knee-high.', 'My fire is yours, friend. Let us burn that crown together.'],
  sable: ['Enough. I yield. I did not even hear your last step.', 'I trust nobody. That was the rule. You are going to be the exception.', 'Friends, then. If you need me, look at your own shadow.'],
  juno: ['HA HA! Down goes the mountain! I yield, I yield!', 'You are the size of my nose, and you did not back away once.', 'Come here. Bear hug. There. We are friends for good, and friends share their strength.'],
  dumpling: ['Oof. So this is what losing feels like. It is rather soft.', 'Two hundred years, and nobody ever got through my shell. You did it by not giving up.', 'I accept you, little friend. My shell is your shell.'],
};
const CHAT = {
  clover: ['The kettle is always on.', 'I planted a row of sunflowers. They made me think of you.'], bramble: ['Mind the prickles. Hugs only from the front.', 'Did you know glowcaps hum if you are quiet?'],
  otto: ['Dum, dee, dum… oh, hello!', 'The river says you are doing well.'], pip: ['Crumb wants to be a knight now. Look what you started.', 'Four mice, one scarf. We take turns.'],
  hoot: ['What gets bigger the more friends you have? A campfire circle!', 'I am reading a book about birds. You are not in it. Yet.'], rusk: ['Care for a rematch? No? Another day.', 'Keep your elbows in. Do you have elbows?'],
  sable: ['I was here the whole time.', 'The fire is acceptable.'], juno: ['Eat more! You are all feathers!', 'I arm-wrestled the shrine. I won.'], dumpling: ['Slow down. The fire is not going anywhere.', 'I have been standing here for an hour. Lovely hour.'],
};

const TALK = {
  async clover() {
    const q = Q('clover');
    if (!q) {
      await say('clover', ['Oh! You are awake! And you have no mask. How wonderful!', 'I am Clover. The Hollow King has been putting bone masks on everybody. Once it is on, you forget your own name.', 'Right now four masked pests are trampling my garden, just to the south-east.', 'If you chase them off, I will be your friend. And friends here share what they are good at.']);
      if (await ask('clover', 'Will you help me save the garden?', ['Of course I will', 'Not yet']) === 0) { S.quest.clover = { n: 0 }; await say('clover', ['Thank you! Swing at the mask and it will break. The animal under it will be just fine.']); save(); }
    } else if (q.n >= 4) await befriend('clover'); else await say('clover', [`They are still in my garden! ${4 - q.n} to go.`]);
  },
  async bramble() {
    const q = Q('bramble');
    if (!q) {
      await say('bramble', ['Careful. Prickles.', 'I am Bramble. I make medicine for whoever wakes up from the masks. But I have run out of glowcaps.', 'Five good ones grow around this wood. They glow blue. The masked ones have made it too dangerous for me.']);
      if (await ask('bramble', 'Bring me five glowcaps, and I will know you are a friend.', ['I will find them', 'Maybe later']) === 0) { S.quest.bramble = { got: [] }; save(); }
    } else if (q.got.length >= 5) await befriend('bramble'); else await say('bramble', [`You have ${q.got.length} of five. Look for the blue glow.`]);
  },
  async pip() {
    const q = Q('pip');
    if (!q) {
      await say('pip', ['Please, have you seen three little mice?', 'I am Pip. When the masked boars came, we ran. I ran one way and my little ones ran the other.', 'Dot, Button and Crumb. They will be hiding. They will follow you if you ask nicely.']);
      if (await ask('pip', 'Will you bring them home to me?', ['I will bring them home', 'I cannot right now']) === 0) { S.quest.pip = { got: [] }; save(); }
    } else if (q.got.length >= 3) await befriend('pip'); else await say('pip', [`${3 - q.got.length} still out there. Please hurry!`]);
  },
  async otto() {
    if (!Q('otto')) await say('otto', ['Shh! Listen. Hear that? No? Exactly!', 'I am Otto. I hung four bells round this pond to play my river song. The King hates music, and now nobody dares to ring them.', 'I will hum the tune and the bells will light up. Then you ring them in the same order.']);
    if (await ask('otto', 'Shall I hum it for you?', ['I am listening', 'Later']) === 0) { S.quest.otto = S.quest.otto || {}; bellGame = { song: S.quest.otto.song || (S.quest.otto.song = Array.from({ length: 5 }, () => Math.floor(Math.random() * 4))), show: 0, t: .8, at: 0, bad: 0 }; save(); }
  },
  async hoot() {
    await say('hoot', S.met.includes('hoot2') ? ['Back for another try? Good. Giving up is the only wrong answer.'] : ['Hoo! A visitor! And one with a mind of their own!', 'I am Professor Hoot. The masks cannot abide a riddle. They have no room for a question.', 'Answer three, and you will have a friend in me.']);
    if (!S.met.includes('hoot2')) S.met.push('hoot2');
    if (await ask('hoot', 'Are you ready?', ['Ask away', 'I need to think']) !== 0) return;
    const R = [['I have a bed but never sleep, and a mouth but never eat. What am I?', ['A bear in winter', 'A river', 'A garden'], 1], ['The more of me you take, the more you leave behind. What am I?', ['Footsteps', 'Berries', 'Feathers'], 0], ['Share me and I double. Nobody can buy me, and no mask can hide me. What am I?', ['A secret', 'A crown', 'Friendship'], 2]];
    for (const [q, a, ok] of R) { if (await ask('hoot', q, a) !== ok) { Sound.sad(); await say('hoot', ['Not quite! Have a little walk, turn it over in your head, and ask me again.']); return; } Sound.bell(ok); }
    await befriend('hoot');
  },
};
const DUEL = {
  rusk: ['Well, well. A bird with a blade. I am Rusk.', 'I have turned down kings and captains. I only stand beside someone who can keep up with me.', 'Beat me in the ring and my fire is yours. No hard feelings either way.'],
  sable: ['You walk loudly.', 'I am Sable. The King offered me a mask. I offered him a scar.', 'You want me on your side? Then land the last hit. I do not follow anyone I can catch.'],
  juno: ['HO! A snack with a sword! I joke, I joke. I am Juno!', 'A bear gives her friendship to those who stand their ground.', 'Push me out of my own ring, little one, and I will carry your banner up any mountain!'],
  dumpling: ['Hello. I am Dumpling. I have never lost a fight. I have never hurried, either.', 'Many have asked me to join them. They all grew tired and went home.', 'Show me that you will not. When my shell is closed, wait. Then strike.'],
};
async function talk(id) {
  const f = FRIENDS[id]; if (!S.met.includes(id)) S.met.push(id);
  G.mode = 'dialog'; f.face = P.x < npcPos(id).x ? -1 : 1;
  if (isFriend(id)) {
    const with_ = S.mate === id, c = await ask(id, pick(CHAT[id]), [with_ ? 'Rest here for now' : 'Walk with me', 'See you soon']);
    if (c === 0) { S.mate = with_ ? null : id; save(); UI.refresh(); }
  } else if (f.type === 'duel') {
    if (!S.met.includes(id + '!')) { await say(id, DUEL[id]); S.met.push(id + '!'); }
    if (await ask(id, 'Shall we duel?', ['Draw your blade', 'Not today']) === 0) { UI.endTalk(); G.mode = 'play'; startDuel(id); return; }
  } else await TALK[id]();
  UI.endTalk(); if (G.mode === 'dialog') G.mode = 'play';
}
async function befriend(id) {
  const f = FRIENDS[id];
  await say(id, ACCEPT[id].slice(0, 2)); await ask(id, 'Will you be my friend, Birdy?', ['Friends!']); await say(id, ACCEPT[id].slice(2), 'happy');
  S.friends.push(id); if (S.equip.length < 4) S.equip.push(id); if (!S.mate) S.mate = id; P.hp = maxHp(); P.bond = maxBond(); if (id === 'pip') lostTrail.length = 0;
  const at = npcOld(id); burst(at.x, at.y - 30, 50, ['#ff9db0', '#ffd166', '#fff', '#e8433f'], { spd: 330, r: 7, life: 1.2, up: 90 });
  Sound.friend(); UI.endTalk(); save(); UI.refresh(); await UI.newFriend(id); checkGate();
}
const npcOld = id => ({ x: FRIENDS[id].x, y: FRIENDS[id].y });
function npcPos(id) { // friends move to the hearth
  if (!isFriend(id)) return npcOld(id); const i = Object.keys(FRIENDS).indexOf(id), a = -Math.PI * .95 + i / 8 * Math.PI * 1.45; return { x: HUB.x + Math.cos(a) * 190, y: HUB.y + Math.sin(a) * 150 + 10 };
}
async function duelWon(id, e) {
  G.mode = 'dialog'; G.stop = .25; shake(12); burst(e.x, e.y - 30, 30, ['#fff', '#ffd166'], { spd: 300 }); Object.assign(P, { x: FRIENDS[id].x - 90, y: FRIENDS[id].y + 10, face: 1, kx: 0, ky: 0 }); FRIENDS[id].face = -1;
  await befriend(id); UI.endTalk(); G.mode = 'play';
}
async function duelLost() {
  const id = G.arena.id; G.arena = null; G.en = G.en.filter(e => !e.duel); G.shots = []; G.zones = []; P.hp = maxHp(); P.x = FRIENDS[id].x - 90; P.y = FRIENDS[id].y + 10; G.mode = 'dialog'; Sound.sad();
  await say(id, ['That is enough. You fought with heart. Catch your breath, and ask me again when you are ready.']); UI.endTalk(); G.mode = 'play';
}
function checkGate() { if (gateOpen() && World.thorns.length && !World.thorns[0].open) { World.thorns.forEach(t => { t.open = true; }); World.solids = World.solids.filter(s => !s.gate); setTimeout(() => UI.banner('The court gate is open', 'The Hollow King waits in the north'), 3600); } }

function questKill(tag) { const q = Q(tag); if (q && q.n < 4) { q.n++; if (q.n === 4) UI.banner('The garden is safe', 'Go back to Clover'); save(); } }
const lostTrail = []; // little mice following Birdy
function updateQuests(dt) {
  const q = Q('clover'); if (q && q.n < 4 && !isFriend('clover') && dist(P, GARDEN) < 800) { const alive = G.en.filter(e => e.tag === 'clover').length; for (let i = alive + q.n; i < 4; i++) spawn(E.vole, GARDEN.x + rand(-100, 100), GARDEN.y + rand(-70, 70), { tag: 'clover', pack: true, hp: 24 }); }
  const b = Q('bramble'); if (b && !isFriend('bramble')) GLOWCAPS.forEach((g, i) => { if (!b.got.includes(i) && dist(P, g) < 46) { b.got.push(i); Sound.coin(); burst(g.x, g.y - 15, 16, ['#7ff5e4', '#fff']); num(g.x, g.y - 60, `Glowcap ${b.got.length} of 5`, '#7ff5e4', 1.2); if (b.got.length === 5) UI.banner('Basket full', 'Go back to Bramble'); save(); } });
  const p = Q('pip'); if (p && !isFriend('pip')) { while (lostTrail.length < p.got.length) lostTrail.push({ x: P.x, y: P.y, run: 0, face: 1 }); let lead = P; for (const m of lostTrail) { const d = dist(m, lead); m.run = Math.max(0, m.run - dt * 6); if (d > 700) { m.x = lead.x; m.y = lead.y; } if (d > 42) { const a = angTo(m, lead), v = Math.min(340, (d - 42) * 8); m.x += Math.cos(a) * v * dt; m.y += Math.sin(a) * v * dt; m.run = 1; m.face = Math.cos(a) < 0 ? -1 : 1; } lead = m; } }
  for (const c of BELLS) c.lit = Math.max(0, c.lit - dt * 2);
  const g = bellGame; if (g) {
    if (g.show < g.song.length) { if ((g.t -= dt) <= 0) { const i = g.song[g.show++]; BELLS[i].lit = 1; Sound.bell(i); g.t = .75; if (g.show === g.song.length) UI.banner('Your turn', 'Ring the bells in the same order'); } }
    if (dist(P, POND) > 900) bellGame = null;
  }
  for (const [id, c] of Object.entries(CAMPS)) if (!G.arena && !S.seals.includes(id) && dist(P, c) < c.r - 60) startCamp(id);
  if (!G.arena && gateOpen() && !S.won && dist(P, COURT) < COURT.r - 90) startKing();
  if (!G.arena) for (const k of World.packs) { // wandering patrols
    const d = dist(P, k); k.wait -= dt;
    if (!k.live && k.wait <= 0 && d < 900 && d > 480) { k.live = true; const mobs = CAMPS[k.id].mobs, n = 2 + (S.seals.length > 1 ? 1 : 0); for (let i = 0; i < n; i++) spawn(E[pick(mobs)], k.x + rand(-80, 80), k.y + rand(-80, 80), { pack: k }); }
    else if (k.live && !G.en.some(e => e.pack === k)) { k.live = false; k.wait = 75; }
    else if (k.live && d > 1500) { G.en = G.en.filter(e => e.pack !== k); k.live = false; k.wait = 5; }
  } else for (const k of World.packs) if (k.live && !G.en.some(e => e.pack === k)) { k.live = false; k.wait = 30; }
}
async function ringBell(i) {
  BELLS[i].lit = 1; Sound.bell(i); const g = bellGame; if (!g || g.show < g.song.length || isFriend('otto')) return;
  if (g.song[g.at] === i) { if (++g.at === g.song.length) { bellGame = null; G.mode = 'dialog'; Object.assign(P, { x: FRIENDS.otto.x + 70, y: FRIENDS.otto.y + 30 }); await befriend('otto'); UI.endTalk(); G.mode = 'play'; } }
  else { g.at = 0; g.show = 0; g.t = 1.2; UI.banner('Not quite', 'Otto hums it again'); }
}

// Whatever Birdy could use right now with the talk button.
function interactable() {
  if (G.arena) return null; const c = [];
  for (const id in FRIENDS) if (!(G.mate && S.mate === id)) { const p = npcPos(id); c.push({ ...p, r: 95, label: isFriend(id) ? `Talk to ${FRIENDS[id].name}` : S.met.includes(id) ? `Talk to ${FRIENDS[id].name}` : 'Talk', go: () => talk(id) }); }
  if (G.mate) c.push({ x: G.mate.x, y: G.mate.y, r: 34, label: `Talk to ${FRIENDS[S.mate].name}`, go: () => talk(S.mate) });
  c.push({ x: HUB.x - 330, y: HUB.y - 40, r: 95, label: 'Offer embers', go: shrine });
  if (!isFriend('otto')) BELLS.forEach((b, i) => c.push({ x: b.x, y: b.y, r: 75, label: 'Ring the bell', go: () => ringBell(i) }));
  const p = Q('pip'); if (p && !isFriend('pip')) LOST.forEach((m, i) => { if (!p.got.includes(i)) c.push({ x: m.x, y: m.y, r: 85, label: `Call ${['Dot', 'Button', 'Crumb'][i]}`, go: () => { p.got.push(i); lostTrail.push({ x: m.x, y: m.y, run: 0, face: 1, say: { text: 'Is Pip okay? Wait for me!', t: 2.5 } }); Sound.coin(); if (p.got.length === 3) UI.banner('All three found', 'Bring them home to Pip'); save(); } }); });
  if (!gateOpen()) c.push({ x: GATE.x, y: GATE.y + 10, r: 110, label: 'Look at the gate', go: async () => { G.mode = 'dialog'; await say(null, [`Thorns hold the gate shut. Four seals feed them, and ${4 - S.seals.length} still hold.`, S.friends.length < NEED ? `You should not face the King alone, either. Come back with at least ${NEED} friends. You have ${S.friends.length}.` : 'Your friends are ready when you are.']); UI.endTalk(); G.mode = 'play'; } });
  let b = null, m = 1; for (const k of c) { const d = dist(P, k) / k.r; if (d < m) { m = d; b = k; } } return b;
}
async function shrine() {
  G.mode = 'dialog'; const ups = [['heart', 'One more heart'], ['blade', 'A sharper feather blade'], ['bond', 'A deeper bond bar']];
  for (;;) {
    const cost = k => 15 + S.up[k] * 20, i = await ask(null, `The hearth shrine hums. You carry ${S.embers} embers.`, [...ups.map(([k, t]) => S.up[k] >= 5 ? `${t} (complete)` : `${t}: ${cost(k)} embers`), 'Leave']);
    if (i === 3) break; const k = ups[i][0]; if (S.up[k] >= 5) continue;
    if (S.embers < cost(k)) { await say(null, ['Not enough embers. Free more masked animals to gather them.']); continue; }
    S.embers -= cost(k); S.up[k]++; P.hp = maxHp(); P.bond = maxBond(); Sound.friend(); burst(HUB.x - 330, HUB.y - 70, 30, ['#ffb02e', '#ff7a3c', '#fff'], { up: 120, life: 1 }); save(); UI.refresh();
  }
  UI.endTalk(); G.mode = 'play';
}
function objectives() { // tracker lines; the first one with a place gets the arrow
  const o = [], add = (text, at) => o.push({ text, at });
  if (G.arena) { const A = G.arena; add(A.type === 'camp' ? (A.boss ? `Free ${CAMPS[A.id].boss.name}` : `Wave ${Math.max(1, A.wave)} of ${A.total}`) : A.type === 'king' ? 'Defeat the Hollow King' : `Win ${FRIENDS[A.id].name} over`); return o; }
  if (S.won) { add('The masks are gone. Wander as you like.'); return o; }
  const near = a => a.reduce((b, k) => !b || dist(P, k) < dist(P, b) ? k : b, null);
  if (gateOpen()) add('Face the Hollow King', COURT);
  let q = Q('clover'); if (!isFriend('clover')) add(!q ? 'Talk to the rabbit' : q.n < 4 ? `Clear Clover's garden: ${q.n} of 4` : 'Return to Clover', q && q.n < 4 ? GARDEN : FRIENDS.clover);
  q = Q('pip'); if (q && !isFriend('pip')) add(q.got.length < 3 ? `Find Pip's little ones: ${q.got.length} of 3` : 'Bring the mice to Pip', q.got.length < 3 ? near(LOST.filter((_, i) => !q.got.includes(i))) : FRIENDS.pip);
  q = Q('bramble'); if (q && !isFriend('bramble')) add(q.got.length < 5 ? `Gather glowcaps: ${q.got.length} of 5` : 'Return to Bramble', q.got.length < 5 ? near(GLOWCAPS.filter((_, i) => !q.got.includes(i))) : FRIENDS.bramble);
  if (bellGame) add(bellGame.show < bellGame.song.length ? 'Listen to the bells' : `Ring the song: ${bellGame.at} of ${bellGame.song.length}`, null);
  if (o.length < 2 && !gateOpen()) {
    const f = near(Object.entries(FRIENDS).filter(([id]) => !isFriend(id) && !Q(id)).map(([id, v]) => ({ x: v.x, y: v.y, id })));
    const c = near(Object.entries(CAMPS).filter(([id]) => !S.seals.includes(id)).map(([, v]) => v));
    if (f && isFriend('clover') && S.friends.length < 9) add(`Someone new: ${REGION[FRIENDS[f.id].region].name}`, f); if (c && isFriend('clover')) add(`Break the seal: ${c.name}`, c);
  }
  return o;
}
function fall() {
  G.mode = 'dead'; Sound.sad(); const lost = Math.floor(S.embers / 4); S.embers -= lost; UI.fell(lost);
  setTimeout(() => { G.arena = null; G.en = []; G.shots = []; G.zones = []; World.packs.forEach(k => { k.live = false; k.wait = 4; }); Object.assign(P, { x: HUB.x, y: HUB.y + 90, hp: maxHp(), bond: 60, inv: 1.5, kx: 0, ky: 0, ward: 0 }); G.cam.x = P.x; G.cam.y = P.y; G.mate = null; lostTrail.forEach(m => { m.x = P.x; m.y = P.y; }); G.slow = 0; G.mode = 'play'; UI.rise(); save(); }, 2600);
}
async function ending(e) {
  G.mode = 'dialog'; S.won = true; S.freed++; shake(20); G.stop = .4; Sound.free(); burst(e.x, e.y - 60, 80, ['#f7efe2', '#e8b84a', '#d92b3f'], { spd: 460, r: 9, life: 1.5, up: 150, g: 500 });
  G.fawn = { x: e.x, y: e.y }; P.x = e.x - 100; P.y = e.y + 20; P.face = 1; save();
  await say('fawn', ['…', 'Oh. It came off. I thought it was my face.', 'I am Fennel. I was so afraid of being left alone. So I found a crown, and I made everybody stay.', 'You had no mask and no army. They came with you anyway. How?']);
  await ask('fawn', 'How did you do it?', ['I asked them what they needed', 'We fought, and then we laughed', 'I just kept showing up']);
  await say('fawn', ['That is all? That is… something I could learn.', 'Could I sit at your fire, too?']); await ask('fawn', 'Will you be my friend?', ['Friends, Fennel']);
  Sound.friend(); burst(e.x, e.y - 30, 70, ['#ff9db0', '#ffd166', '#fff'], { spd: 360, r: 7, life: 1.4, up: 100 }); UI.endTalk(); save(); UI.victory();
}
