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
