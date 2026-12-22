// The cast, the places and the numbers. Most balancing lives here.
const W = 4800, H = 3600;
const HUB = { x: 2400, y: 1900 }, COURT = { x: 2400, y: 520, r: 430 }, GATE = { x: 2400, y: 1000 };
const GARDEN = { x: 2920, y: 2110 };

const BIRDY = { kind: 'bird', body: '#ffc93f', belly: '#fff3cf', dark: '#e08a26', wing: '#f0a52f', beak: '#ff7a3c', feet: '#e06a2c', wear: 'scarf', cloth: '#e8433f', size: .8 };

const FRIENDS = {
  clover: { name: 'Clover', title: 'the rabbit gardener', type: 'task', how: 'Clear the masked pests out of her garden', x: 2650, y: 1990, region: 'hearth', skill: 'tea', voice: 520,
    spec: { kind: 'rabbit', body: '#fbe9e4', belly: '#ffffff', dark: '#d9b3b8', inner: '#ff9db0', wear: 'apron', cloth: '#6fc3a6', hat: 'flower', size: .85 } },
  bramble: { name: 'Bramble', title: 'the hedgehog herbalist', type: 'task', how: 'Gather five glowcaps', x: 1560, y: 2480, region: 'glow', skill: 'quill', voice: 300,
    spec: { kind: 'hedgehog', body: '#e9c49a', belly: '#fbe6cb', dark: '#6d4a5a', inner: '#c98f7a', wear: 'cape', cloth: '#5fae57', hat: 'leaf', size: .85 } },
  sable: { name: 'Sable', title: 'the cat who walks in shadow', type: 'duel', how: 'Win a duel', x: 950, y: 2230, region: 'glow', skill: 'pounce', voice: 430, hp: 540, moves: ['blink', 'lunge', 'blink', 'fan'], spd: 215,
    spec: { kind: 'cat', body: '#4a3c66', belly: '#cbbbe6', dark: '#33284a', inner: '#ff9db0', wear: 'cape', cloth: '#d92b3f', size: .92 }, barks: ['Behind you.', 'Too slow, little bird.', 'Hm. Not bad.'] },
  otto: { name: 'Otto', title: 'the otter bell-ringer', type: 'task', how: 'Ring the pond bells in the order of his song', x: 3300, y: 2560, region: 'marsh', skill: 'wave', voice: 360,
    spec: { kind: 'otter', body: '#9a6442', belly: '#f3d9b6', dark: '#6d4230', wear: 'cape', cloth: '#3a9fc4', size: .9 } },
  dumpling: { name: 'Dumpling', title: 'the turtle who never lost', type: 'duel', how: 'Win a duel', x: 3950, y: 2250, region: 'marsh', skill: 'ward', voice: 210, hp: 600, moves: ['guard', 'charge', 'slam', 'ring'], spd: 105,
    spec: { kind: 'turtle', body: '#a6cf72', belly: '#eef2b8', dark: '#4f7f52', shell: '#8fbf6a', wear: 'cape', cloth: '#ffb347', size: 1.05 }, barks: ['Patience is a weapon.', 'My shell has seen worse.', 'You hit like rain!'] },
  rusk: { name: 'Rusk', title: 'the fox duellist', type: 'duel', how: 'Win a duel', x: 3330, y: 720, region: 'ember', skill: 'foxfire', voice: 400, hp: 540, moves: ['fan', 'lunge', 'orb', 'lunge'], spd: 185,
    spec: { kind: 'fox', body: '#f0703a', belly: '#fff1dc', dark: '#5a2c38', inner: '#ffc7a0', wear: 'cape', cloth: '#3c3f8f', size: .95 }, barks: ['Dance with me!', 'Mind the sparks!', 'Now you are learning!'] },
  pip: { name: 'Pip', title: 'the mouse, eldest of four', type: 'task', how: 'Bring the three little ones home', x: 3900, y: 1260, region: 'ember', skill: 'parade', voice: 760,
    spec: { kind: 'mouse', body: '#c9bfd6', belly: '#fdf4ff', dark: '#8a7f9c', inner: '#ffa9bd', wear: 'cape', cloth: '#ffb02e', size: .78 } },
  juno: { name: 'Juno', title: 'the bear of the high pines', type: 'duel', how: 'Win a duel', x: 1430, y: 690, region: 'frost', skill: 'slam', voice: 170, hp: 640, moves: ['slam', 'charge', 'leap'], spd: 135,
    spec: { kind: 'bear', body: '#a8705a', belly: '#f0cfb0', dark: '#6d4240', inner: '#e3a98c', wear: 'cape', cloth: '#5fb0d6', size: 1.25 }, barks: ['HA! Again!', 'Stand firm, small one!', 'Now THAT was a peck!'] },
  hoot: { name: 'Professor Hoot', title: 'the owl of riddles', type: 'task', how: 'Answer three riddles', x: 900, y: 1290, region: 'frost', skill: 'hush', voice: 260,
    spec: { kind: 'owl', body: '#8d6a80', belly: '#f6e6d6', dark: '#62465c', beak: '#ffb02e', glasses: '#ffd166', wear: 'cape', cloth: '#2d7f86', size: .95 } },
};
const FAWN = { kind: 'deer', body: '#d79a68', belly: '#fff0da', dark: '#8a5540', inner: '#ffc3b0', horn: '#f7efe2', antlers: false, wear: 'cape', cloth: '#e8b84a', size: .8 };

