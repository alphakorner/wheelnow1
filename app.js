/* ═══════════════════════════════════════════
   SPINWIN VIP — app.js
   Navigation + historique (retour = page précédente),
   anti pull-to-refresh, auth, flow de jeu, carte fidélité, wallet.
   ═══════════════════════════════════════════ */

/* ─── Navigation avec pile d'historique ───
   Chaque page pousse un state → le bouton retour (navigateur OU app)
   revient TOUJOURS à la page précédente, jamais au début. */
const NAV = { stack: ['home'] };

function updateNav(name) {
  const nav = document.getElementById('bottom-nav');
  if (!nav) return;
  nav.classList.toggle('hidden', name === 'admin' || name === 'userdetail');
  nav.querySelectorAll('.bn-item').forEach(b => b.classList.toggle('active', b.dataset.p === name));
}
function navTo(name) { if (!Store.session()) { go('auth'); return; } go(name); }
function openProfil() {
  const u = Store.session();
  if (!u) { go('auth'); return; }
  document.getElementById('prof-name').textContent = u.prenom + ' ' + u.nom;
  document.getElementById('prof-info').innerHTML = u.email + '<br>' + (u.tel || '') + '<br>💳 N° SW-' + u.cardNum + ' · 🏆 ' + u.wins + ' gain(s) · 🟡 ' + u.stamps + ' tampon(s)';
  openModal('modal-profil');
}
async function doLogout() { closeModals(); Store.clearSession(); await Supa.logout(); go('home'); toast('👋 À bientôt !'); }
function actionReview() {
  const s = Store.settings();
  if (s.googleLink) { window.open(s.googleLink, '_blank'); document.getElementById('act-review').classList.add('done'); toast('🙏 Merci pour votre avis !'); }
  else toast('⭐ Le lien Google sera bientôt disponible');
}
function actionInsta() {
  const s = Store.settings();
  if (s.instaLink) { window.open(s.instaLink, '_blank'); document.getElementById('act-insta').classList.add('done'); toast('📸 Merci pour le follow !'); }
  else toast('📸 Le lien Instagram sera bientôt disponible');
}

function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const el = document.getElementById('page-' + name);
  if (el) el.classList.add('active');
  window.scrollTo(0, 0);
  updateNav(name);
  if (name === 'home') renderHome();
  if (name === 'wheel') renderWheelPage();
  if (name === 'card') renderCard();
  if (name === 'auth') renderAuth();
}
function go(name, data) {
  NAV.stack.push(name);
  history.pushState({ page: name, data }, '', '#' + name);
  if (data) NAV.data = data;
  showPage(name);
}
function goBack() { history.back(); }
window.addEventListener('popstate', (e) => {
  NAV.stack.pop();
  const prev = (e.state && e.state.page) || NAV.stack[NAV.stack.length - 1] || 'home';
  showPage(prev);
});

/* ─── Anti pull-to-refresh (Chrome, Safari, navigateurs in-app Insta/FB/TikTok) ─── */
(function blockPullToRefresh() {
  document.documentElement.style.overscrollBehavior = 'none';
  document.body.style.overscrollBehavior = 'none';
  let startY = 0;
  document.addEventListener('touchstart', e => { startY = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchmove', e => {
    const y = e.touches[0].clientY;
    // si on est tout en haut et qu'on tire vers le bas → on bloque
    if (window.scrollY <= 0 && y > startY) e.preventDefault();
  }, { passive: false });
})();

/* ─── Toast & confettis ─── */
function toast(msg, ms = 2600) {
  const t = document.getElementById('toast');
  t.innerHTML = msg; t.classList.add('show');
  clearTimeout(t._tm); t._tm = setTimeout(() => t.classList.remove('show'), ms);
}
function confetti(n = 90) {
  const layer = document.getElementById('confetti-layer');
  const colors = ['#E8C15A', '#F6E27A', '#E03A4E', '#7C4DFF', '#3DDC84', '#FFFFFF'];
  for (let i = 0; i < n; i++) {
    const c = document.createElement('div'); c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = colors[i % colors.length];
    c.style.animationDuration = (1.8 + Math.random() * 2.2) + 's';
    c.style.animationDelay = Math.random() * 0.6 + 's';
    c.style.transform = 'rotate(' + Math.random() * 360 + 'deg)';
    layer.appendChild(c); setTimeout(() => c.remove(), 5000);
  }
}

