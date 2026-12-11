# Insidy NFC — cartes NFC et QR codes pour avis Google

SaaS vendu avec des cartes NFC et des QR codes « Laissez-nous un avis Google ». Le client approche son téléphone de la carte et arrive **directement** sur la page « Écrire un avis » du commerce. Le commerçant suit ses scans depuis son espace.

La valeur est dans la plateforme, pas dans la carte.

- **Site en ligne** : https://insidy-nfc.vercel.app
- **Projet** : stage d'Idir chez Insidy, tuteur Thibault
- **État** : MVP terminé et testé avec une vraie carte NFC (20/11/2026)

---

## Comment ça marche

```
Carte NFC / QR code
   │  contient seulement : https://insidy-nfc.vercel.app/n/<code>   (NFC)
   │                    ou https://insidy-nfc.vercel.app/q/<code>   (QR)
   ▼
Serveur Insidy NFC
   1. lit le code de la carte et la source (NFC ou QR)
   2. cherche la carte dans la base
   3. enregistre le scan (date, NFC/QR, iPhone/Android)
   4. répond « HTTP 302 » : le téléphone part vers Google
   ▼
Page Google « Écrire un avis »     (≈ 0,1 s, aucune page intermédiaire)
```

La puce ne contient **jamais** l'adresse Google, seulement celle du SaaS. On peut donc :

- **changer la destination** sans reprogrammer la carte (nouveau lien Google : toutes les cartes suivent) ;
- **désactiver** une carte perdue ou volée ;
- **compter les scans**, puisque chaque passage traverse le serveur.

Carte inconnue, en attente ou désactivée : page simple « Cette carte n'est pas disponible », sans erreur technique.

### Cycle de vie d'une carte

| Statut | Signification |
|---|---|
| `pending` | Carte préparée d'avance par Insidy, rattachée à personne |
| `active` | Activée par un commerçant (code + boutique + nom) : redirige vers Google |
| `disabled` | Désactivée par le commerçant : affiche « carte indisponible » |

Chaque carte a un **code public aléatoire de 10 caractères** (pas NFC-001, NFC-002…), pour qu'on ne puisse pas deviner les cartes des autres, et un **nom** (« Comptoir », « Terrasse »…) pour comparer leurs performances.

---

## Règles du produit (non négociables)

- **Tap → Google, toujours.** Jamais de « Êtes-vous satisfait ? » avant Google : filtrer les avis négatifs est interdit par Google.
- **Tracking honnête.** Un scan n'est jamais présenté comme un avis. Un taux scan → avis sera toujours affiché comme « estimé ».
- **Sécurité.** Isolation stricte entre entreprises clientes, clés jamais dans le code, entrées validées côté serveur, RGPD.

---

## Fonctionnalités

### Redirection (cœur du produit)
- Routes `/n/[code]` (NFC) et `/q/[code]` (QR) : redirection 302 immédiate vers Google.
- Enregistrement du scan : carte, boutique, date, source NFC/QR, type d'appareil (iOS, Android, ordinateur), redirigé ou non.
- Un seul appel à la base par scan (fonction SQL `record_scan`).
- Aucune adresse IP ni donnée personnelle enregistrée.

### Espace commerçant (`/tableau-de-bord`)
- **Rôles** (appliqués par la base, RLS) :
  | Rôle | Voit | Peut |
  |---|---|---|
  | Super admin (Insidy) | Toute la plateforme (`/admin`) | Tout |
  | Admin de l'organisation | Toutes les boutiques, cartes, statistiques | Tout gérer, inviter tous les rôles |
  | Responsable de magasin | Sa boutique (une seule), ses cartes, les stats de chaque collaborateur | Gérer les cartes de sa boutique, inviter et retirer ses collaborateurs |
  | Collaborateur | Sa ou ses cartes attribuées et leurs stats | Consulter seulement |