const SKILLS = {
  tea: { name: 'Warm Tea', cost: 45, cd: 9, text: 'Clover pours you a cup. Heals two hearts.' },
  quill: { name: 'Quill Burst', cost: 25, cd: 2.5, text: 'Sixteen quills fly out in every direction.' },
  pounce: { name: 'Shadow Pounce', cost: 35, cd: 4, text: 'Blink between up to four nearby enemies and slash each one.' },
  wave: { name: 'River Song', cost: 30, cd: 4, text: 'A great wave rolls forward and sweeps enemies away.' },
  ward: { name: 'Shell Ward', cost: 30, cd: 8, text: 'A shell that blocks the next three hits.' },
  foxfire: { name: 'Foxfire', cost: 30, cd: 3, text: 'Six flames hunt down whoever is closest.' },
  parade: { name: 'Mouse Parade', cost: 30, cd: 4, text: 'A stampede of mice charges where you aim.' },
  slam: { name: 'Avalanche', cost: 40, cd: 6, text: 'Slam the ground: heavy damage, and everyone nearby is stunned.' },
  hush: { name: 'Hush', cost: 40, cd: 12, text: 'Enemies and their shots slow to a crawl for five seconds.' },
};

const E = { // ordinary masked enemies
  vole: { name: 'Vole', hp: 36, r: 20, spd: 120, moves: ['lunge'], near: 125, spec: { kind: 'mouse', body: '#7d6a8c', belly: '#c9b8d6', dark: '#57476a', inner: '#c98fa5', wear: 'robe', cloth: '#5a2140', size: .85 } },
  frog: { name: 'Frog', hp: 48, r: 22, spd: 80, moves: ['leap'], near: 290, spec: { kind: 'frog', body: '#6fae5a', belly: '#d3e59a', dark: '#46763f', wear: 'robe', cloth: '#2c4a52', size: .9 } },
  crow: { name: 'Crow', hp: 34, r: 19, spd: 125, moves: ['fan1'], near: 400, keep: 280, spec: { kind: 'crow', body: '#4b4766', belly: '#8d88ab', dark: '#322e4a', beak: '#8d88ab', wear: 'robe', cloth: '#2f2445', size: .85 } },
  boar: { name: 'Boar', hp: 88, r: 27, spd: 85, moves: ['charge'], near: 340, spec: { kind: 'boar', body: '#a5665a', belly: '#d99a86', dark: '#6a3d42', inner: '#f0a596', wear: 'robe', cloth: '#6b1f2e', size: 1.1 } },
  moth: { name: 'Moth', hp: 42, r: 20, spd: 95, moves: ['orb1'], near: 440, keep: 300, spec: { kind: 'moth', body: '#e6d6b4', belly: '#ffb347', dark: '#b98a6a', wear: 'robe', cloth: '#6a3a6e', size: .85 } },
  bat: { name: 'Bat', hp: 32, r: 18, spd: 175, moves: ['lunge'], near: 150, spec: { kind: 'bat', body: '#6a5f95', belly: '#b9aee0', dark: '#443b6b', inner: '#e59ac0', wear: 'robe', cloth: '#26365e', size: .8 } },
};