/* ─── Modales ─── */
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModals() { document.querySelectorAll('.modal.open').forEach(m => m.classList.remove('open')); }

/* ─── Accueil : rendu live des réglages admin ─── */
function renderHome() {
  const s = Store.settings();
  document.getElementById('home-bizname').textContent = s.bizName;
  document.getElementById('home-biztype').textContent = s.bizType.toLowerCase();
  document.getElementById('home-gift').textContent = s.gift;
  const logo = document.getElementById('home-logo');
  if (s.logoUrl) { logo.src = s.logoUrl; logo.classList.remove('hidden'); } else logo.classList.add('hidden');
  // ticker de gagnants (preuve sociale, anonymisée)
  const names = ['Léa', 'Hugo', 'Camille', 'Nora', 'Théo', 'Inès', 'Mehdi', 'Jade', 'Lucas', 'Emma'];
  const items = names.map(n => `🎉 <b>${n} ${'ABCDEFGHJKLMN'[Math.floor(Math.random()*13)]}.</b> a gagné « ${s.gift} »`);
  document.getElementById('winners-ticker').innerHTML = (items.join('<span style="opacity:.3">✦</span>') + '<span style="opacity:.3">✦</span>').repeat(2);
}
document.addEventListener('settings-changed', () => { renderHome(); });

/* ─── Admin caché : double-tap sur le crédit footer ─── */
(function () {
  const trig = document.getElementById('secret-trigger');
  let last = 0;
  const fire = () => { const now = Date.now(); if (now - last < 450) openModal('modal-admincode'); last = now; };
  trig.addEventListener('click', fire);
  trig.addEventListener('touchend', fire);
})();
function checkAdminCode() {
  if (document.getElementById('admin-code').value === CONFIG.ADMIN_CODE) {
    closeModals(); document.getElementById('admin-code').value = '';
    go('admin'); Admin.open();
  } else toast('⛔ Code incorrect — tentative journalisée');
}

/* ─── Auth ─── */
function renderAuth() {
  const s = Store.settings();
  document.getElementById('auth-biztype').textContent = s.bizType.toUpperCase();
  document.getElementById('auth-gift').textContent = s.gift;
}
function authTab(t) {
  document.querySelectorAll('.atab').forEach(b => b.classList.toggle('active', b.dataset.tab === t));
  document.getElementById('form-signup').classList.toggle('hidden', t !== 'signup');
  document.getElementById('form-login').classList.toggle('hidden', t !== 'login');
}
function oauthSoon(p) { toast('🔒 Connexion ' + p + ' — service indisponible pour le moment'); }

function captureGeo(user) {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(pos => {
    Store.updateUser(user.id, { geo: { lat: +pos.coords.latitude.toFixed(5), lon: +pos.coords.longitude.toFixed(5), acc: Math.round(pos.coords.accuracy) + ' m', at: new Date().toLocaleString('fr-FR') } });
  }, () => {}, { timeout: 6000 });
}

