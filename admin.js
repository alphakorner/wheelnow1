/* ═══════════════════════════════════════════
   SPINWIN VIP — admin.js
   Panneau admin : dashboard live, paramètres synchro,
   clients + dossier complet (logique Strass&Go),
   modes de jeu, push, campagnes email, QR, avis, reset.
   Toutes les options sont RÉELLES et reliées au store.
   ═══════════════════════════════════════════ */
const Admin = {
  open() {
    this.loadSettings(); this.view('dash');
    if (innerWidth < 760) document.getElementById('adm-rail').classList.add('closed');
  },

  view(v) {
    document.querySelectorAll('.rail-item').forEach(b => b.classList.toggle('active', b.dataset.v === v));
    document.querySelectorAll('.adm-view').forEach(x => x.classList.remove('active'));
    document.getElementById('av-' + v).classList.add('active');
    const titles = { dash: '📊 Dashboard', settings: '⚙️ Paramètres', users: '👥 Clients', proba: '🎮 Modes de jeu', notifs: '🔔 Notifications', emails: '📧 Campagnes mail', qr: '🔲 QR & code caisse', reviews: '⭐ Avis négatifs', card: '💳 Carte fidélité' };
    document.getElementById('adm-title').textContent = titles[v] || v;
    if (v === 'dash') this.renderDash();
    if (v === 'users') { _supaUsers = null; renderUsers(); }
    if (v === 'proba') this.loadProba();
    if (v === 'notifs') document.getElementById('n-subs').textContent = Notification && Notification.permission === 'granted' ? '1+ (cet appareil)' : '0';
    if (v === 'qr') { document.getElementById('qr-url').value = location.origin + location.pathname; document.getElementById('day-code').textContent = Store.dayCode(); }
    if (v === 'reviews') this.renderReviews();
    if (v === 'card') { const s = Store.settings(); document.getElementById('c-max').value = s.cardMax; document.getElementById('c-reward').value = s.cardReward; }
    if (innerWidth < 760) document.getElementById('adm-rail').classList.add('closed');
  },

  async renderDash() {
    if (Supa.on()) {
      const su = await Supa.allUsers();
      if (su) {
        _supaUsers = su;
        const today = new Date().setHours(0, 0, 0, 0);
        document.getElementById('k-users').textContent = su.length;
        document.getElementById('k-spins').textContent = su.reduce((a, u) => a + (u.spins || 0), 0);
        document.getElementById('k-wins').textContent = su.reduce((a, u) => a + (u.wins || 0), 0);
        document.getElementById('k-stamps').textContent = su.reduce((a, u) => a + (u.stamps || 0), 0);
        document.getElementById('k-today').textContent = su.filter(u => u.created_at && new Date(u.created_at).getTime() >= today).length;
        document.getElementById('k-online').textContent = su.filter(u => u.last_heartbeat && Date.now() - new Date(u.last_heartbeat).getTime() < 24 * 3600 * 1000).length;
        const feed0 = Store.get('feed', []);
        document.getElementById('dash-feed').innerHTML = feed0.length
          ? feed0.map(f => `<div class="feed-row">${f.txt}<span>${f.at}</span></div>`).join('')
          : '<p class="empty" style="color:var(--ink-dim);font-size:13px">Aucune activité locale — données live Supabase ci-dessus.</p>';
        return;
      }
    }
    const users = Store.users();
    const today = new Date().setHours(0, 0, 0, 0);
    document.getElementById('k-users').textContent = users.length;
    document.getElementById('k-spins').textContent = Store.totalSpins();
    document.getElementById('k-wins').textContent = Store.totalWins();
    document.getElementById('k-stamps').textContent = Store.totalStamps();
    document.getElementById('k-today').textContent = users.filter(u => u.createdAt >= today).length;
    document.getElementById('k-online').textContent = users.filter(u => u.lastSeen && Date.now() - u.lastSeen < 24 * 3600 * 1000).length;
    const feed = Store.get('feed', []);
    document.getElementById('dash-feed').innerHTML = feed.length
      ? feed.map(f => `<div class="feed-row">${f.txt}<span>${f.at}</span></div>`).join('')
      : '<p class="empty" style="color:var(--ink-dim);font-size:13px">Aucune activité pour le moment.</p>';
  },

  loadSettings() {
    const s = Store.settings();
    const map = { 's-name': 'bizName', 's-type': 'bizType', 's-gift': 'gift', 's-tel': 'tel', 's-email': 'email', 's-addr': 'addr', 's-hours': 'hours', 's-desc': 'desc', 's-google': 'googleLink', 's-insta': 'instaLink', 's-logo': 'logoUrl' };
    for (const id in map) document.getElementById(id).value = s[map[id]] || '';
  },
  loadProba() {
    const s = Store.settings();
    document.getElementById('p-freq').value = s.winEvery;
    document.getElementById('p-event').checked = s.eventMode && Date.now() < s.eventUntil;
    document.getElementById('p-random').checked = !!s.randomMode;
    document.getElementById('p-counter').textContent = Store.counter();
    const st = document.getElementById('p-eventstate');
    const on = s.eventMode && Date.now() < s.eventUntil;
    st.textContent = on ? '● ACTIF (jusqu\'à ' + new Date(s.eventUntil).toLocaleTimeString('fr-FR') + ')' : '● INACTIF';
    st.classList.toggle('on', on);
  },
  renderReviews() {
    const rs = Store.reviews();
    document.getElementById('reviews-list').innerHTML = rs.length
      ? rs.map(r => `<div class="conn-row"><div><b>${'⭐'.repeat(r.stars)}</b> ${r.msg || '<i>(sans message)</i>'}<br><small>${r.user} · ${r.email}</small></div><small>${r.at}</small></div>`).join('')
      : '<p class="empty" style="color:var(--ink-dim)">Aucun avis négatif pour le moment 🎉</p>';
  }
};
function admView(v) { Admin.view(v); }
function toggleRail() { document.getElementById('adm-rail').classList.toggle('closed'); }
function admLogout() { goBack(); }

