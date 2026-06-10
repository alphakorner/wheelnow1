/* ═══════════════════════════════════════════
   SPINWIN VIP — wheel.js
   Roue SVG type roulette de casino.
   Synchro parfaite : à chaque passage de picot sous la flèche,
   on déclenche AU MÊME INSTANT → son "clac" + vibreur + flap qui kick.
   Probabilité : compteur GLOBAL (tous clients confondus) géré par l'admin.
   ═══════════════════════════════════════════ */
const Wheel = {
  rot: 0, spinning: false, segCount: 0,

  build() {
    const svg = document.getElementById('wheel-svg');
    const segs = CONFIG.SEGMENTS; this.segCount = segs.length;
    const cx = 180, cy = 180, r = 172, step = 360 / segs.length;
    let html = '<defs><radialGradient id="sheen" cx="35%" cy="30%"><stop offset="0%" stop-color="#fff" stop-opacity=".18"/><stop offset="70%" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><g id="wheel-group">';
    segs.forEach((s, i) => {
      const a0 = (i * step - 90) * Math.PI / 180, a1 = ((i + 1) * step - 90) * Math.PI / 180;
      const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
      const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      html += `<path d="M${cx},${cy} L${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)} Z" fill="${s.color}" stroke="#FFFFFF" stroke-width="2"/>`;
      const mid = (i + 0.5) * step - 90;
      html += `<g transform="rotate(${mid + 90} ${cx} ${cy})"><text x="${cx}" y="${cy - r + 34}" text-anchor="middle" fill="${s.text}" font-family="Outfit" font-weight="700" font-size="${s.type === 'gift' ? 15 : 12.5}">${s.label}</text></g>`;
      // picot doré sur chaque frontière
      const px = cx + (r - 6) * Math.cos(a0), py = cy + (r - 6) * Math.sin(a0);
      html += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="6" fill="url(#peg)" class="peg"/>`;
    });
    html += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#sheen)" pointer-events="none"/></g>
      <defs><radialGradient id="peg" cx="35%" cy="30%"><stop offset="0%" stop-color="#FFF6CF"/><stop offset="100%" stop-color="#A8842B"/></radialGradient></defs>`;
    svg.innerHTML = html;
  },

  /* Décide du résultat selon les réglages admin — synchro GLOBALE */
  decide() {
    const s = Store.settings();
    if (s.randomMode) return Math.random() < 0.22;
    let every = Math.max(1, parseInt(s.winEvery) || 50);
    if (s.eventMode && Date.now() < s.eventUntil) every = Math.max(1, Math.round(every / 2));
    let c = Store.counter() + 1;
    if (c >= every) { Store.setCounter(0); return true; }
    Store.setCounter(c); return false;
  },

  spin(onDone) {
    if (this.spinning) return;
    this.spinning = true;
    Sound.init();

    const isWin = this.decide();
    const segs = CONFIG.SEGMENTS, step = 360 / segs.length;
    const pool = segs.map((s, i) => ({ s, i })).filter(o => (o.s.type === 'gift') === isWin);
    const target = pool[Math.floor(Math.random() * pool.length)].i;
    // angle final pour que le segment cible soit sous la flèche (haut)
    const jitter = (Math.random() * 0.7 + 0.15) * step;
    const targetAngle = 360 - (target * step + jitter);
    const turns = 5 + Math.floor(Math.random() * 3);
    const from = this.rot % 360;
    const total = turns * 360 + ((targetAngle - from + 360) % 360);
    const dur = 5200 + Math.random() * 900;
    const start = performance.now();
    const g = document.getElementById('wheel-group');
    const flap = document.getElementById('wheel-flap');
    const ease = t => 1 - Math.pow(1 - t, 4); // décélération réaliste

    let lastPeg = Math.floor(((this.rot % 360) + 360) % 360 / step);
    const frame = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const rot = this.rot + total * ease(t) - this.rot * 0; // base
      const cur = (from + total * ease(t));
      g.setAttribute('transform', `rotate(${cur % 360} 180 180)`);

      // ── SYNCHRO picot : la flèche est en haut (angle 0 dans repère roue inversé)
      const pegIdx = Math.floor(((360 - (cur % 360)) % 360) / step);
      if (pegIdx !== lastPeg) {
        lastPeg = pegIdx;
        const speed = 1 - t;                 // pitch suit la vitesse
        Sound.tick(speed);                   // son
        flap.classList.add('kick');          // flap visuel
        setTimeout(() => flap.classList.remove('kick'), 55 + (1 - speed) * 70);
      }

      if (t < 1) requestAnimationFrame(frame);
      else {
        this.rot = from + total;
        this.spinning = false;
        setTimeout(() => onDone(isWin), 450);
      }
    };
    requestAnimationFrame(frame);
  }
};