- **Inscription / connexion** par email et mot de passe (confirmation par email, **mot de passe oublié**).
- **Menu** : Vue d'ensemble, Mes boutiques, Mes cartes, Statistiques, Paramètres (colonne sur ordinateur, onglets sur téléphone).
- **Vue d'ensemble** : scans du jour et sur 30 jours (avec évolution), cartes actives, boutiques, top 3 des cartes, étapes guidées pour démarrer.
- **Boutiques** : ajout, modification (nom, lien Google), cartes actives et scans sur 30 jours par boutique.
- **Cartes** : fiche par carte (statut, scans sur 30 jours et évolution, identifiant, dates de création et d'activation), copier le lien, QR code PNG / SVG, aperçu de la page Google (sans compter de scan), renommage, désactivation et retrait avec confirmation. Filtres par boutique, statut et recherche ; pagination par 20.
- **Statistiques** (7 jours / 30 jours / 12 mois) : scans, aujourd'hui, moyenne par jour, évolution vs période précédente, redirigés vers Google, carte et boutique les plus actives, NFC / QR, appareils (iPhone, Android, ordinateur, **non identifié**), graphique avec infobulle et tableau, définitions « scan », « redirigé », « non identifié ».
- **Paramètres** : nom de l'entreprise, **équipe** (inviter un collègue par lien sécurisé, valable 7 jours, à usage unique ; retirer un membre), changement de mot de passe, export des données, suppression du compte.
- **Guide de démarrage** dans la vue d'ensemble : 4 étapes cochées automatiquement.
- **Expérience** : squelettes de chargement, messages de confirmation après chaque action, page d'erreur avec « Réessayer » en cas de coupure réseau.

### Espace admin (`/admin`, réservé aux administrateurs Insidy)
- Accès : se connecter avec son compte habituel, puis bouton **Admin** dans l'en-tête (ou `/admin`). Non-admin : page 404.
- **Vue globale** : entreprises, utilisateurs, boutiques, scans, cartes par statut.
- **Entreprises** : fiche détaillée (statistiques, membres, boutiques, cartes), renommer, ajouter / retirer un membre, changer son rôle.
- **Utilisateurs** : comptes inscrits, email confirmé, dernière connexion, entreprise. Aucun mot de passe visible.
- **Cartes et lots** : création de lots de cartes vierges, export CSV, QR codes, désactiver / retirer une carte.
- **Paramètres du site** : email de contact, bandeau de la page d'accueil, **mode bêta** (bandeau + « Donner mon avis ») et **code d'accès à l'inscription** pour un pilote gratuit, sans redéployer.
- **Retours des testeurs** : messages envoyés depuis le bouton « Donner mon avis ».
- **Sites à valider** : validation, refus ou révocation des sites déclarés par les entreprises (révoquer coupe immédiatement les cartes concernées).
- **Journal** : toutes les actions admin (écrit par la base, non modifiable).
- Ajouter un administrateur : à la main dans Supabase (voir la fin de la migration 0008).

---

## Stack technique

| Outil | Rôle |
|---|---|
| **Next.js 16** (App Router, TypeScript) | Site, routes de redirection, tableau de bord |
| **Supabase** | Base PostgreSQL, authentification, isolation par RLS |
| **Tailwind CSS 4** | Styles, charte graphique Insidy |
| **Vercel** | Hébergement, déploiement automatique à chaque push sur `main` |

Même stack que DecoFlow, la plateforme de Thibault en production : il sait la maintenir et l'héberger, et la RLS de Supabase gère l'isolation entre clients.

> ⚠️ Next.js 16 diffère des versions précédentes (`middleware` renommé `proxy`, `cacheComponents`…). Lire `node_modules/next/dist/docs/` avant de coder.

---

## Base de données

| Table | Contenu |
|---|---|
| `organizations` | Entreprises clientes |
| `organization_members` | Lien utilisateur ↔ entreprise, avec rôle (`owner`, `manager`) |
| `stores` | Boutiques et leur lien Google « Écrire un avis » |
| `cards` | Cartes : code public, nom, statut, boutique |
| `scan_events` | Scans : carte, date, NFC/QR, appareil, redirigé ou non |

### Fonctions SQL

| Fonction | Rôle | Qui peut l'appeler |
|---|---|---|
| `record_scan` | Trouve la carte, enregistre le scan, renvoie le lien Google | Tout le monde (route de redirection) |
| `activate_card` | Active une carte `pending` dans une boutique de l'utilisateur | Utilisateurs connectés |
| `create_organization` | Crée l'entreprise et y rattache l'utilisateur comme propriétaire | Utilisateurs connectés |
| `scan_stats` | Statistiques regroupées par jour, carte, source (heure de Paris) | Utilisateurs connectés (RLS) |
| `detach_card` | Retire une carte de l'entreprise (retour « pending ») | Utilisateurs connectés |
| `purge_old_scans` | Supprime les scans de plus de 13 mois | Tâche planifiée uniquement (pg_cron, chaque nuit à 3 h UTC) |

### Migrations (`supabase/migrations/`)

À exécuter **dans l'ordre**, dans Supabase → SQL Editor :

1. `0001_initial_schema.sql` : tables, RLS, `record_scan`, `activate_card`
2. `0002_create_organization.sql` : création d'entreprise
3. `0003_restrict_card_updates.sql` : un commerçant ne peut modifier que le nom et le statut de ses cartes
4. `0004_scan_stats.sql` : statistiques
5. `0005_purge_old_scans.sql` : suppression automatique des scans de plus de 13 mois (pg_cron)
6. `0006_detach_card.sql` : retrait d'une carte
7. `0007_strict_google_review_url.sql` : seuls les liens de collecte d'avis Google sont acceptés
8. `0008_platform_admin.sql` : espace admin (administrateurs, journal, lots de cartes, paramètres du site)
9. `0009_delete_account.sql` : suppression du compte par le commerçant (RGPD)
10. `0010_admin_organizations.sql` : gestion des entreprises et de leurs membres par l'admin
11. `0011_realtime_scans.sql` : tableau de bord en temps réel
12. `0012_website_destinations.sql` : cartes vers le site de l'entreprise (domaines validés par un admin)
13. `0013_google_places.sql` : boutiques reliées à Google (Place ID) et compteur du quota gratuit
14. `0014_store_address.sql` : adresse des boutiques (carte Google Maps à côté des cartes)
15. `0015_invitations.sql` : équipe et invitations de collègues par lien
16. `0016_beta_mode.sql` : mode bêta (pilote gratuit) : code d'accès privé, retours des testeurs
17. `0017_store_roles.sql` : rôles par magasin (admin d'organisation, responsable de magasin, collaborateur), cartes attribuées aux collaborateurs
18. `0018_monthly_report.sql` : bilan mensuel par email (préférence par membre). Envoi : `/taches/rapport-mensuel` (Vercel Cron, `vercel.json`), variables `BREVO_API_KEY`, `EMAIL_SENDER`, `CRON_SECRET`
19. `0019_short_codes_preassigned.sql` : code court à imprimer sur la carte (« K7M-4PX »), lots de cartes attribués à un client (« cartes à installer », sans code à taper), limite de 10 essais ratés par heure pour relier une carte
20. `0020_quick_login.sql` : connexion rapide sur téléphone par QR (lien valable 5 min, usage unique)
21. `0021_card_numbers.sql` : numéro de carte par entreprise (1, 2, 3…), attribué automatiquement, modifiable par l'admin Insidy
22. `0022_google_business_profile.sql` : connexion du compte Google de l'entreprise (jeton chiffré), fiche Business Profile de chaque boutique ; tous les avis et réponses dans Statistiques

---

## Sécurité

- **RLS (Row Level Security)** sur toutes les tables : chaque utilisateur ne voit et ne modifie que les données de son entreprise. C'est la base qui l'impose, même si on contourne le site.
- **Droits par colonne** sur les cartes : seuls `name` et `status` sont modifiables par un commerçant.
- **Lien Google contrôlé trois fois** (formulaire, base, puis juste avant chaque redirection) : uniquement les 3 formats de lien d'avis (`search.google.com/local/writereview?placeid=…`, `g.page/r/…/review`, `maps.app.goo.gl/…`), paramètres `utm_` retirés. Refusés : autres domaines, faux sous-domaines (`google.evil.com`), redirecteur de Google (`google.com/url?q=…`). Le domaine ne peut pas servir à rediriger vers un site frauduleux (testé).
- **Messages neutres** : « Code inconnu ou carte déjà activée », « Email ou mot de passe incorrect ». On ne révèle ni les codes valides ni les emails inscrits.
- **Clés** uniquement dans `.env.local` (ignoré par Git) et dans les variables d'environnement Vercel. La clé secrète n'est jamais exposée au navigateur.
- **`proxy.ts`** protège `/tableau-de-bord` et ne s'applique pas aux routes `/n/` et `/q/`, qui restent instantanées.
- **RGPD** : ni IP ni identifiant de personne dans les scans. Conservation : 13 mois, puis suppression automatique chaque nuit.

---

## Installer le projet en local

Prérequis : Node.js 20+, un projet Supabase.

```bash
git clone https://github.com/Idir1615/insidy-nfc.git
cd insidy-nfc
npm install
cp .env.example .env.local   # puis remplir les valeurs
npm run dev                   # http://localhost:3000
```

### Variables d'environnement (`.env.local`)

| Variable | Où la trouver | Secret ? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → Data API | Non |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API Keys (Publishable key) | Non (protégée par la RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys (Secret key) | **Oui**, serveur et scripts uniquement |

### Réglages Supabase Auth

Authentication → URL Configuration :
- **Site URL** : `https://insidy-nfc.vercel.app`
- **Redirect URLs** : `https://insidy-nfc.vercel.app/**`

### Lancer les tests

```bash
npm test          # tests rapides (≈ 3 s) : redirection, validations, statistiques, sécurité de la base
npm run test:e2e  # tests de bout en bout sur le site en ligne (lecture seule), ou E2E_BASE_URL=http://localhost:3000
```

### Surveillance

- `/sante` : vérifie la base et la fonction de redirection (200 = tout va bien).
- `.github/workflows/surveillance.yml` : GitHub vérifie le site toutes les 30 minutes et envoie un email en cas d'échec. Cette activité évite aussi la mise en pause du projet Supabase gratuit.

### Préparer des cartes vierges (admin)

```bash
node --env-file=.env.local scripts/create-cards.mjs 10
```

Affiche pour chaque carte son code et les adresses NFC et QR. Les codes évitent les caractères ambigus (0/O, 1/l/I).

### Écrire une carte NFC

Cartes utilisées : NTAG215, application **NFC Tools**.
1. Écrire → Ajouter un enregistrement → **URL / URI** (pas « Texte »).
2. Coller l'adresse complète en `https://`.
3. Écrire, puis poser la carte au dos du téléphone.
4. **Ne pas cocher « Protéger en écriture »** pour l'instant : décision en attente (voir [`docs/decisions/verrouillage-cartes-nfc.md`](docs/decisions/verrouillage-cartes-nfc.md)).

---

## Structure du code

```
app/
  n/[code]/route.ts          Redirection NFC
  q/[code]/route.ts          Redirection QR
  carte-indisponible/        Page « carte indisponible »
  connexion/  inscription/   Authentification (+ actions serveur)
  auth/confirm/route.ts      Lien de confirmation reçu par email
  tableau-de-bord/           Espace commerçant (+ actions serveur)
components/                  Formulaires, fiches cartes, statistiques, menu, squelettes
lib/stats.ts                 Calculs des statistiques (testés)
lib/session.ts               Utilisateur et entreprise de la requête
lib/
  scan.ts                    Logique commune de redirection
  validation.ts              Validations côté serveur
  supabase/server.ts         Client Supabase avec la session de l'utilisateur
proxy.ts                     Protection de l'espace commerçant
scripts/create-cards.mjs     Création de cartes vierges (admin)
tests/                       Tests automatiques (Vitest)
supabase/migrations/         Schéma SQL, dans l'ordre
docs/contexte.md             Contexte complet du projet et passation
docs/design-system.md        Charte graphique Insidy
```

---

## Charte graphique

Reprise d'Insidy (voir `docs/design-system.md`) :
- **Polices** : Queens pour les titres (mot clé en italique orange), Suisse Intl pour le reste.
- **Couleurs** : fond crème `#f6f1eb`, accent orange `#ef8949`, lilas `#cac8f6`, texte `#1a1814`.

---

## Historique du travail (20/11/2026)

1. Création du projet Next.js et des règles (`CLAUDE.md`), dépôt GitHub.
2. Projet Supabase dédié et schéma de base de données avec isolation par entreprise.
3. Redirection `/n/` et `/q/` avec enregistrement des scans, testée en local.
4. Mise en ligne sur Vercel.
5. Charte graphique Insidy.
6. **Test réel réussi** avec une carte NFC NTAG215 : carte → scan enregistré → Google.
7. Inscription, connexion, création d'entreprise.
8. Boutiques et activation des cartes, désactivation / réactivation, sécurisation des modifications.
9. Statistiques de scans.
10. Modification des boutiques et renommage des cartes.
11. Page d'accueil commerciale (première version, à valider avec Thibault).

**23/11/2026**

12. Téléchargement des QR codes (PNG / SVG).
13. Mot de passe oublié.
14. Suppression automatique des scans de plus de 13 mois (RGPD).
15. Retrait d'une carte.
16. Tests automatiques (41 tests).
17. Page 404 aux couleurs d'Insidy.
18. Liste fermée des liens Google acceptés (correction de 2 failles de redirection).
19. Statistiques enrichies, fiches cartes, navigation en 5 pages, filtres, pagination, chargement et erreurs.

---

## Reste à faire

### Finitions avant de vrais clients
- [x] Générer et télécharger les QR codes depuis le tableau de bord
- [x] Mot de passe oublié
- [x] Purge automatique des scans de plus de 13 mois (RGPD)
- [x] Page d'accueil commerciale, première version, sans prix (tarifs, textes et email de contact à valider)
- [x] Mentions légales, confidentialité, conditions générales (brouillons, zones [À COMPLÉTER] à remplir)
- [x] Export des données et suppression du compte (RGPD)
- [ ] Gérer la suppression d'un compte (détacher les cartes avant de supprimer l'entreprise)

### Après le MVP
- [ ] **Google Business Profile** (OAuth 2.0) : note moyenne, nombre d'avis, commentaires, réponses (suggérées par IA). Demander l'accès à l'API tôt, Google peut mettre plusieurs semaines.
- [ ] **Multi-boutique** pour les enseignes : siège → régions → boutiques, rôles, tableau de bord consolidé.
- [ ] Alertes (nouvel avis négatif…), **Stripe** et abonnements.

### À valider avec Thibault
- [ ] **Lisibilité des couleurs** (orange des titres, gris secondaire) : voir [`docs/decisions/accessibilite-couleurs.md`](docs/decisions/accessibilite-couleurs.md)
- [ ] **Intégration Google Places** : développée en mode gratuit, **il manque le compte Google Cloud et la clé** — voir [`docs/decisions/integration-google-places.md`](docs/decisions/integration-google-places.md) — nécessite un projet Google Cloud avec facturation
- [ ] **Checklist avant de vendre** (légal, paiement, hébergement, domaine, emails) : voir [`docs/decisions/checklist-lancement-commercial.md`](docs/decisions/checklist-lancement-commercial.md)
- [x] **Destinations vers le site de l'entreprise** : développé (offre commerciale à trancher) — voir [`docs/decisions/destinations-sites-entreprise.md`](docs/decisions/destinations-sites-entreprise.md)
- [ ] **Verrouillage des cartes NFC** et **domaine définitif** des cartes : voir [`docs/decisions/verrouillage-cartes-nfc.md`](docs/decisions/verrouillage-cartes-nfc.md)
- [ ] La stack (Next.js + Supabase + Vercel)
- [ ] L'hébergement : le plan Vercel gratuit est interdit en usage commercial (Pro ou compte de Thibault)
- [ ] La licence des polices Queens / Suisse Intl pour ce site
- [ ] Le transfert du dépôt vers l'organisation GitHub `vendome-house`
- [ ] Un compte Google Cloud pour l'API Google Business

---

## Règles de contribution

- Noms techniques **en anglais** (tables, colonnes, variables, fichiers) ; textes visibles et adresses **en français**.
- Jamais de `git add -A` ni de `git add .` : ajouter les fichiers par leur nom.
- Messages de commit en français. Jamais de force push.
- Toute nouvelle table : RLS activée dès sa création.