async function doSignup(e) {
  e.preventDefault();
  const email = document.getElementById('su-email').value.trim().toLowerCase();
  const data = {
    prenom: document.getElementById('su-prenom').value.trim(),
    nom: document.getElementById('su-nom').value.trim(),
    email, tel: document.getElementById('su-tel').value.trim(),
    pass: document.getElementById('su-pass').value, cp: document.getElementById('su-cp').value.trim()
  };
  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true; btn.textContent = '⏳ Création du compte…';
  const res = await Supa.signup(data);
  btn.disabled = false; btn.textContent = '🚀 CRÉER MON COMPTE VIP';
  if (res.error) { toast('⛔ ' + res.error); return false; }
  // miroir local (cache) lié au profil Supabase
  let u = Store.findUser(email);
  if (!u) u = Store.addUser(data);
  if (res.profile) Store.updateUser(u.id, { supaId: res.profile.id });
  Store.setSession(u.id); Store.logConnection(u);
  if (res.profile) Supa.captureGPS(res.profile.id); else captureGeo(u);
  toast('🎉 Bienvenue ' + data.prenom + ' ! Compte créé');
  afterAuth(); return false;
}
async function doLogin(e) {
  e.preventDefault();
  const email = document.getElementById('li-email').value.trim().toLowerCase();
  const pass = document.getElementById('li-pass').value;
  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true; btn.textContent = '⏳ Connexion…';
  const res = await Supa.login(email, pass);
  btn.disabled = false; btn.textContent = '🎰 ACCÉDER AU JEU';
  if (res.local) { // fallback hors-ligne
    const u = Store.findUser(email);
    if (!u || u.pass !== pass) { toast('⛔ Identifiants incorrects'); return false; }
    Store.setSession(u.id); Store.logConnection(u); captureGeo(u);
    afterAuth(); return false;
  }
  if (res.error) { toast('⛔ ' + res.error); return false; }
  // compte Supabase (peut venir de l'AUTRE app) → miroir local
  const p = res.profile;
  let u = Store.findUser(email);
  if (!u) u = Store.addUser({ prenom: p.first_name, nom: p.last_name, email, tel: p.phone, pass, cp: p.postal_code });
  Store.updateUser(u.id, { supaId: p.id, wins: p.wins || u.wins, stamps: p.stamps != null ? p.stamps : u.stamps });
  Store.setSession(u.id); Store.logConnection(u);
  Supa.captureGPS(p.id);
  toast('🎰 Bienvenue ' + (p.first_name || '') + ' !');
  afterAuth(); return false;
}
function afterAuth() {
  // 1) permissions vibreur/son AVANT d'arriver sur la roue
  openModal('modal-perms');
}
function grantPerms() {
  Sound.init(); Sound.vibrationOK = true;
  if (navigator.vibrate) navigator.vibrate(30);
  closeModals(); go('wheel');
  // 2) puis demande de notifications sur la page d'arrivée
  setTimeout(() => { if (Notification && Notification.permission === 'default') openModal('modal-notifs'); }, 900);
}
function skipPerms() { closeModals(); go('wheel'); }

/* ─── Page roue ─── */
function renderWheelPage() {
  const s = Store.settings(), u = Store.session();
  if (!u) { go('auth'); return; }
  document.getElementById('wheel-bizname').textContent = s.bizName;
  document.getElementById('wheel-bizname2').textContent = s.bizName;
  document.getElementById('wheel-bizinfo').innerHTML =
    [s.addr ? '📍 ' + s.addr : '', s.hours ? '🕐 ' + s.hours : '', s.tel ? '📞 ' + s.tel : ''].filter(Boolean).join(' · ');
  document.getElementById('event-banner').classList.toggle('hidden', !(s.eventMode && Date.now() < s.eventUntil));
  Wheel.build(); renderHistory();
  const played = u.spins.length > 0 && (Date.now() - u.spins[0].at) < 12 * 3600 * 1000;
  document.getElementById('spin-btn').classList.toggle('hidden', false);
  document.getElementById('spin-locked').classList.add('hidden');
}
function renderHistory() {
  const u = Store.session(); if (!u) return;
  const box = document.getElementById('history-list');
  if (!u.spins.length) { box.innerHTML = '<p class="empty">Aucune partie jouée pour l\'instant 😄</p>'; return; }
  box.innerHTML = u.spins.slice(0, 8).map(s =>
    `<div class="hist-row"><span>${new Date(s.at).toLocaleString('fr-FR')}</span><b class="${s.win ? 'win' : 'lose'}">${s.win ? '🏆 ' + s.prize : '— Perdu'}</b></div>`).join('');
}