const CAMPS = {
  glow: { name: 'Glowcap Wood', x: 620, y: 3020, r: 350, mobs: ['vole', 'moth', 'frog'], waves: [['vole', 'vole', 'vole', 'moth'], ['frog', 'frog', 'vole', 'vole'], ['frog', 'frog', 'moth', 'moth', 'vole']],
    boss: { name: 'Madame Dust', hp: 860, spd: 120, moves: ['ring', 'orb', 'blink', 'rain'], r: 34, spec: { kind: 'moth', body: '#d9c8f0', belly: '#ff9ccb', dark: '#8b4bc4', wear: 'robe', cloth: '#3b1c5a', hat: 'cap', size: 1.6 } },
    hail: 'Sleep, little bird. The spores will tuck you in.', bye: 'The buzzing… it stopped. Was I… hurting them?' },
  marsh: { name: 'Lantern Marsh', x: 4180, y: 3020, r: 350, mobs: ['frog', 'vole', 'crow'], waves: [['frog', 'frog', 'vole', 'vole'], ['frog', 'crow', 'crow', 'vole'], ['frog', 'frog', 'crow', 'boar', 'boar']],
    boss: { name: 'Granny Mire', hp: 940, spd: 95, moves: ['leap', 'ring', 'leap', 'fan'], r: 38, spec: { kind: 'cat', body: '#7f9a6a', belly: '#e9ecc0', dark: '#4a6248', inner: '#e7a9a0', wear: 'robe', cloth: '#5b4a35', trim: '#b9d768', hat: 'lily', size: 1.65 } },
    hail: 'Nine lives I have had, chick. You may borrow none.', bye: 'Oh, my old bones. I was only ever meant to be napping.' },
  ember: { name: 'Ember Ridge', x: 4180, y: 560, r: 350, mobs: ['boar', 'vole', 'bat'], waves: [['bat', 'bat', 'vole', 'vole'], ['boar', 'boar', 'bat'], ['boar', 'boar', 'bat', 'moth', 'moth']],
    boss: { name: 'Old Wick', hp: 940, spd: 125, moves: ['charge', 'rain', 'charge', 'fan'], r: 38, spec: { kind: 'ram', body: '#e8ddd6', belly: '#fff6ee', dark: '#4b3946', horn: '#d9a066', wear: 'robe', cloth: '#b8322f', hat: null, size: 1.65 } },
    hail: 'All kindling believes it is a tree.', bye: 'It is so quiet without the mask. Thank you, spark.' },
  frost: { name: 'Frostpine Heights', x: 620, y: 560, r: 350, mobs: ['crow', 'bat', 'boar'], waves: [['crow', 'crow', 'bat', 'bat'], ['boar', 'crow', 'crow', 'moth'], ['boar', 'crow', 'bat', 'bat', 'moth']],
    boss: { name: 'Lady Rime', hp: 900, spd: 150, moves: ['fan', 'blink', 'spin', 'leap'], r: 34, spec: { kind: 'rabbit', body: '#dbeaf7', belly: '#ffffff', dark: '#8fb2cf', inner: '#9fc6e8', wear: 'robe', cloth: '#26466e', size: 1.55 } },
    hail: 'Hold still. It only hurts until you are numb.', bye: 'I can feel my paws again. They are… warm.' },
};
const KING = { name: 'The Hollow King', hp: 2300, spd: 130, r: 44, moves: ['charge', 'fan', 'slam'], spec: { kind: 'deer', body: '#6b4a5e', belly: '#b08a94', dark: '#3d2438', inner: '#a06a7c', horn: '#f7efe2', wear: 'robe', cloth: '#2b1030', trim: '#e8b84a', hat: 'crown', size: 2 } };

const REGION = { // ground, light and leaf-fall per place
  hearth: { name: 'Hearth Grove', fog: '#3a6670', g: '#4f8f74', d: '#3d7762', l: '#6bab86', amb: [178, 160, 200], mote: '#ffe7a3' },
  glow: { name: 'Glowcap Wood', fog: '#30276a', g: '#4a427f', d: '#3a3268', l: '#62589c', amb: [140, 125, 205], mote: '#7ff5e4' },
  marsh: { name: 'Lantern Marsh', fog: '#48634a', g: '#5b7d4e', d: '#48673f', l: '#789a5b', amb: [165, 172, 165], mote: '#e3ff9a' },
  ember: { name: 'Ember Ridge', fog: '#8a4038', g: '#b5663f', d: '#97503a', l: '#cd8350', amb: [215, 160, 170], mote: '#ffab4a' },
  frost: { name: 'Frostpine Heights', fog: '#8fa6cf', g: '#a9c6dc', d: '#8bacc8', l: '#cbe0ee', amb: [158, 172, 225], mote: '#ffffff' },
  court: { name: 'The Hollow Court', fog: '#401433', g: '#5a2643', d: '#431a35', l: '#743352', amb: [190, 120, 150], mote: '#ff5a5f' },
};
function regionAt(x, y) {
  if (Math.hypot(x - HUB.x, y - HUB.y) < 640) return 'hearth';
  if (Math.abs(x - COURT.x) < 520 && y < 1240) return 'court';
  return (y < 1900 ? (x < 2400 ? 'frost' : 'ember') : (x < 2400 ? 'glow' : 'marsh'));
}

const GLOWCAPS = [[1250, 2700], [1720, 2830], [1180, 2420], [1450, 2160], [1850, 2620]].map(([x, y]) => ({ x, y }));
const LOST = [[3500, 1330], [3620, 420], [4330, 1010]].map(([x, y]) => ({ x, y }));
const POND = { x: 3420, y: 2790, r: 105 };
const BELLS = [[3230, 2740, '#e8433f'], [3340, 2935, '#ffb02e'], [3520, 2930, '#5fd6d0'], [3610, 2740, '#b98af0']].map(([x, y, col]) => ({ x, y, col, lit: 0 }));
const PONDS = [POND, { x: 3700, y: 2620, r: 80 }, { x: 4330, y: 2520, r: 95 }, { x: 3780, y: 3260, r: 110 }, { x: 2950, y: 3040, r: 85 }, { x: 3250, y: 3300, r: 90 }, { x: 1080, y: 960, r: 85 }, { x: 1750, y: 1230, r: 80 }];
