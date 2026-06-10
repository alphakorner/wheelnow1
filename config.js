/* ═══════════════════════════════════════════
   SPINWIN VIP — config.js
   Configuration centrale. Les clés sensibles passeront
   plus tard par un Cloudflare Worker (jamais en clair ici).
   ═══════════════════════════════════════════ */
const CONFIG = {
  APP_NAME: 'SpinWin VIP',
  VERSION: '1.0.0',
  ADMIN_CODE: 'Treza670',

  // ── Supabase (à brancher plus tard) ──
  SUPABASE: {
    enabled: true,   // MÊME base que wheel.alpha-korner.com → clients partagés entre les 2 apps
    url: 'https://msonllpwifyrjomscgsb.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1zb25sbHB3aWZ5cmpvbXNjZ3NiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQxOTQyMjksImV4cCI6MjA4OTc3MDIyOX0.B6zrH3_Mb7Z2TZnM_YNSPNi4ICZHbO25zRnvbZzx_NQ',
    tables: { profiles: 'vip_profiles', config: 'vip_config', spins: 'vip_spins', stamps: 'vip_stamps', push: 'vip_push_subs', reviews: 'vip_reviews' }
  },

  // ── Resend via Cloudflare Worker (à brancher plus tard) ──
  RESEND: {
    enabled: false,
    workerEndpoint: 'https://votre-worker.workers.dev/send-campaign'
  },

  // ── Push (VAPID via Worker, plus tard) ──
  PUSH: {
    vapidPublicKey: '',
    workerEndpoint: 'https://votre-worker.workers.dev/push'
  },

  // ── Réglages par défaut du commerce (modifiables dans l'admin) ──
  DEFAULTS: {
    bizName: 'LE GRAND VIP',
    bizType: 'Restaurant',
    gift: 'Menu Offert',
    tel: '03 53 63 03 32',
    email: 'contact@legrandvip.fr',
    addr: 'Strasbourg',
    hours: '11h30 – 23h, 7j/7',
    desc: 'Tentez votre chance et remportez des cadeaux exclusifs !',
    googleLink: '',
    instaLink: '',
    logoUrl: '',
    winEvery: 50,          // 1 gain toutes les X parties (compteur global)
    eventMode: false,      // double les chances
    eventUntil: 0,
    randomMode: false,     // ~22% par tour
    cardMax: 10,           // tampons nécessaires
    cardReward: '1 menu offert',
    stampCooldownMs: 2 * 60 * 60 * 1000   // 1 tampon / 2h
  },

  // Segments de la roue (8) — 'gift' = segment gagnant
  SEGMENTS: [
    { label: '🎁 CADEAU', type: 'gift',  color: '#F5B301', text: '#3A2A00' },
    { label: 'Pas de chance', type: 'lose', color: '#EDE7FB', text: '#5B21B6' },
    { label: 'Retentez !', type: 'lose', color: '#7C3AED', text: '#FFFFFF' },
    { label: 'Presque…', type: 'lose', color: '#EDE7FB', text: '#5B21B6' },
    { label: '🎁 CADEAU', type: 'gift',  color: '#E03A4E', text: '#FFFFFF' },
    { label: 'Dommage', type: 'lose', color: '#7C3AED', text: '#FFFFFF' },
    { label: 'Pas cette fois', type: 'lose', color: '#EDE7FB', text: '#5B21B6' },
    { label: 'Encore un peu', type: 'lose', color: '#7C3AED', text: '#FFFFFF' }
  ]
};