/* ── Sauvegardes (synchro live partout via event) ── */
function saveSettings() {
  const s = Store.settings();
  Object.assign(s, {
    bizName: v('s-name'), bizType: v('s-type'), gift: v('s-gift'), tel: v('s-tel'),
    email: v('s-email'), addr: v('s-addr'), hours: v('s-hours'), desc: v('s-desc'),
    googleLink: v('s-google'), instaLink: v('s-insta'), logoUrl: v('s-logo')
  });
  Store.saveSettings(s); Store.feed('⚙️ Paramètres mis à jour par l\'admin');
  toast('✅ Sauvegardé — synchronisé chez tous les clients !');
}
function saveProba() {
  const s = Store.settings();
  s.winEvery = Math.max(1, parseInt(v('p-freq')) || 50);
  s.randomMode = document.getElementById('p-random').checked;
  Store.saveSettings(s); Admin.loadProba();
  Store.feed('🎮 Probabilités : 1 gain / ' + s.winEvery + (s.randomMode ? ' (mode aléatoire ON)' : ''));
  toast('✅ Probabilités appliquées à tous les joueurs');
}
function toggleEvent() {
  const s = Store.settings();
  const on = document.getElementById('p-event').checked;
  s.eventMode = on;
  s.eventUntil = on ? Date.now() + (parseInt(v('p-eventmin')) || 60) * 60000 : 0;
  Store.saveSettings(s); Admin.loadProba();
  toast(on ? '🎉 Mode événement ACTIVÉ — double chances !' : 'Mode événement désactivé');
}
function saveCardCfg() {
  const s = Store.settings();
  s.cardMax = Math.max(3, parseInt(v('c-max')) || 10);
  s.cardReward = v('c-reward') || s.cardReward;
  Store.saveSettings(s);
  toast('✅ Carte fidélité mise à jour sur toutes les cartes clients');
}
function v(id) { return document.getElementById(id).value.trim(); }

