# Emails en français (Supabase Auth)

Supabase envoie les emails de connexion **en anglais par défaut**. Ces modèles les remplacent par des emails en français, aux couleurs d'Insidy.
Ils ne sont pas lus par le site : il faut les coller **à la main** dans Supabase.

> ⚠️ **Prérequis** : Supabase ne permet de modifier les emails qu'après avoir configuré un **SMTP personnalisé** (Authentication → Emails → « Set up SMTP »). Options gratuites : un compte Gmail dédié avec « mot de passe d'application » (pilote, environ 500 emails par jour), ou un service comme Brevo ou Resend une fois le domaine définitif choisi (expéditeur `contact@…`). Le SMTP supprime aussi la limite d'envoi par défaut de Supabase.

## Où les coller

Supabase → **Authentication → Emails** (ou « Email Templates ») → pour chaque modèle : remplacer le **Subject** et le **Message body** (onglet « Source » / HTML), puis **Save**.

| Modèle Supabase | Objet (Subject) à coller | Fichier |
|---|---|---|
| Confirm signup | `Activez votre compte Insidy NFC` | `confirmation-inscription.html` |
| Reset password | `Choisissez un nouveau mot de passe — Insidy NFC` | `mot-de-passe-oublie.html` |
| Change email address | `Confirmez votre nouvelle adresse — Insidy NFC` | `changement-email.html` |
| Magic link | `Votre lien de connexion — Insidy NFC` | `lien-de-connexion.html` |

Le site n'utilise pas « Invite user » (les invitations de collègues passent par un lien, sans email).

## À savoir

- `{{ .ConfirmationURL }}` est remplacé par Supabase : ne pas le modifier.
- Les emails partent toujours de l'adresse de Supabase, avec sa limite d'envoi (quelques emails par heure). Pour un expéditeur à notre nom (`contact@…`) et sans limite : configurer un SMTP personnalisé (Authentication → SMTP Settings) une fois le domaine choisi.
- Styles écrits « en ligne » : les messageries (Gmail, Outlook) ignorent les feuilles de style.
