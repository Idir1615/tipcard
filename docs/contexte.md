# Contexte du projet — SaaS de cartes NFC pour avis Google

> Passation écrite le 20/11/2026, à la fin de la session Visuels IA (repo `insidy-ambiance`). À lire en entier avant toute action.

## Qui et quoi

- **Idir**, étudiant en Bachelor 3 informatique, en stage chez Insidy avec son tuteur **Thibault**. Il appelle l'assistant « Glade ».
- Visuels IA est terminé pour Idir. Ce projet est sa nouvelle mission.
- La consigne de Thibault : **faire le projet, le plus vite possible**. Pas de planning imposé. Idir a le droit d'utiliser l'IA à 100 %.
- **Méthode** : l'assistant code ; Idir pilote et valide. À chaque étape, expliquer en bref **ce qui a été fait et pourquoi**, pour qu'Idir sache le présenter à Thibault. Proposer l'approche avant les gros choix. Ne pas supposer qu'Idir a lancé une commande ou créé un fichier s'il ne l'a pas confirmé. Réponses courtes, en français.

## Le produit

Un SaaS vendu avec des cartes NFC et des QR codes « Laissez-nous un avis Google ». La valeur est dans la plateforme, pas dans la carte.

**Principe** (comme Bitly, spécialisé avis) :

```
Carte NFC / QR  →  https://go.<domaine>/n/<code>  (NFC)  ou  /q/<code>  (QR)
                →  serveur : trouve la carte, enregistre le scan
                →  redirection HTTP 302 immédiate vers la page « Donner un avis » de Google
```

- La puce ne contient **jamais** l'adresse Google. Elle contient l'adresse du SaaS. Ainsi, on peut changer la destination, désactiver une carte et compter les scans sans reprogrammer la carte.
- **Aucune page intermédiaire** : le client doit arriver sur Google tout de suite. La route doit être quasi instantanée.
- **Une adresse par carte**, pas par boutique. Chaque carte a un nom (« Comptoir », « Terrasse », « Table 1 »…) pour comparer leurs performances.
- Code public **imprévisible** (aléatoire, pas NFC-001, NFC-002…), pour qu'on ne devine pas les cartes des autres.
- Statuts d'une carte : **en attente d'activation**, **active**, **désactivée**. Les cartes sont préparées d'avance ; le commerçant les active depuis son espace et les rattache à sa boutique.

## Règles non négociables

- **Respect de Google** : jamais de « Êtes-vous satisfait ? » avant Google (filtrer les avis négatifs est interdit). C'est toujours « Tap → Google ».
- **Tracking honnête** : un scan n'est **jamais** présenté comme un avis. On distingue les scans NFC, les scans QR, les redirections et les avis récupérés depuis Google. Un taux scan → avis est toujours « estimé ».
- **Sécurité** : isolation stricte entre entreprises clientes (RLS Supabase), clés uniquement dans `.env.local` (jamais dans le code, un commit ou le chat), aucune clé secrète en `NEXT_PUBLIC_`, toute entrée validée côté serveur, tokens OAuth Google protégés. Penser au RGPD (durée de conservation des scans).
- **Noms techniques en anglais** (règle de Thibault pour tous ses projets) : tables, colonnes, variables, fichiers. Textes visibles et adresses en français.
- Jamais de `git add -A` ni `git add .` ; messages de commit en français ; jamais de force push.

## Les cartes physiques

- Idir en a déjà : cartes « Review us on Google », puce **NTAG215**, **écriture possible**. Elles conviennent.
- Écriture avec l'application **NFC Tools** : enregistrement de type **URL / URI** (pas « Texte »), adresse en `https://`.
- **Ne jamais verrouiller une carte** (« Protéger en écriture ») : on ne pourrait plus y mettre l'adresse du SaaS.
- Le 20/11, Idir a écrit un lien sur une carte mais n'arrivait pas à la scanner ; diagnostic en cours (type d'enregistrement, `https://`, position du téléphone). Une adresse `localhost` ou `192.168…` ne peut pas s'ouvrir depuis un téléphone : le vrai test demande l'application en ligne (Vercel).

## Stack (proposée, à faire confirmer par Thibault en une phrase)

**Next.js + TypeScript + Supabase (PostgreSQL, Auth, RLS) + Tailwind + Vercel**, la même que DecoFlow, la plateforme de Thibault en production. Raisons : Thibault sait la maintenir et l'héberger ; Idir la connaît par Visuels IA ; la RLS de Supabase gère l'isolation entre clients. Laravel + MySQL (autre piste du brief) obligerait à maintenir une deuxième stack sans rien apporter ici. Graphiques : Recharts ou équivalent, à choisir au moment du tableau de bord.