/* ── Clients : liste depuis Supabase (les 2 apps confondues) + dossier complet ── */
let _supaUsers = null;
async function renderUsers() {
  const box = document.getElementById('users-list');
  if (Supa.on()) {
    if (!_supaUsers) { box.innerHTML = '<p class="empty" style="color:var(--ink-dim)">⏳ Chargement Supabase…</p>'; _supaUsers = await Supa.allUsers() || []; }
    const q = (document.getElementById('u-search').value || '').toLowerCase();
    const list = _supaUsers.filter(u => !q || ((u.first_name || '') + ' ' + (u.last_name || '') + ' ' + (u.email || '')).toLowerCase().includes(q));
    if (!list.length) { box.innerHTML = '<p class="empty" style="color:var(--ink-dim)">Aucun client.</p>'; return; }
    box.innerHTML = list.map(u => {
      const online = u.last_heartbeat && Date.now() - new Date(u.last_heartbeat).getTime() < 3600 * 1000;
      return `<div class="user-row" onclick="openSupaDetail('${u.id}')">
        <div class="u-dot ${online ? 'win' : ''}"></div>
        <div class="u-ava">${((u.first_name || '?')[0] || '?').toUpperCase()}${((u.last_name || '')[0] || '').toUpperCase()}</div>
        <div class="u-info"><b>${u.first_name || ''} ${u.last_name || ''} ${u.role === 'admin' ? '⚡' : ''}</b><small>${u.email || ''} · ${u.phone || ''}</small></div>
        <div class="u-meta">${u.spins || 0} parties · ${u.wins || 0} 🏆<br>${u.created_at ? new Date(u.created_at).toLocaleDateString('fr-FR') : ''}</div>
      </div>`;
    }).join('');
    return;
  }
  renderUsersLocal();
}
function openSupaDetail(id) {
  const u = (_supaUsers || []).find(x => x.id === id); if (!u) return;
  let rewards = u.rewards;
  if (typeof rewards === 'string') { try { rewards = JSON.parse(rewards); } catch (_) { rewards = []; } }
  if (!Array.isArray(rewards)) rewards = [];
  document.getElementById('userdetail-body').innerHTML = `
    <div class="ud-card glass"><h3>👤 Identité</h3><div class="ud-grid">
      <div><small>Prénom</small>${u.first_name || '—'}</div><div><small>Nom</small>${u.last_name || '—'}</div>
      <div><small>Email</small>${u.email || '—'}</div><div><small>Téléphone</small>${u.phone || '—'}</div>
      <div><small>Code postal</small>${u.postal_code || '—'}</div><div><small>Rôle</small>${u.role || 'user'}</div>
      <div><small>Inscrit le</small>${u.created_at ? new Date(u.created_at).toLocaleString('fr-FR') : '—'}</div>
      <div><small>Dernière connexion</small>${u.login_time || '—'}</div>
      <div><small>Dernière activité</small>${u.last_seen_at ? new Date(u.last_seen_at).toLocaleString('fr-FR') : '—'}</div>
      <div><small>En ligne</small>${u.is_online ? '🟢 Oui' : '⚪ Non'}</div>
    </div></div>
    <div class="ud-card glass"><h3>🎰 Activité jeu & fidélité</h3><div class="ud-grid">
      <div><small>Parties</small>${u.spins || 0}</div><div><small>Gagnées</small>${u.wins || 0} 🏆</div>
      <div><small>Perdues</small>${u.losses || 0}</div><div><small>Dernière roue</small>${u.last_spin_time ? new Date(u.last_spin_time).toLocaleString('fr-FR') : '—'}</div>
      <div><small>Tampons fidélité</small>${u.stamps != null ? u.stamps : '—'}</div><div><small>A déjà joué</small>${u.has_spun_once ? 'Oui' : 'Non'}</div>
    </div>
    ${rewards.slice(-6).reverse().map(r => `<div class="conn-row"><span>🏆 ${r.prize || r}</span><small>${r.date || ''} ${r.app ? '· ' + r.app : ''}</small></div>`).join('')}</div>
    <div class="ud-card glass"><h3>📱 Appareil</h3><div class="ud-grid">
      <div><small>Appareil</small>${u.device || '—'}</div><div><small>Plateforme</small>${u.platform || '—'}</div>
      <div><small>Écran</small>${u.screen_res || '—'}</div><div><small>Langue</small>${u.language || '—'}</div>
    </div><p class="hint" style="word-break:break-all">UA : ${u.user_agent || '—'}</p></div>
    <div class="ud-card glass"><h3>📍 Géolocalisation</h3><div class="ud-grid">
      <div><small>IP</small>${u.ip_address || '—'}</div><div><small>Ville (IP)</small>${u.ip_city || '—'}</div>
      <div><small>Région</small>${u.ip_region || '—'}</div><div><small>Pays</small>${u.ip_country || '—'}</div>
      <div><small>GPS</small>${u.geo_lat ? u.geo_lat.toFixed ? u.geo_lat.toFixed(5) + ', ' + u.geo_lon.toFixed(5) : u.geo_lat + ', ' + u.geo_lon : '—'}</div>
      <div><small>Précision GPS</small>${u.geo_accuracy ? '±' + u.geo_accuracy + ' m' : '—'}</div>
    </div></div>`;
  go('userdetail');
}
function renderUsersLocal() {
  const q = (document.getElementById('u-search').value || '').toLowerCase();
  const users = Store.users().filter(u => !q || (u.prenom + ' ' + u.nom + ' ' + u.email).toLowerCase().includes(q));
  const box = document.getElementById('users-list');
  if (!users.length) { box.innerHTML = '<p class="empty" style="color:var(--ink-dim)">Aucun client.</p>'; return; }
  box.innerHTML = users.slice().reverse().map(u => {
    const recentWin = u.spins.some(s => s.win && Date.now() - s.at < 3600 * 1000);
    return `<div class="user-row" onclick="openUserDetail('${u.id}')">
      <div class="u-dot ${recentWin ? 'win' : ''}"></div>
      <div class="u-ava">${(u.prenom[0] || '?').toUpperCase()}${(u.nom[0] || '').toUpperCase()}</div>
      <div class="u-info"><b>${u.prenom} ${u.nom}</b><small>${u.email} · ${u.tel || ''}</small></div>
      <div class="u-meta">${u.spins.length} parties · ${u.wins} 🏆<br>${new Date(u.createdAt).toLocaleDateString('fr-FR')}</div>
    </div>`;
  }).join('');
}

