# Décision à prendre : rediriger les cartes vers le site de l'entreprise

> **Statut : développé le 23/11/2026 à la demande d'Idir** (migration 0012), selon la proposition ci-dessous : destination par carte, domaines validés par un admin. Les questions en fin de note restent à trancher avec Thibault (offre commerciale, vérification DNS).

## Le besoin

Aujourd'hui, une carte envoie toujours vers la page « Écrire un avis » Google de la boutique.
Idée : permettre aussi d'envoyer vers **le site de l'entreprise** (accueil, menu, réservation, catalogue…).

## Le risque

Nous avons volontairement fermé la porte aux liens arbitraires (2 failles corrigées le 23/11).
Si un commerçant peut saisir **n'importe quelle adresse** :

- notre domaine redevient un **relais vers des sites frauduleux** (un compte créé par un pirate ferait scanner « Insidy NFC » → phishing) ;
- les filtres anti-spam (Google Safe Browsing, navigateurs, messageries) peuvent **bloquer tout notre domaine**, donc **toutes les cartes de tous les clients**.

## Proposition : deux types de destination

| Type | Liens acceptés | Validation |
|---|---|---|
| **Avis Google** (actuel) | Liste fermée des 3 formats de lien d'avis Google | Automatique |
| **Site de l'entreprise** (nouveau) | Toute page en `https` **d'un domaine déclaré par l'entreprise** | Domaine **validé une fois par un admin** dans `/admin` (plus tard : vérification DNS automatique) |

Fonctionnement :

1. Le commerçant déclare son site (ex. : `mbdesign.fr`).
2. Un admin Insidy vérifie qu'il s'agit bien du site de l'entreprise et le valide (action enregistrée dans le journal admin).
3. Le commerçant peut alors faire pointer une carte vers n'importe quelle page de ce domaine.

Protections conservées : `https` uniquement, pas d'adresse IP, pas de redirecteur (`google.com/url`, raccourcisseurs…), contrôle juste avant chaque redirection, possibilité pour l'admin de révoquer un domaine (toutes les cartes concernées affichent alors « carte indisponible »).

## Impacts

- **Où se règle la destination** : aujourd'hui sur la **boutique**. Recommandation : la choisir **par carte** (ex. : carte « Avis » au comptoir, carte « Menu » sur les tables), la boutique gardant son lien Google par défaut.
- **Base de données** : table des domaines validés par entreprise ; sur les cartes, un type de destination (`google_review` / `website`) et l'adresse.
- **Statistiques** : « Redirigés vers Google » devient « Redirections », détaillées Google / site. Un scan vers le site n'est évidemment pas un avis non plus.
- **Page d'accueil** : message à élargir (aujourd'hui centré sur les avis Google).
- **Règle « Tap → Google »** : reste vraie pour les cartes « Avis » ; aucune page intermédiaire n'est ajoutée.

## Questions pour Thibault

- Valide-t-on l'idée pour le MVP ou pour plus tard ?
- Destination **par carte** (recommandé) ou par boutique ?
- Validation des domaines par un admin (simple) ou vérification DNS dès le départ ?
- Offre commerciale : inclus dans toutes les offres, ou réservé à une offre supérieure ?