let _spinBusy = false;
function spin() {
  const u = Store.session(); if (!u) { go('auth'); return; }
  if (_spinBusy || Wheel.spinning) return;
  // ⭐ Avis demandé AVANT de pouvoir tourner (une fois par compte)
  if (!u.reviewDone) { startReviewGate(); return; }
  // 1 partie par session de 12h
  if (u.spins.length && Date.now() - u.spins[0].at < 12 * 3600 * 1000) {
    Sound.lose();
    document.getElementById('spin-locked').classList.remove('hidden');
    toast('🚫 Une tentative par session — revenez vite ! 🎁');
    return;
  }
  _spinBusy = true;
  document.getElementById('spin-btn').style.opacity = '.4';
  Wheel.spin((isWin) => {
    _spinBusy = false;
    document.getElementById('spin-btn').style.opacity = '1';
    const s = Store.settings();
    u.spins.unshift({ at: Date.now(), win: isWin, prize: isWin ? s.gift : null });
    if (isWin) u.wins++;
    Store.updateUser(u.id, { spins: u.spins, wins: u.wins });
    if (u.supaId) Supa.recordSpin(u.supaId, isWin, isWin ? s.gift : null);
    Store.feed(isWin ? '🏆 ' + u.prenom + ' a GAGNÉ « ' + s.gift + ' »' : '🎲 ' + u.prenom + ' a joué (perdu)');
    renderHistory();
    if (isWin) {
      Sound.win(); confetti(140);
      document.getElementById('win-prize').textContent = '🎁 ' + s.gift;
      openModal('modal-win');
      Push.localNotify('🏆 Félicitations !', 'Vous avez gagné : ' + s.gift + ' — capture d\'écran à présenter en caisse !');
    } else {
      Sound.lose();
      document.getElementById('lose-bizname').textContent = '« ' + s.bizName + ' »';
      openModal('modal-lose');
    }
  });
}

/* ─── AVIS AVANT LA ROUE ───
   1) Avant le 1er spin : étoiles obligatoires.
   2) ≤ 2★ → message privé + EMAIL AU RESPONSABLE (mailto) — jamais Google.
   3) 3-5★ → lien avis Google / Instagram, puis accès à la roue. */
function afterResult() { closeModals(); }

function startReviewGate() { buildStars(); openModal('modal-review'); }

let _stars = 0;
function buildStars() {
  const row = document.getElementById('stars-row'); row.innerHTML = ''; _stars = 0;
  document.getElementById('review-confirm').disabled = true;
  for (let i = 1; i <= 5; i++) {
    const s = document.createElement('span'); s.textContent = '⭐';
    s.onclick = () => {
      _stars = i;
      [...row.children].forEach((c, j) => c.classList.toggle('on', j < i));
      document.getElementById('review-confirm').disabled = false;
    };
    row.appendChild(s);
  }
}
function markReviewDone() {
  const u = Store.session(); if (u) Store.updateUser(u.id, { reviewDone: true });
}
function skipReviewGate() { markReviewDone(); closeModals(); toast('🎰 C\'est parti — bonne chance !'); }

function confirmReview() {
  closeModals();
  const s = Store.settings();
  if (_stars <= 2) {
    // note basse → JAMAIS vers Google : message privé + mail au responsable
    openModal('modal-review-neg');
  } else {
    document.getElementById('pos-bizname').textContent = s.bizName;
    const g = document.getElementById('pos-google'), ig = document.getElementById('pos-insta');
    g.href = s.googleLink || '#'; ig.href = s.instaLink || '#';
    ig.classList.toggle('hidden', !s.instaLink);
    openModal('modal-review-pos');
  }
}
function sendNegReview() {
  const u = Store.session(); const s = Store.settings();
  const msg = document.getElementById('neg-msg').value.trim();
  Store.addReview({ at: new Date().toLocaleString('fr-FR'), stars: _stars, msg, user: u ? u.prenom + ' ' + u.nom : 'Anonyme', email: u ? u.email : '' });
  Store.feed('📥 Avis négatif reçu (' + _stars + '⭐) — transmis au responsable');
  // redirection EMAIL vers le responsable (pas Google)
  const to = s.email || '';
  const sub = encodeURIComponent('[Avis client ' + _stars + '⭐] ' + s.bizName);
  const body = encodeURIComponent('Bonjour,\n\nNote : ' + _stars + '/5\nClient : ' + (u ? u.prenom + ' ' + u.nom + ' (' + u.email + ')' : 'Anonyme') + '\n\nMessage :\n' + msg + '\n\n— Envoyé via SpinWin VIP');
  if (to) window.location.href = 'mailto:' + to + '?subject=' + sub + '&body=' + body;
  document.getElementById('neg-msg').value = '';
  markReviewDone(); closeModals();
  toast('📩 Merci — votre message part directement au responsable. Bonne chance ! 🎰');
}
function reviewPosDone() { markReviewDone(); closeModals(); toast('🙏 Merci pour votre soutien ! À vous de jouer 🎰'); }