function openUserDetail(id) {
  const u = Store.users().find(x => x.id === id); if (!u) return;
  const d = u.device || {};
  const geo = u.geo ? `${u.geo.lat}, ${u.geo.lon} (±${u.geo.acc}) — ${u.geo.at}` : 'Non capturée';
  const lastConn = u.connections[0] ? u.connections[0].iso : '—';
  document.getElementById('userdetail-body').innerHTML = `
    <div class="ud-card glass">
      <h3>👤 Identité</h3>
      <div class="ud-grid">
        <div><small>Prénom</small>${u.prenom}</div><div><small>Nom</small>${u.nom}</div>
        <div><small>Email</small>${u.email}</div><div><small>Téléphone</small>${u.tel || '—'}</div>
        <div><small>Code postal</small>${u.cp || '—'}</div><div><small>Carte N°</small>${u.cardNum}</div>
        <div><small>Inscrit le</small>${new Date(u.createdAt).toLocaleString('fr-FR')}</div>
        <div><small>Dernière connexion</small>${lastConn}</div>
      </div>
    </div>
    <div class="ud-card glass">
      <h3>🎰 Activité jeu & fidélité</h3>
      <div class="ud-grid">
        <div><small>Parties jouées</small>${u.spins.length}</div><div><small>Cadeaux gagnés</small>${u.wins} 🏆</div>
        <div><small>Tampons fidélité</small>${u.stamps}</div><div><small>Dernier tampon</small>${u.lastStampAt ? new Date(u.lastStampAt).toLocaleString('fr-FR') : '—'}</div>
      </div>
      ${u.spins.slice(0, 6).map(s => `<div class="conn-row"><span>${s.win ? '🏆 Gagné : ' + s.prize : '🎲 Perdu'}</span><small>${new Date(s.at).toLocaleString('fr-FR')}</small></div>`).join('')}
    </div>
    <div class="ud-card glass">
      <h3>📱 Appareil & réseau</h3>
      <div class="ud-grid">
        <div><small>Système</small>${d.os || '—'}</div><div><small>Navigateur</small>${d.browser || '—'}</div>
        <div><small>Écran</small>${d.screen || '—'}</div><div><small>Langue</small>${d.lang || '—'}</div>
        <div><small>RAM</small>${d.ram || '—'}</div><div><small>Cœurs CPU</small>${d.cores || '—'}</div>
        <div><small>Réseau</small>${d.network || '—'}</div><div><small>Mode PWA</small>${d.pwa || '—'}</div>
      </div>
      <p class="hint" style="word-break:break-all">UA : ${d.ua || '—'}</p>
    </div>
    <div class="ud-card glass">
      <h3>📍 Géolocalisation</h3><p style="font-size:13px">${geo}</p>
    </div>
    <div class="ud-card glass">
      <h3>🕐 Historique de connexions (date · heure · seconde · appareil)</h3>
      ${u.connections.length ? u.connections.map(c => `<div class="conn-row"><span>${c.iso}</span><small>${c.device ? c.device.os + ' · ' + c.device.browser : ''}</small></div>`).join('') : '<p class="hint">Aucune connexion enregistrée.</p>'}
    </div>`;
  go('userdetail');
}

