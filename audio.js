/* ═══════════════════════════════════════════
   SPINWIN VIP — audio.js
   Sons casino générés en WebAudio (zéro fichier, zéro latence).
   Le "clac" est déclenché par wheel.js EXACTEMENT quand la
   flèche croise un picot → son + vibration + flap visuel synchro.
   ═══════════════════════════════════════════ */
const Sound = {
  ctx: null, vibrationOK: false,

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  // "Clac" sec de roue de casino : claquement du flap sur le picot
  tick(speed = 1) {
    this.init(); if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // claquement : bruit court filtré
    const len = 0.03;
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = 1800 + speed * 600; bp.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    src.connect(bp).connect(g).connect(this.ctx.destination);
    src.start(t);
    // corps boisé du picot
    const o = this.ctx.createOscillator(); o.type = 'square';
    o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(160, t + 0.04);
    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.25, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    o.connect(g2).connect(this.ctx.destination);
    o.start(t); o.stop(t + 0.06);
    // vibration synchro
    if (this.vibrationOK && navigator.vibrate) navigator.vibrate(12);
  },

  // Jackpot : carillon montant style machine à sous
  win() {
    this.init(); if (!this.ctx) return;
    const notes = [523, 659, 784, 1047, 1319, 1568];
    notes.forEach((f, i) => {
      const t = this.ctx.currentTime + i * 0.11;
      const o = this.ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o.connect(g).connect(this.ctx.destination);
      o.start(t); o.stop(t + 0.55);
    });
    if (this.vibrationOK && navigator.vibrate) navigator.vibrate([60, 40, 60, 40, 200]);
  },

  lose() {
    this.init(); if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [330, 262].forEach((f, i) => {
      const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.25, t + i * 0.22);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.22 + 0.4);
      o.connect(g).connect(this.ctx.destination);
      o.start(t + i * 0.22); o.stop(t + i * 0.22 + 0.45);
    });
    if (this.vibrationOK && navigator.vibrate) navigator.vibrate(160);
  }
};
