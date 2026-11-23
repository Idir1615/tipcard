# Connexion avec Google — mise en service

> **Bouton retiré du site le 23/11/2026 à la demande d'Idir.** Le projet Google Cloud et le réglage Supabase restent en place : pour le remettre, revenir au commit `6410f67` (bouton + action `signInWithGoogle`).

> Gratuite et sans limite (Supabase Auth + Google OAuth). **Aucune carte bancaire** n'est nécessaire côté Google.
> **Activée et testée le 23/11/2026** (projet Google Cloud « Insidy NFC », client « Insidy NFC Web »). Bouton « Continuer avec Google » sur `/connexion` et `/inscription`.
> Si l'application Google est restée en mode « Test », seuls les utilisateurs tests (100 max) peuvent se connecter : la publier (Audience → Publier l'application) une fois le Branding complété ou le domaine définitif choisi.
> Tant que les réglages ci-dessous ne sont pas faits, le bouton renvoie le message « La connexion avec Google n'a pas abouti ».

## 1. Google Cloud (identifiants OAuth)

1. [console.cloud.google.com](https://console.cloud.google.com) → sélecteur de projet → **Nouveau projet** « Insidy NFC » (pas besoin de facturation).
2. Menu → **Google Auth Platform** (ou « API et services → Écran de consentement OAuth ») → **Commencer** :
   - Nom de l'application : `Insidy NFC` ; email d'assistance : l'email de l'équipe.
   - Audience : **Externe**.
   - Coordonnées : l'email de l'équipe → **Créer**.
3. **Clients** → **Créer un client** → type **Application Web**, nom `Insidy NFC Web` :
   - Origines JavaScript autorisées : `https://insidy-nfc.vercel.app`
   - URI de redirection autorisés : `https://<projet>.supabase.co/auth/v1/callback`
     (adresse exacte : Supabase → Authentication → Sign In / Providers → Google, champ « Callback URL »)
   - **Créer**, puis copier l'**ID client** et le **Code secret du client**. Ne jamais les mettre dans le code ni dans le chat.
4. **Audience** → **Publier l'application** (passage en production). Sans ça, seuls les « utilisateurs de test » ajoutés à la main peuvent se connecter. Les autorisations demandées (email, nom, photo) ne nécessitent pas de vérification par Google.

## 2. Supabase

1. Authentication → **Sign In / Providers** → **Google** → activer.
2. Coller l'**ID client** et le **Code secret du client** → **Save**.
3. Authentication → URL Configuration : `https://insidy-nfc.vercel.app/**` doit déjà être dans les Redirect URLs (fait pour l'email).

## 3. Tester

1. Se déconnecter → `/connexion` → **Continuer avec Google** → choisir un compte.
2. Arrivée sur le tableau de bord. Nouveau compte : écran « Bienvenue », création de l'entreprise comme pour l'email.

## Bon à savoir

- Un compte créé par email puis connecté avec Google (même adresse) : Supabase relie les deux, c'est le même compte.
- Google confirme l'adresse email : aucun email de confirmation n'est envoyé, ce qui contourne la limite d'envoi d'emails de Supabase.
- Si un jour on passe sur un vrai domaine (`go.insidy.com`…), ajouter la nouvelle origine dans le client OAuth Google.