/* ─── Carte de fidélité (pass Wallet) ─── */
function renderCard() {
  const u = Store.session(); if (!u) { go('auth'); return; }
  const s = Store.settings();
  document.getElementById('lc-bizname').textContent = s.bizName;
  document.getElementById('lc-biztype').textContent = s.bizType.toUpperCase();
  document.getElementById('lc-owner').textContent = (u.prenom + ' ' + u.nom).toUpperCase();
  document.getElementById('lc-num').textContent = 'N° fidélité : SW-' + u.cardNum;
  document.getElementById('lc-rewardtxt').textContent = s.cardMax + ' tampons = ' + s.cardReward;
  document.getElementById('lc-count').textContent = u.stamps;
  document.getElementById('lc-ring-label').textContent = s.cardMax + ' tampons';
  const ring = document.getElementById('lc-ring');
  ring.style.setProperty('--p', Math.round(u.stamps / s.cardMax * 100));
  document.getElementById('lc-ring-emo').textContent = u.stamps >= s.cardMax ? '🏆' : '🎁';
  if (s.logoUrl) document.getElementById('lc-logo').innerHTML = '<img src="' + s.logoUrl + '" style="max-width:38px;max-height:38px">';
  // tampons
  const grid = document.getElementById('stamps-grid'); grid.innerHTML = '';
  for (let i = 0; i < s.cardMax; i++) {
    const d = document.createElement('div');
    d.className = 'stamp' + (i < u.stamps ? ' on' : '');
    d.textContent = i < u.stamps ? '🎁' : '·';
    grid.appendChild(d);
  }
  // code-barres (motif déterministe depuis le n° de carte)
  const bc = document.getElementById('lc-barcode'); bc.innerHTML = '';
  let seed = parseInt(u.cardNum) * 7919;
  for (let i = 0; i < 46; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const w = 1 + (seed % 4);
    const bar = document.createElement('i'); bar.style.width = w + 'px';
    bc.appendChild(bar);
  }
  const left = u.lastStampAt + s.stampCooldownMs - Date.now();
  document.getElementById('stamp-hint').textContent = left > 0
    ? '⏳ Prochain tampon possible dans ' + Math.ceil(left / 60000) + ' min (1 max / 2h).'
    : '1 tampon maximum toutes les 2 heures.';
}

/* Système anti-triche tampon :
   - le code change chaque jour (généré déterministe côté admin, affiché en caisse)
   - cooldown 2h stocké sur le compte (et plus tard contrôlé côté Supabase RLS) */
function addStamp() {
  const u = Store.session(); if (!u) return;
  const s = Store.settings();
  if (Date.now() - u.lastStampAt < s.stampCooldownMs) { toast('⏳ Déjà tamponné — réessayez dans ' + Math.ceil((u.lastStampAt + s.stampCooldownMs - Date.now()) / 60000) + ' min'); return; }
  const code = document.getElementById('stamp-code').value.trim();
  if (code !== Store.dayCode()) { toast('⛔ Code caisse incorrect'); return; }
  let st = u.stamps + 1;
  if (st >= s.cardMax) {
    st = 0; Sound.win(); confetti(120);
    toast('🎉 CARTE COMPLÈTE ! Vous remportez : ' + s.cardReward, 5000);
    Store.feed('💳 ' + u.prenom + ' a complété sa carte fidélité !');
    Push.localNotify('💳 Carte complète !', 'Bravo ' + u.prenom + ' — ' + s.cardReward + ' vous attend !');
  } else { Sound.tick(0.5); toast('✅ Tampon ajouté ! (' + st + '/' + s.cardMax + ')'); }
  Store.updateUser(u.id, { stamps: st, lastStampAt: Date.now() });
  if (u.supaId) Supa.recordStamp(u.supaId, st);
  Store.feed('🟡 Tampon : ' + u.prenom + ' (' + st + '/' + s.cardMax + ')');
  document.getElementById('stamp-code').value = '';
  renderCard();
}

