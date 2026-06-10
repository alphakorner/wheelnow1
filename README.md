# 🎰 SpinWin VIP — Roue de fidélisation PWA pro

Web app de gamification & fidélisation pour restaurants, boulangeries, traiteurs, boutiques — déployable sur **GitHub Pages**, coût 0 €. Design « Casino Royale Moderne » : noir abysse, or champagne, verre dépoli, animations partout.

## 🗄️ Supabase — base PARTAGÉE avec wheel.alpha-korner.com
SpinWin est branché sur **ta base existante** (`msonllpwifyrjomscgsb.supabase.co`, table `vip_profiles`, Supabase Auth) :
- ✅ **Tes clients existants** de l'autre roue se connectent sur SpinWin avec **les mêmes identifiants** (rien à injecter : c'est la même table, ils apparaissent déjà dans l'admin).
- ✅ **Un compte créé sur SpinWin** apparaît instantanément dans l'autre app (mêmes colonnes : `first_name`, `spins`, `wins`, `losses`, `rewards`, IP/ville, appareil…).
- ✅ Les parties jouées incrémentent les **mêmes compteurs** dans les 2 apps.
- 💳 Pour synchroniser les **tampons fidélité** sur Supabase, ajoute 2 colonnes (SQL Editor) :
```sql
alter table vip_profiles add column if not exists stamps int default 0;
alter table vip_profiles add column if not exists last_stamp_at timestamptz;
```
(Sans ces colonnes, les tampons restent locaux — tout le reste fonctionne.)

## 🚀 Déploiement (2 minutes)
1. Crée un dépôt GitHub (ex. `SpinWin`), pousse les 13 fichiers à la racine.
2. Settings → Pages → Branch `main` → `/ (root)` → Save.
3. URL : `https://TONCOMPTE.github.io/SpinWin/` — génère le QR dans l'admin → imprime → tables/caisse.

## 📁 Architecture (format Strass&Go)
| Fichier | Rôle |
|---|---|
| `index.html` | Toutes les pages (accueil, auth, roue, carte, admin, dossier client) + modales |
| `styles.css` | Design system complet |
| `config.js` | Réglages + emplacements Supabase / Resend / VAPID (Cloudflare Worker plus tard) |
| `store.js` | Couche données — localStorage aujourd'hui, **même interface pour Supabase demain** |
| `audio.js` | Sons casino générés en WebAudio (clac picot, jackpot, perdu) + vibreur |
| `wheel.js` | Roue SVG — son + vibration + flap **synchronisés au passage exact de chaque picot** |
| `app.js` | Navigation/historique, anti pull-to-refresh, auth, jeu, carte fidélité, wallet |
| `admin.js` | Admin complet (toutes options réelles et reliées) |
| `push.js` | Notifications (demande post-connexion, broadcast admin) |
| `sw.js` | PWA offline + handler Web Push prêt |
| `manifest.json`, `icon-192/512.png` | Installation écran d'accueil |

## 🔑 Accès admin caché
Double-tap sur le texte de copyright en bas de l'accueil → code **Treza670**.

## 💳 Système de tampon anti-triche (comment ça marche)
Question posée : *comment faire pour que le client ajoute un tampon en caisse, max 1 fois / 2h ?*
La solution retenue (la plus simple ET robuste pour un commerce) :
1. **Code caisse du jour** : l'app génère chaque jour un code à 4 chiffres déterministe (visible uniquement dans l'admin, onglet QR). Le gérant l'affiche en caisse ou le donne oralement au moment du paiement.
2. Le client le saisit sur sa carte → tampon ajouté. Le code change tous les jours, donc impossible de tamponner de chez soi le lendemain.
3. **Cooldown 2h** stocké sur le compte client (et plus tard verrouillé côté serveur via Supabase RLS — un client ne peut pas modifier `lastStampAt`).
Alternatives prévues plus tard : QR code dynamique en caisse (rotation toutes les 5 min) ou scan NFC — la structure du code le permet déjà.

## 📲 Wallet
Bouton « Ajouter au Wallet » → aujourd'hui télécharge la carte PNG (compatible toutes marques). Google Wallet / Samsung Wallet nécessitent un JWT signé serveur, Apple Wallet un compte développeur payant (.pkpass) — les deux se brancheront via le Cloudflare Worker prévu dans `config.js`.

## 🔔 Notifications
Demandées après la connexion (page d'arrivée). L'admin envoie titre + message → livrés à tous les clients ayant autorisé. Le vrai Web Push multi-appareils (app fermée) se branchera avec Supabase (table `vip_push_subs`) + Worker VAPID — `sw.js` est déjà prêt.

## 🎮 Probabilités synchronisées
Compteur **global** tous clients confondus : réglé sur 1/50, la 50ᵉ partie jouée (peu importe qui) gagne, puis remise à zéro. Mode Événement = chances doublées pendant X minutes. Mode Aléatoire = ~22 % par tour. Tout est piloté en live depuis l'admin.

## ⏭️ Étape suivante (quand tu veux)
- Brancher Supabase (`config.js` → `enabled: true` + tables listées) : `store.js` garde la même interface.
- Cloudflare Worker : Resend (campagnes mail), Web Push VAPID, Wallet signé.

© By Brice Jct — Alpha OS — Groupe Alpha Nex Strasbourg
