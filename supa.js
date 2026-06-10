/* ═══════════════════════════════════════════
   SPINWIN VIP — supa.js
   Pont Supabase — MÊME base, MÊMES tables, MÊME schéma
   que wheel.alpha-korner.com (ROUE-ROUGE).
   → Les clients existants se connectent avec leurs identifiants actuels.
   → Les nouveaux comptes sont visibles dans les 2 apps.
   ═══════════════════════════════════════════ */
let db = null;
(function initSupa() {
  try {
    if (window.supabase && CONFIG.SUPABASE.enabled) {
      db = window.supabase.createClient(CONFIG.SUPABASE.url, CONFIG.SUPABASE.anonKey);
      console.log('✅ Supabase connecté (base partagée vip_profiles)');
    }
  } catch (e) { console.warn('Supabase off:', e); }
})();

const Supa = {
  on() { return !!db; },

  async geoIP() {
    try {
      const g = await Promise.race([fetch('https://ipapi.co/json/').then(r => r.json()), new Promise((_, rj) => setTimeout(rj, 3000))]);
      return { ip_address: g.ip || '', ip_city: g.city || '', ip_region: g.region || '', ip_country: g.country_name || '' };
    } catch (_) { return { ip_address: '', ip_city: '', ip_region: '', ip_country: '' }; }
  },

  deviceFields() {
    return {
      device: navigator.platform || '', screen_res: screen.width + 'x' + screen.height,
      language: navigator.language || '', user_agent: navigator.userAgent || '', platform: navigator.platform || ''
    };
  },

  /* ── Inscription : Supabase Auth + profil au format EXACT de l'autre app ── */
  async signup({ prenom, nom, email, tel, pass, cp }) {
    if (!this.on()) return { local: true };
    const geo = await this.geoIP();
    const { error: suErr } = await db.auth.signUp({ email, password: pass, options: { data: { first_name: prenom, last_name: nom, phone: tel, postal_code: cp } } });
    const { data: lg, error: liErr } = await db.auth.signInWithPassword({ email, password: pass });
    if (liErr) return { error: (suErr && suErr.message) || liErr.message };
    const now = new Date();
    const profileData = {
      id: lg.user.id, email, first_name: prenom, last_name: nom, phone: tel, postal_code: cp,
      role: 'user', spins: 0, wins: 0, losses: 0, has_spun_once: false, last_spin_time: null, rewards: [],
      ...geo, ...this.deviceFields(),
      login_time: now.toLocaleString('fr-FR'), created_at: now.toISOString(),
      last_seen_at: now.toISOString(), is_online: true, last_heartbeat: now.toISOString()
    };
    await db.from('vip_profiles').upsert(profileData, { onConflict: 'id' });
    return { profile: profileData };
  },

  /* ── Connexion : compte existant des 2 apps ── */
  async login(email, pass) {
    if (!this.on()) return { local: true };
    const { data, error } = await db.auth.signInWithPassword({ email, password: pass });
    if (error) return { error: 'Email ou mot de passe incorrect.' };
    let { data: profile } = await db.from('vip_profiles').select('*').eq('id', data.user.id).single();
    if (!profile) {
      const m = data.user.user_metadata || {};
      profile = {
        id: data.user.id, email, first_name: m.first_name || '', last_name: m.last_name || '',
        phone: m.phone || '', postal_code: m.postal_code || '', role: 'user',
        spins: 0, wins: 0, losses: 0, has_spun_once: false, rewards: [],
        login_time: new Date().toLocaleString('fr-FR'), created_at: new Date().toISOString(),
        last_seen_at: new Date().toISOString(), is_online: true, last_heartbeat: new Date().toISOString()
      };
      await db.from('vip_profiles').upsert(profile, { onConflict: 'id' });
    }
    if (typeof profile.rewards === 'string') { try { profile.rewards = JSON.parse(profile.rewards); } catch (_) { profile.rewards = []; } }
    if (!Array.isArray(profile.rewards)) profile.rewards = [];
    // mise à jour des infos de connexion (mêmes champs que l'autre app)
    const geo = await this.geoIP();
    db.from('vip_profiles').update({
      last_seen_at: new Date().toISOString(), login_time: new Date().toLocaleString('fr-FR'),
      ...this.deviceFields(), is_online: true, last_heartbeat: new Date().toISOString(), ...geo
    }).eq('id', data.user.id).then(() => {});
    return { profile };
  },

  /* ── Résultat de partie : mêmes compteurs que l'autre app ── */
  async recordSpin(profileId, isWin, prize) {
    if (!this.on() || !profileId) return;
    const { data: p } = await db.from('vip_profiles').select('spins,wins,losses,rewards').eq('id', profileId).single();
    if (!p) return;
    let rewards = p.rewards;
    if (typeof rewards === 'string') { try { rewards = JSON.parse(rewards); } catch (_) { rewards = []; } }
    if (!Array.isArray(rewards)) rewards = [];
    if (isWin) rewards.push({ prize, date: new Date().toLocaleString('fr-FR'), app: 'spinwin' });
    await db.from('vip_profiles').update({
      spins: (p.spins || 0) + 1,
      wins: (p.wins || 0) + (isWin ? 1 : 0),
      losses: (p.losses || 0) + (isWin ? 0 : 1),
      has_spun_once: true, last_spin_time: new Date().toISOString(), rewards
    }).eq('id', profileId);
  },

  /* ── Tampons fidélité (colonnes ajoutées par toi : stamps, last_stamp_at — cf README) ── */
  async recordStamp(profileId, stamps) {
    if (!this.on() || !profileId) return;
    try { await db.from('vip_profiles').update({ stamps, last_stamp_at: new Date().toISOString() }).eq('id', profileId); } catch (_) {}
  },

  /* ── GPS appareil → mêmes champs geo_* que l'autre app ── */
  captureGPS(profileId) {
    if (!this.on() || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(pos => {
      db.from('vip_profiles').update({
        geo_lat: pos.coords.latitude, geo_lon: pos.coords.longitude,
        geo_accuracy: Math.round(pos.coords.accuracy), geo_time: new Date().toISOString()
      }).eq('id', profileId).then(() => {});
    }, () => {}, { timeout: 6000 });
  },

  /* ── Liste complète pour l'admin (les 2 apps confondues) ── */
  async allUsers() {
    if (!this.on()) return null;
    const { data, error } = await db.from('vip_profiles').select('*').order('created_at', { ascending: false });
    return error ? null : data;
  },

  async deleteAllUsers() {
    if (!this.on()) return;
    await db.from('vip_profiles').delete().neq('role', 'admin');
  },

  async logout() { if (this.on()) { try { await db.auth.signOut(); } catch (_) {} } }
};
