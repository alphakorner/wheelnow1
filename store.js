/* ═══════════════════════════════════════════
   SPINWIN VIP — store.js
   Couche de données : localStorage aujourd'hui,
   interface identique pour Supabase demain (mêmes méthodes).
   ═══════════════════════════════════════════ */
const Store = {
  k: (n) => 'spinwin_' + n,
  get(n, fb) { try { const v = localStorage.getItem(this.k(n)); return v ? JSON.parse(v) : fb; } catch { return fb; } },
  set(n, v) { localStorage.setItem(this.k(n), JSON.stringify(v)); },

  // ── Réglages commerce (synchro "live" : relus à chaque affichage) ──
  settings() { return Object.assign({}, CONFIG.DEFAULTS, this.get('settings', {})); },
  saveSettings(s) { this.set('settings', s); document.dispatchEvent(new Event('settings-changed')); },

  // ── Utilisateurs ──
  users() { return this.get('users', []); },
  saveUsers(u) { this.set('users', u); },
  findUser(email) { return this.users().find(u => u.email.toLowerCase() === String(email).toLowerCase()); },

  addUser(data) {
    const users = this.users();
    const user = Object.assign({
      id: 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      createdAt: Date.now(),
      spins: [], stamps: 0, lastStampAt: 0, wins: 0,
      cardNum: String(Math.floor(1000 + Math.random() * 9000)),
      connections: [], device: this.deviceInfo(), geo: null,
      pushGranted: false
    }, data);
    users.push(user); this.saveUsers(users);
    this.feed('🆕 Nouveau client : ' + user.prenom + ' ' + user.nom);
    return user;
  },
  updateUser(id, patch) {
    const users = this.users(); const i = users.findIndex(u => u.id === id);
    if (i < 0) return null;
    Object.assign(users[i], patch); this.saveUsers(users); return users[i];
  },
  logConnection(user) {
    const d = new Date();
    user.connections.unshift({ at: Date.now(), iso: d.toLocaleDateString('fr-FR') + ' ' + d.toLocaleTimeString('fr-FR'), device: this.deviceInfo(), geo: user.geo });
    user.connections = user.connections.slice(0, 50);
    this.updateUser(user.id, { connections: user.connections, device: this.deviceInfo() });
  },

  // ── Session ──
  session() { const id = this.get('session', null); return id ? this.users().find(u => u.id === id) : null; },
  setSession(id) { this.set('session', id); },
  clearSession() { localStorage.removeItem(this.k('session')); },

  // ── Compteur global de probabilité ──
  counter() { return this.get('counter', 0); },
  setCounter(n) { this.set('counter', n); },

  // ── Stats ──
  totalSpins() { return this.users().reduce((a, u) => a + u.spins.length, 0); },
  totalWins() { return this.users().reduce((a, u) => a + u.wins, 0); },
  totalStamps() { return this.users().reduce((a, u) => a + u.stamps, 0); },

  // ── Avis négatifs ──
  reviews() { return this.get('reviews', []); },
  addReview(r) { const rs = this.reviews(); rs.unshift(r); this.set('reviews', rs); },

  // ── Flux d'activité (dashboard) ──
  feed(txt) {
    const f = this.get('feed', []);
    f.unshift({ txt, at: new Date().toLocaleString('fr-FR') });
    this.set('feed', f.slice(0, 40));
  },

  // ── Infos appareil (identique logique Strass&Go) ──
  deviceInfo() {
    const ua = navigator.userAgent;
    const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'macOS' : 'Autre';
    const br = /CriOS|Chrome/i.test(ua) ? 'Chrome' : /FxiOS|Firefox/i.test(ua) ? 'Firefox' : /Safari/i.test(ua) ? 'Safari' : 'Autre';
    return {
      os, browser: br,
      screen: screen.width + '×' + screen.height,
      lang: navigator.language,
      platform: navigator.platform || '—',
      ram: navigator.deviceMemory ? navigator.deviceMemory + ' Go' : '—',
      cores: navigator.hardwareConcurrency || '—',
      network: (navigator.connection && navigator.connection.effectiveType) || '—',
      pwa: matchMedia('(display-mode: standalone)').matches ? 'Oui' : 'Non',
      ua: ua.slice(0, 160)
    };
  },

  // ── Code caisse du jour (tampons) ──
  dayCode() {
    const d = new Date();
    const seed = d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate();
    let x = seed * 2654435761 % 4294967296;
    return String(1000 + (x % 9000));
  }
};
