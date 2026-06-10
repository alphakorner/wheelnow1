/* ═══════════════════════════════════════════
   SPINWIN VIP — push.js
   Notifications : demande après l'auth, notifs locales via SW,
   broadcast admin → tous les abonnés. La diffusion multi-appareils
   réelle (Web Push + VAPID) se branchera sur Supabase + Worker
   (endpoints déjà prévus dans config.js).
   ═══════════════════════════════════════════ */
const Push = {
  async ask() {
    if (!('Notification' in window)) { toast('⚠️ Notifications non supportées sur ce navigateur'); return false; }
    const p = await Notification.requestPermission();
    if (p === 'granted') {
      const u = Store.session(); if (u) Store.updateUser(u.id, { pushGranted: true });
      this.localNotify('🎰 SpinWin VIP', 'Notifications activées — vous serez prévenu·e des offres et de vos gains !');
      return true;
    }
    return false;
  },

  async localNotify(title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) reg.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png', vibrate: [80, 40, 80], tag: 'spinwin' });
      else new Notification(title, { body, icon: 'icon-192.png' });
    } catch (e) { try { new Notification(title, { body }); } catch (_) {} }
  },

  /* Broadcast admin : notifie immédiatement les navigateurs ayant autorisé.
     Futur Supabase/Worker : POST des subscriptions → Web Push à tous les appareils,
     même app fermée. */
  broadcast(title, body) {
    this.localNotify(title, body);
    const q = Store.get('pushQueue', []);
    q.unshift({ title, body, at: Date.now() });
    Store.set('pushQueue', q.slice(0, 20));
  },

  // À l'ouverture, livrer les notifications admin en attente (<48h) aux clients abonnés
  deliverPending() {
    const u = Store.session(); if (!u || !u.pushGranted) return;
    const q = Store.get('pushQueue', []);
    const seen = Store.get('pushSeen_' + u.id, 0);
    q.filter(n => n.at > seen && Date.now() - n.at < 48 * 3600 * 1000).reverse()
      .forEach(n => this.localNotify(n.title, n.body));
    Store.set('pushSeen_' + u.id, Date.now());
  }
};
function askNotifs() { closeModals(); Push.ask(); }
window.addEventListener('DOMContentLoaded', () => setTimeout(() => Push.deliverPending(), 1500));