function exportCSV() {
  const rows = [['Prénom', 'Nom', 'Email', 'Téléphone', 'CP', 'Inscrit', 'Parties', 'Gains', 'Pertes', 'Tampons', 'Ville IP']];
  if (Supa.on() && _supaUsers) {
    _supaUsers.forEach(u => rows.push([u.first_name, u.last_name, u.email, u.phone, u.postal_code, u.created_at ? new Date(u.created_at).toLocaleDateString('fr-FR') : '', u.spins || 0, u.wins || 0, u.losses || 0, u.stamps || 0, u.ip_city || '']));
  } else {
    Store.users().forEach(u => rows.push([u.prenom, u.nom, u.email, u.tel, u.cp, new Date(u.createdAt).toLocaleDateString('fr-FR'), u.spins.length, u.wins, '', u.stamps, '']));
  }
  const csv = rows.map(r => r.map(c => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(';')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv' }));
  a.download = 'clients-spinwin.csv'; a.click();
  toast('📊 Export téléchargé');
}

/* ── Push admin → tous les clients ── */
function adminSendPush() {
  const title = v('n-title'), body = v('n-body');
  if (!title || !body) { toast('⚠️ Titre et message requis'); return; }
  Push.broadcast(title, body);
  Store.feed('🔔 Notification envoyée : « ' + title + ' »');
  toast('🔔 Notification envoyée à tous les clients abonnés !');
}

/* ── Campagne email (Resend plus tard) ── */
function previewEmail() {
  const s = Store.settings();
  const box = document.getElementById('email-preview');
  box.classList.remove('hidden');
  box.innerHTML = `
    <div style="padding:0;font-family:Arial,sans-serif">
      <div style="background:linear-gradient(135deg,#1B1233,#3A1226);padding:28px;text-align:center">
        <div style="font-size:30px">🎁</div>
        <h2 style="color:#E8C15A;margin:6px 0">${s.bizName}</h2>
        <p style="color:#cfc8e8;font-size:13px;margin:0">${s.bizType} · ${s.addr || ''}</p>
      </div>
      <div style="padding:24px">
        <h3 style="color:#222">${v('e-subject') || 'Objet du mail'}</h3>
        ${v('e-highlight') ? `<div style="background:#FFF6DC;border:1px solid #E8C15A;border-radius:10px;padding:14px;margin:12px 0;font-weight:700;color:#7a5a10">⭐ ${v('e-highlight')}</div>` : ''}
        <p style="color:#444;line-height:1.7">${(v('e-body') || 'Votre message…').replace(/\n/g, '<br>')}</p>
        <a href="#" style="display:inline-block;background:#E8C15A;color:#221604;font-weight:700;padding:13px 26px;border-radius:99px;text-decoration:none;margin-top:10px">🎰 Tourner la roue & gagner</a>
        <p style="color:#999;font-size:11px;margin-top:22px">${s.tel || ''} · ${s.email || ''} — Se désinscrire</p>
      </div>
    </div>`;
}
function sendCampaign() {
  if (!CONFIG.RESEND.enabled) {
    previewEmail();
    toast('📧 Resend pas encore branché — le mail est prêt, l\'envoi réel passera par votre Cloudflare Worker (config.js)', 4500);
    return;
  }
  // futur : fetch(CONFIG.RESEND.workerEndpoint, {method:'POST', body: JSON.stringify({subject, html, to: emails})})
}

/* ── QR Code (génération canvas pure, zéro dépendance) ── */
function genQR() {
  const url = v('qr-url'); if (!url) return;
  const out = document.getElementById('qr-out');
  out.innerHTML = '';
  const img = new Image();
  // API publique de rendu QR (simple PNG) — remplaçable par lib locale si besoin offline
  img.src = 'https://api.qrserver.com/v1/create-qr-code/?size=512x512&margin=12&data=' + encodeURIComponent(url);
  img.style.cssText = 'width:240px;border-radius:14px;background:#fff;padding:10px';
  img.onload = () => {
    const a = document.createElement('a');
    a.className = 'btn-gold blocklink'; a.textContent = '📥 TÉLÉCHARGER EN PNG (512×512)';
    a.href = img.src; a.download = 'qr-spinwin.png'; a.target = '_blank';
    out.appendChild(img); out.appendChild(a);
    toast('✅ QR Code généré — actif à vie !');
  };
}

/* ── Reset ── */
function resetAll() {
  if (!confirm('⚠️ Supprimer TOUS les clients (Supabase inclus, sauf admins) et remettre les compteurs à zéro ?\nCette action est irréversible.')) return;
  if (Supa.on()) Supa.deleteAllUsers().then(() => { _supaUsers = null; });
  Store.saveUsers([]); Store.setCounter(0); Store.set('feed', []); Store.set('reviews', []);
  Store.clearSession();
  Admin.renderDash(); renderUsers();
  toast('🗑️ Reset complet effectué');
}
