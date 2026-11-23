# Décision à prendre : verrouiller ou non les cartes NFC

> **Statut : à valider par Thibault.** Rédigé le 23/11/2026 par Idir.
> En attendant : on ne verrouille aucune carte.

## Le risque

Les cartes (NTAG215) sont réinscriptibles. N'importe qui avec un téléphone et une application gratuite (NFC Tools) peut, en quelques secondes, **remplacer notre lien par un lien vers un site frauduleux**, par exemple un faux formulaire Google ou du phishing. Le client du commerçant scanne la carte et arrive sur ce site, sans passer par nos serveurs.

Nos protections côté serveur (liste fermée de liens Google, contrôle avant chaque redirection) ne servent à rien dans ce cas : le pirate ne passe pas par nous, il modifie la puce elle-même.

## Ce qui rend le verrouillage possible chez nous

La carte ne contient **que notre adresse** (`https://<domaine>/n/<code>`), qui ne change jamais. La destination Google, l'activation et la désactivation se font depuis le tableau de bord, sans toucher à la carte.

👉 Une carte bien programmée n'a en principe **plus jamais besoin d'être réécrite**.

## Les options

| Option | Protection | Réutilisable ? | Risque |
|---|---|---|---|
| **A. Réinscriptible** (situation actuelle) | Aucune contre la réécriture | Oui | Une carte peut être piratée sur le comptoir |
| **B. Mot de passe d'écriture** (fonction native du NTAG215) | Bonne : réécriture impossible sans le mot de passe | Oui, avec le mot de passe | Il faut gérer et conserver le mot de passe (un par lot, ou un par carte) |
| **C. Verrouillage définitif** (« lecture seule ») | Totale | **Non, irréversible** | Une erreur d'écriture ou un **changement de domaine** rend la carte inutilisable |

## ⚠️ Le piège du domaine

Le site est aujourd'hui sur `insidy-nfc.vercel.app`. **Si on verrouille définitivement des cartes maintenant, puis qu'on passe sur un vrai domaine** (par exemple `go.insidy.com`), **toutes ces cartes seront à jeter.**

➡️ Aucun verrouillage définitif avant d'avoir choisi le **domaine final**.

## Recommandation

1. **Choisir le domaine définitif** des cartes (court et stable : `go.<domaine>`), avant toute production en série.
2. **Option B par défaut** : protéger l'écriture par mot de passe. On garde la possibilité de corriger une carte, et un passant ne peut plus la modifier.
3. **Option C seulement** pour les commandes en série, une fois le domaine fixé, et **après la procédure de contrôle** ci-dessous.

## Procédure de contrôle avant verrouillage (B ou C)

1. Écrire l'adresse (enregistrement **URL / URI**, en `https://`, domaine final).
2. **Relire** la carte avec NFC Tools : l'adresse doit être exactement celle attendue (code compris).
3. **Scanner** la carte avec un iPhone **et** un Android : arrivée directe sur la page Google de la bonne boutique.
4. Vérifier dans le tableau de bord que le scan apparaît sur **la bonne carte**.
5. Seulement ensuite : poser le mot de passe (B) ou verrouiller (C).
6. Noter dans un registre : code de la carte, date, option appliquée, personne qui a contrôlé (et, pour B, où le mot de passe est conservé, jamais dans le dépôt).

## Questions pour Thibault

- Quel **domaine définitif** pour les cartes ?
- Option **B** par défaut, **C** pour les séries : d'accord ?
- Pour B : un mot de passe **par lot** ou **par carte** ? Où le conserver (gestionnaire de mots de passe de l'équipe) ?
- Qui programme et contrôle les cartes avant envoi au client : Insidy, ou un fournisseur qui livre les cartes déjà programmées ?