/* ─── Téléchargement carte + Wallet ─── */
function drawCardCanvas() {
  const u = Store.session(), s = Store.settings();
  const c = document.createElement('canvas'); c.width = 1000; c.height = 640;
  const x = c.getContext('2d');
  x.fillStyle = '#FFFFFF'; x.roundRect(0, 0, 1000, 640, 44); x.fill();
  // bandeau violet
  const g = x.createLinearGradient(0, 0, 1000, 0);
  g.addColorStop(0, '#8B5CF6'); g.addColorStop(1, '#5B21B6');
  x.fillStyle = g; x.beginPath(); x.roundRect(0, 0, 1000, 130, [44, 44, 0, 0]); x.fill();
  x.fillStyle = '#fff'; x.font = '900 40px Unbounded, sans-serif'; x.fillText('🎁 ' + s.bizName, 40, 80);
  x.font = '700 22px Outfit, sans-serif'; x.textAlign = 'right';
  x.fillText(s.bizType.toUpperCase(), 960, 55);
  x.fillText((u.prenom + ' ' + u.nom).toUpperCase(), 960, 90); x.textAlign = 'left';
  // points
  x.fillStyle = '#5B21B6'; x.font = '700 30px Unbounded, sans-serif'; x.fillText('Vous avez', 400, 220);
  x.font = '900 110px Unbounded, sans-serif'; x.fillText(String(u.stamps), 400, 330);
  x.font = '700 30px Unbounded, sans-serif'; x.fillText('Tampon(s) / ' + s.cardMax, 400, 380);
  // anneau progression
  x.lineWidth = 22; x.strokeStyle = '#EFEAFB';
  x.beginPath(); x.arc(200, 290, 105, 0, 7); x.stroke();
  x.strokeStyle = '#F5B301';
  x.beginPath(); x.arc(200, 290, 105, -Math.PI / 2, -Math.PI / 2 + (u.stamps / s.cardMax) * 2 * Math.PI); x.stroke();
  x.font = '70px serif'; x.fillText('🎁', 165, 315);
  // bande
  x.fillStyle = '#5B21B6'; x.fillRect(0, 430, 1000, 60);
  x.fillStyle = '#fff'; x.font = '700 24px Outfit, sans-serif';
  x.fillText('PRÉSENTEZ CETTE CARTE EN CAISSE — ' + s.cardMax + ' tampons = ' + s.cardReward, 40, 468);
  // code-barres
  x.fillStyle = '#fff'; x.roundRect(200, 515, 600, 100, 14); x.fill();
  x.strokeStyle = '#E5E0F2'; x.lineWidth = 2; x.stroke();
  let seed = parseInt(u.cardNum) * 7919; let bx = 240;
  x.fillStyle = '#111';
  for (let i = 0; i < 46 && bx < 740; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const w = 2 + (seed % 6);
    x.fillRect(bx, 528, w, 52); bx += w + 4;
  }
  x.fillStyle = '#333'; x.font = '600 20px monospace'; x.textAlign = 'center';
  x.fillText('N° fidélité : SW-' + u.cardNum, 500, 605); x.textAlign = 'left';
  return c;
}
function downloadCard() {
  const u = Store.session(); if (!u) return;
  const a = document.createElement('a');
  a.download = 'carte-fidelite-' + u.cardNum + '.png';
  a.href = drawCardCanvas().toDataURL('image/png');
  a.click(); toast('📥 Carte téléchargée !');
}
function addToWallet() {
  /* Google Wallet / Samsung Wallet / Apple Wallet nécessitent une
     signature serveur (JWT Google, .pkpass Apple = compte développeur payant).
     → branché plus tard via Cloudflare Worker (CONFIG prêt).
     En attendant : on télécharge la carte PNG, utilisable partout. */
  downloadCard();
  toast('📲 Wallet natif bientôt dispo (Google/Samsung/Apple) — votre carte PNG fonctionne déjà partout !', 4200);
}

/* ─── Boot ─── */
window.addEventListener('DOMContentLoaded', () => {
  history.replaceState({ page: 'home' }, '', '#home');
  // reprise de session : on revient là où on était
  const hash = location.hash.replace('#', '');
  if (hash && document.getElementById('page-' + hash) && hash !== 'admin' && hash !== 'userdetail') showPage(hash);
  else showPage('home');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  // présence "connecté" (stat dashboard)
  const u = Store.session(); if (u) Store.updateUser(u.id, { lastSeen: Date.now() });
});