Projet créé le 20/11 avec `create-next-app@16.4.6` (Next 16.4.6, React 19.3.0, Tailwind 4, TypeScript, App Router, pas de `src/`). Aucun commit encore. Le fichier `AGENTS.md` généré par Next.js rappelle de lire `node_modules/next/dist/docs/` avant d'écrire du code : cette version a des changements par rapport aux connaissances habituelles.

## MVP (à construire dans cet ordre)

1. **Base de données** : organisations, boutiques, cartes, scans, avec l'isolation par organisation dès le départ (le multi-boutique viendra sans tout refaire).
2. **Redirection** `/n/[code]` et `/q/[code]` : trouver la carte → enregistrer le scan (carte, date, NFC ou QR, type d'appareil si disponible) → 302 vers l'adresse Google. Carte désactivée ou inconnue : page simple, sans erreur technique.
3. **Tableau de bord avec connexion** : boutiques ; cartes (nom, statut, adresse Google, activation) ; statistiques (scans totaux, par carte, par boutique, par jour/semaine/mois, NFC vs QR).
4. **Mise en ligne sur Vercel**, puis test réel avec une carte.

## Après le MVP

- **Google Business Profile** (OAuth 2.0) : relier la fiche Google, récupérer note moyenne, nombre d'avis, commentaires, réponses ; synchronisation ; répondre aux avis (réponses suggérées par IA). **Risque principal** : Google doit accepter l'accès à l'API, ce qui peut prendre des semaines. Faire la demande tôt. Docs : https://developers.google.com/my-business (prérequis, OAuth, données des avis).
- **Multi-boutique** pour les enseignes (exemple du brief : Nicolas, siège → régions → boutiques) : rôles directeur général / directeur régional / responsable boutique, tableau de bord consolidé, comparaison des boutiques.
- Alertes (nouvel avis 2★…), Stripe et abonnements. Idée de prix évoquée : 29 € la carte + 9,90 €/mois ; offre Pro à 29 €/mois avec Google, analyse des avis et réponses IA.

## Ébauche de données (non définitive)

- `organizations` (id, name, created_at)
- `regions` (id, organization_id, name) — pour le multi-boutique, plus tard
- `stores` (id, organization_id, region_id facultatif, name, google_review_url, google_location_id plus tard)
- `cards` (id, store_id facultatif tant que non activée, code public unique, name, status, created_at)
- `scan_events` (id, card_id, created_at, source `nfc` | `qr`, device_type)
- `google_reviews`, `google_accounts`, `subscriptions` : plus tard
- Utilisateurs : Supabase Auth + table de membres (utilisateur ↔ organisation, rôle)

## À faire au démarrage de la nouvelle session

1. Écrire le fichier de règles du projet (`CLAUDE.md`) à partir de ce document, avec Idir.
2. Créer le dépôt GitHub (compte d'Idir ou organisation `vendome-house` de Thibault : à demander) et faire le premier commit.
3. Idir crée un **nouveau projet Supabase** (jamais la base de Visuels IA ni celle de DecoFlow). Préparer `.env.example` (noms sans valeurs) ; Idir colle lui-même les clés dans `.env.local`.
4. Proposer le schéma SQL du MVP, le faire valider, puis coder la redirection.

## État au 20/11/2026 (fin de session) — MVP terminé

- **En ligne** : https://insidy-nfc.vercel.app (Vercel Hobby, compte d'Idir ; déploiement auto à chaque push sur `main`). Plan Hobby = non commercial : passer en Pro ou sur le compte de Thibault avant de vendre.
- **GitHub** : `Idir1615/insidy-nfc` (privé), à transférer vers `vendome-house` plus tard.
- **Supabase** : organisation « Insidy NFC » d'Idir, projet `insidy-nfc` (l'organisation de Thibault avait atteint la limite de 2 projets gratuits). Migrations 0001 à 0004 exécutées à la main dans le SQL Editor. Auth : Site URL et Redirect URL réglées sur le domaine Vercel.
- **Fait et testé** : redirection `/n/[code]` et `/q/[code]` (302, ~0,1 s) ; inscription / connexion avec confirmation email ; création d'entreprise ; boutiques ; activation de carte par code ; désactivation / réactivation ; statistiques de scans (7 j / 30 j / 12 mois, par carte, par boutique, NFC/QR, iOS/Android). Test réel réussi avec une carte NTAG215 écrite via NFC Tools.
- **Cartes vierges** : `node --env-file=.env.local scripts/create-cards.mjs <nombre>` (admin, clé secrète).
- **Données de démo** : organisation « Démo Insidy » + carte `u7XmDcqmGW` (créées à la main) ; entreprise « Marinade » / boutique « MB DESIGN » / carte « Comptoir » `QXopA58jdZ` (compte d'Idir).
- **Charte** : reprise d'Insidy Ambiance (`docs/design-system.md`). Polices Queens / Suisse Intl sous licence : faire confirmer par Thibault.
- **À noter** : supprimer une organisation qui a des cartes actives échoue (contrainte `cards_check`) : il faudra détacher les cartes d'abord (futur « supprimer mon compte »). Purge des scans à 13 mois pas encore en place.

### Pistes suivantes (mises à jour le 23/11)
1. Demander tôt l'accès à l'API Google Business Profile (compte Google Cloud : voir avec Thibault).
2. ~~QR codes~~, ~~modifier une boutique / renommer une carte~~, ~~purge RGPD~~ : faits.
3. Mentions légales et CGV (contenu à valider).
4. Suppression de compte (détacher les cartes avant de supprimer l'entreprise).

## État au 23/11/2026

- Ajouts sans besoin de validation de Thibault : QR codes (PNG/SVG, `/q/`), mot de passe oublié, purge des scans > 13 mois (pg_cron, migration 0005), retrait d'une carte (migration 0006), tests Vitest (`npm test`, 41 tests), page 404.
- Migrations 0001 à 0006 toutes exécutées dans Supabase (0005 et 0006 vérifiées le 23/11).
- Prix retirés de la page d'accueil à la demande d'Idir, en attendant la validation de Thibault (section récupérable dans l'historique Git, commit `af3d4f6`).
- `@types/node` passé en ^24 (exigé par Vitest, Node local = 24).
- En attente de Thibault : prix, textes commerciaux, email de contact, mentions légales / CGV, plan Vercel, API Google, transfert `vendome-house`, licence des polices.
- Décision ouverte : verrouillage des cartes NFC (réinscriptible / mot de passe / définitif) et domaine définitif. Note pour Thibault : `docs/decisions/verrouillage-cartes-nfc.md`. En attendant, aucune carte verrouillée.
- 23/11 (suite) : liste fermée des liens Google (migration 0007, à vérifier), statistiques enrichies (`lib/stats.ts`), fiches cartes, navigation en 5 pages (`app/tableau-de-bord/{boutiques,cartes,statistiques,parametres}`), filtres et pagination des cartes, squelettes, messages de confirmation, page d'erreur (`error.tsx`, prop `retry` en Next 16). Reportés : onglets Avis Google et Facturation (attente Thibault), QR avec logo (nécessite l'envoi de fichiers).
- Idée ouverte (23/11) : rediriger aussi vers le site de l'entreprise, pas seulement les avis Google. Rien n'est codé ; proposition (domaines validés par un admin, destination par carte) dans `docs/decisions/destinations-sites-entreprise.md`. La liste fermée des liens Google reste la règle tant que Thibault n'a pas tranché.
- Espace admin `/admin` (étape 1 faite : vue globale, lots de cartes, export CSV, journal) ; migration 0008 + ajout manuel de l'admin dans `platform_admins` (voir fin du fichier 0008). Étapes suivantes : détail entreprises, utilisateurs, paramètres du site, page du journal.
- 23/11 (audit) : tests, types, lint et `npm audit` OK. Corrigé : `/admin` renvoyait 200 avec l'en-tête admin visible → vraie 404 via le proxy ; en-têtes de sécurité HTTP ajoutés (`next.config.ts`). Ajouté : export des données / suppression du compte (migration 0009, à exécuter), pages légales en brouillon, checklist de lancement (`docs/decisions/checklist-lancement-commercial.md`). Reste faisable sans Thibault : inviter un collègue, étapes 2+ de l'admin (entreprises, utilisateurs, paramètres du site, journal).
- 23/11 : admin étape 2 faite (entreprises, utilisateurs, paramètres du site via `site_settings` + cache `site-settings`, journal) ; migration 0010 à exécuter. Bouton « Admin » dans l'en-tête commerçant pour les admins.
- 23/11 : temps réel des scans (migration 0011) ; destinations « site de l'entreprise » développées à la demande d'Idir (migration 0012) : `organization_domains` validés par un admin (`/admin/domaines`), destination par carte (`set_card_destination`), revérification à chaque scan dans `record_scan`, stats « Redirections » Google / site. Règle CLAUDE.md mise à jour (« Tap → destination »). La page d'accueil parle encore surtout d'avis Google : textes à revoir avec Thibault.
- 23/11 : Google Places (New) développé en mode gratuit (migration 0013, `lib/google-places.ts`, routes `/tableau-de-bord/boutiques/google/*`, quota `consume_google_quota` sous les seuils gratuits). Inactif tant que `GOOGLE_PLACES_API_KEY` est vide. Seul le Place ID est stocké (règles Google). Mise en service : fin de `docs/decisions/integration-google-places.md`.
- 23/11 : connexion avec Google (Supabase OAuth, gratuit) codée ; à activer selon `docs/connexion-google.md` (client OAuth Google + provider Google dans Supabase).
- 23/11 : connexion avec Google activée et testée par Idir (projet Google Cloud « Insidy NFC »). Vérifier si l'appli Google est publiée ou en mode Test (utilisateurs tests).
- 23/11 : bouton « Continuer avec Google » retiré à la demande d'Idir (code récupérable au commit 6410f67 ; Google Cloud et provider Supabase toujours configurés).
- 23/11 : carte Google Maps de la boutique à droite de chaque carte (page Mes cartes), gratuite : `lib/maps.ts`, `components/StoreMapPanel.tsx`, adresse saisie par le commerçant (migration 0014). Embed sans clé par défaut ; `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY` (Maps Embed API, gratuite) pour la version officielle. Rendu à vérifier dans un vrai navigateur.
- 27/11 : guide de démarrage (vue d'ensemble) ; équipe et invitations (migration 0015 à exécuter) : lien `/invitation/<jeton>` créé par un propriétaire, empreinte SHA-256 en base, 7 jours, usage unique, même email ; retour automatique sur l'invitation après connexion/inscription (`?suite=`, liste fermée `isSafeNextPath`).
- 27/11 : mode bêta pour un pilote gratuit (migration 0016 à exécuter) : réglage public `beta_mode`, code d'accès à l'inscription dans `private_settings` (lu côté serveur uniquement, comparaison à temps constant, invitations dispensées), table `feedback` + page admin « Retours des testeurs ».
- 27/11 : emails Supabase en français (`supabase/email-templates/`, à coller dans Supabase) ; surveillance `/sante` + GitHub Actions toutes les 30 min ; tests de bout en bout `npm run test:e2e` ; accessibilité : texte noir sur les boutons orange, champs 16 px sur téléphone, décisions de palette dans `docs/decisions/accessibilite-couleurs.md`. Migration 0016 encore à exécuter.
- 27/11 : emails — Supabase exige un SMTP personnalisé pour modifier les modèles. Compte Gmail dédié créé : insidy.nfc@gmail.com (option pilote). Reste à faire : validation en deux étapes + mot de passe d'application sur ce compte, puis Supabase → Authentication → Emails → Set up SMTP (smtp.gmail.com, port 587) et coller les modèles de `supabase/email-templates/`. Migration 0016 (mode bêta) encore à exécuter. Option définitive : Brevo / Resend avec le domaine d'Insidy.
- 27/11 : rôles par magasin (migration 0017 à exécuter) décidés avec Idir : owner = admin d'organisation, manager = responsable d'une seule boutique (`organization_members.store_id`), collaborator = cartes attribuées (`cards.assigned_user_id`), lecture seule ; invitations par admin (tous rôles) ou responsable (collaborateurs de sa boutique) ; RLS réécrite (stores, cards, scan_events, domains, invitations, renommage d'entreprise réservé à l'admin) ; stats « par collaborateur ». Les anciens « gestionnaires » deviennent responsables sans boutique (à attribuer dans Paramètres → Équipe). Repli dans le code tant que 0017 n'est pas exécutée, SAUF la création d'invitation (nouvelle signature).
- 30/11 : emails configurés par Idir — SMTP **Brevo** (offre gratuite, 300 emails/jour) branché dans Supabase (Authentication → Emails → SMTP Settings : `smtp-relay.brevo.com`, port 587, expéditeur « Insidy NFC » `insidy.nfc@gmail.com`, clé SMTP « supabase-insidy-nfc » sans expiration, stockée uniquement dans Supabase). Les 4 modèles français sont collés (Confirm sign up, Magic link, Change email, Reset password). Test d'inscription / mot de passe oublié à confirmer. Limite connue : expéditeur Gmail → risque de spams ; solution = authentifier le domaine `insidy.com` dans Brevo et passer à `contact@insidy.com`.
- 30/11 : **questions pour Thibault** (vendre sans frais fixes) : 1) héberger Insidy NFC sur son compte Vercel payant (DecoFlow) ; 2) créer le sous-domaine `nfc.insidy.com` ; 3) utiliser `contact@insidy.com` comme expéditeur Brevo (ajouter les enregistrements DNS donnés par Brevo). Seul coût restant : les cartes, refacturées au client. Migration 0017 : exécution non confirmée.
- 30/11 : guide de transfert vers les comptes de Thibault : `docs/transfert-thibault.md` (GitHub, Supabase, Vercel, domaine, Google Cloud, Brevo, admin). Point critique : le domaine est inscrit dans les puces → le fixer avant d'imprimer des cartes clients.
- 30/11 : améliorations demandées par Idir : (1) section « Vos avis Google » dans Statistiques, note et nombre d'avis en direct au clic. **Pas d'historique** : les règles Google interdisent de stocker note et nombre d'avis ; l'évolution des avis demandera Google Business Profile API (connexion du propriétaire, accès à demander à Google). (2) Page démo publique `/demo` (données fictives, `lib/demo-data.ts`). (3) Admin → Entreprises : suivi des clients (scans 30 j, dernier scan, « À relancer »). (4) QR code avec logo (envoyé au téléchargement, jamais stocké ; PNG/JPEG seulement ; `sharp`). (5) Bilan mensuel par email (migration 0018 à exécuter ; Vercel : `BREVO_API_KEY`, `EMAIL_SENDER`, `CRON_SECRET`). (6) Application installable (`app/manifest.ts`, icônes) et export PDF des statistiques (impression). **Mode sombre non fait** : il faudrait des couleurs hors palette, à décider avec Thibault.
- 30/11 (suite) : bouton « Relier à ma fiche Google » pour une boutique ajoutée à la main (`linkStoreToPlace`). Section « Vos avis Google » : sans clé Places, affiche la carte Google Maps gratuite de chaque boutique ; **la note n'apparaît pas dans la carte sans clé**, il faut cliquer « Ouvrir dans Google Maps ». **À décider avec Thibault** : créer la clé `GOOGLE_PLACES_API_KEY` (projet Google Cloud « Insidy NFC », facturation requise mais usage plafonné sous le gratuit, voir `docs/decisions/integration-google-places.md`) → note, nombre d'avis et 5 derniers avis directement dans le site. Point à vérifier : deux boutiques « MB DESIGN » visibles dans Statistiques (doublon probable du compte de test d'Idir).
- 03/12 : 4 améliorations pour le pilote. (1) **Activation en 2 clics** : scanner une carte neuve mène à `/carte-indisponible?code=…` (message client inchangé) avec un lien « Activer cette carte » → `/tableau-de-bord/cartes?activer=<code>` (code prérempli ; connexion conservée via `?suite=`, liste fermée `isSafeNextPath`). L'activation reste contrôlée par la base (connexion, rôle, statut `pending`). (2) Bouton « Répondre à mes avis sur Google ↗ » (lien vers business.google.com/reviews, sans clé ni API). (3) Bilan mensuel : liste « À vérifier : aucun scan ce mois-ci » (cartes actives sans scan). (4) Page publique `/tarifs` : offre pilote 0 € pendant 1 mois + abonnement « sur devis » (**prix à fixer avec Thibault**, aucun prix inventé). Tests : lancer `npm test` depuis `C:\…` (lettre de lecteur en majuscule) ; avec `c:\…` Vitest échoue sur tous les fichiers.
- 07/12 : relier une carte plus simplement (migration 0019 à exécuter). Code court imprimé (6 caractères sans ambiguïté, « K7M-4PX ») en plus du code secret de la puce ; lots « pour un client » créés dans l'admin déjà rattachés à l'entreprise → section « cartes à installer » dans Mes cartes, sans code à taper ; 10 essais ratés par heure maximum (`card_link_attempts`). Vocabulaire : « Relier » au lieu d'« Activer » (Thibault). Admin : bloquer / supprimer un compte, supprimer une entreprise (cartes remises en stock d'abord : contrainte « carte active = entreprise »).
