// Small synthesised sound kit: no audio files.
const Sound = {
  ctx: null, muted: false, step: 0, next: 0, intensity: 0,
  start() {
    if (this.ctx) { this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      this.ctx = new AC(); this.out = this.ctx.createGain(); this.out.gain.value = this.muted ? 0 : .5; this.out.connect(this.ctx.destination);
      const n = this.ctx.sampleRate, b = this.ctx.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.buf = b;
      this.next = this.ctx.currentTime + .1;
    } catch { this.ctx = null; }
  },
  toggle() { this.muted = !this.muted; if (this.ctx) this.out.gain.value = this.muted ? 0 : .5; return this.muted; },
  tone(f, d = .15, type = 'triangle', v = .2, to = f, at = 0) {
    if (!this.ctx || this.muted) return;
    const t = (at || this.ctx.currentTime), o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + d + .02);
  },
  noise(d = .15, v = .2, f = 1200, at = 0) {
    if (!this.ctx || this.muted) return;
    const t = at || this.ctx.currentTime, s = this.ctx.createBufferSource(), q = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.buf; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    s.connect(q).connect(g).connect(this.out); s.start(t, Math.random() * .5, d + .02);
  },
  swing(i) { this.noise(.12, .22, 1500 + i * 500); },
  hit() { this.noise(.1, .4, 700); this.tone(210, .12, 'square', .1, 80); },
  hurt() { this.tone(300, .28, 'sawtooth', .16, 90); this.noise(.2, .3, 400); },
  dash() { this.noise(.18, .2, 2600); },
  free() { this.tone(660, .12, 'triangle', .14, 990); this.noise(.16, .2, 3200); },
  coin() { this.tone(980 + Math.random() * 200, .08, 'sine', .08, 1500); },
  boom() { this.tone(110, .4, 'sine', .45, 34); this.noise(.3, .4, 260); },
  shoot() { this.tone(520, .14, 'sine', .09, 260); },
  clink() { this.tone(1700, .1, 'square', .06, 1300); },
  skill() { [523, 659, 784].forEach((f, i) => this.tone(f, .22, 'triangle', .13, f, this.ctx ? this.ctx.currentTime + i * .05 : 0)); },
  friend() { [523, 659, 784, 1047, 988, 1319].forEach((f, i) => this.tone(f, .45, 'triangle', .16, f, this.ctx ? this.ctx.currentTime + i * .13 : 0)); },
  sad() { [440, 392, 330, 262].forEach((f, i) => this.tone(f, .4, 'triangle', .15, f, this.ctx ? this.ctx.currentTime + i * .18 : 0)); },
  bell(i) { const f = [392, 523, 659, 880][i]; this.tone(f, 1.1, 'sine', .26); this.tone(f * 2.76, .5, 'sine', .07); },
  blip(p) { this.tone(p * (1 + Math.random() * .25), .05, 'triangle', .06); },
  music() { // called each frame; schedules a quiet music-box waltz, with drums in a fight
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime; if (this.next < now - 1) this.next = now + .05;
    while (this.next < now + .15) {
      const s = this.step++, bar = Math.floor(s / 6) % 8, root = [220, 174.6, 196, 164.8, 220, 261.6, 196, 164.8][bar], n = s % 6, fight = this.intensity;
      const third = [3, 4, 4, 4, 3, 4, 4, 4][bar], arp = [0, 7, 12, 12 + third, 12, 7][n];
      if (fight || n % 2 === 0 || s % 7 === 0) this.tone(root * 2 ** (arp / 12), .5, 'triangle', .045, undefined, this.next);
      if (n === 0) this.tone(root / 2, .9, 'sine', .11, root / 2, this.next);
      if (s % 12 === 5) this.tone(root * 4 * 2 ** (third / 12), .7, 'sine', .028, undefined, this.next);
      if (fight) { if (n % 3 === 0) this.tone(120, .16, 'sine', .28, 42, this.next); else this.noise(.04, .06, 5000, this.next); if (n % 2 === 0) this.tone(root / 2, .14, 'sawtooth', .035, root / 2, this.next); }
      this.next += fight ? .17 : .27;
    }
  },
};
