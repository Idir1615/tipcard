# Avis Google complets : API Google Business Profile

*Décidé avec Idir le 11/12/2026. Objectif : afficher TOUS les avis d'un commerçant dans son espace, du plus récent au plus ancien, et lui permettre d'y répondre depuis Insidy. Gratuit (pas de facturation à l'appel), mais accès à demander à Google.*

## Pourquoi cette API et pas Places

| | Places API (clé) | Business Profile API |
|---|---|---|
| Avis | 5, choisis par Google | **tous**, du plus récent au plus ancien (50 par page) |
| Répondre aux avis | non | **oui** (4 096 octets max) |
| Coût | gratuit puis payant au-delà du quota | pas de prix à l'appel |
| Condition | carte bancaire sur Google Cloud | **accès validé par Google** + le commerçant connecte son compte Google |

## 1. Conditions de Google pour obtenir l'accès

- Gérer une **fiche Google Business Profile vérifiée et active depuis plus de 60 jours**, avec un **site web** indiqué sur la fiche. Elle peut être celle d'Insidy, ou celle d'un client que l'on gère (ex. : un commerçant du pilote qui ajoute Insidy comme gestionnaire de sa fiche).
- Un **projet Google Cloud** (« Insidy NFC », existe déjà) et un compte Google.
- L'email utilisé pour la demande doit être **propriétaire ou gestionnaire** de cette fiche.
- Une raison métier valable (voir le texte ci-dessous).
- Délai de réponse annoncé : **14 jours**.
- Pour savoir si c'est accepté : Google Cloud → APIs → quotas Business Profile. **0 requête/minute = pas encore accepté ; 300 = accepté.**

## 2. Faire la demande (à faire par Idir ou Thibault)

1. Vérifier qu'une fiche remplit les conditions (60 jours, site web). Sinon : demander à un commerçant du pilote d'ajouter le compte Google d'Insidy comme **gestionnaire** de sa fiche (Google Business Profile → Paramètres → Personnes et accès).
2. Ouvrir le formulaire de contact de l'API Google Business Profile (lien dans la page « Prerequisites » de la documentation) et choisir **« Application for Basic API Access »**.
3. Indiquer le **numéro du projet Google Cloud** « Insidy NFC » (Google Cloud → Tableau de bord du projet).
4. Utiliser le texte ci-dessous.

### Texte de la demande (anglais, à adapter)

> **Company:** Insidy (France) — Insidy NFC, a SaaS for local businesses (restaurants, shops).
>
> **Use case:** Our customers place NFC cards and QR codes in their stores. Each tap sends their customers directly to the business's Google "Write a review" page (no review gating, no filtering). Inside their Insidy dashboard, business owners connect their own Google Business Profile with OAuth so they can read the reviews of their own locations and reply to them, without leaving the app.
>
> **APIs and data:** Account Management and Business Information APIs (to let the owner pick their location) and reviews (list and reply) for locations the signed-in owner manages. We only access locations the user explicitly authorizes. We do not post reviews, do not incentivize or filter reviews, and do not resell data. Review content is displayed to the business owner only.
>
> **Volume:** pilot with fewer than 20 businesses, a few hundred requests per day at most.
>
> **Website:** https://insidy-nfc.vercel.app (definitive domain to come: nfc.insidy.com).

## 3. Préparer Google Cloud pendant l'attente

1. **APIs et services → Bibliothèque** : activer *My Business Account Management API*, *My Business Business Information API* et l'API des avis (*Google My Business API* v4 / *Business Profile Reviews API*, selon ce que la console propose).
2. **Écran de consentement OAuth** : type « Externe », nom « Insidy NFC », email de contact, logo, liens vers `/confidentialite` et `/conditions`. Scope : `https://www.googleapis.com/auth/business.manage`.
3. **Identifiants → ID client OAuth** (type « Application Web ») :
   - Origine autorisée : `https://insidy-nfc.vercel.app` (et `http://localhost:3001` pour les tests).
   - URI de redirection : `https://insidy-nfc.vercel.app/tableau-de-bord/google/retour` (et `http://localhost:3001/tableau-de-bord/google/retour`).
4. Mettre `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` et `GOOGLE_TOKEN_KEY` (clé de chiffrement, 32 octets aléatoires) dans `.env.local` et Vercel. **Jamais dans le code ni le chat.**
5. Tant que l'écran de consentement est en mode « Test », ajouter les comptes Google des testeurs (Idir, commerçant pilote) dans « Utilisateurs test ».

## 4. Ce qui sera codé (plan)

- **Migration** : table `google_connections` (une connexion par entreprise : compte Google, jeton de rafraîchissement **chiffré** AES-256-GCM avec `GOOGLE_TOKEN_KEY`, date) et `stores.google_location_name` (fiche Business Profile reliée à chaque boutique). RLS : seul l'admin de l'entreprise connecte ou déconnecte ; aucun jeton n'est jamais lisible depuis le navigateur.
- **Paramètres → « Connecter mon compte Google »** (admin de l'entreprise) → écran Google → retour sur `/tableau-de-bord/google/retour` (vérification du paramètre `state` anti-CSRF) → choix de la fiche pour chaque boutique.
- **Statistiques → « Vos avis Google »** : liste des avis (plus récents d'abord, pagination), note, et bouton **« Répondre »** (même visuel que la démo) ; modifier ou supprimer sa réponse.
- **Déconnexion** : révocation du jeton chez Google + suppression en base.
- Avis lus en direct, **non stockés** (pas de copie des avis chez Insidy).
- Tant que l'accès n'est pas validé : message clair « Bientôt disponible » au lieu d'une erreur.

Sources : [Prerequisites](https://developers.google.com/my-business/content/prereqs), [Basic setup](https://developers.google.com/my-business/content/basic-setup), [Work with review data](https://developers.google.com/my-business/content/review-data), [Implement OAuth](https://developers.google.com/my-business/content/implement-oauth), [FAQ](https://developers.google.com/my-business/content/faq).
