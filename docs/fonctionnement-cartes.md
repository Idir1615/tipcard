# Fonctionnement d'une carte Insidy NFC, de la fabrication au scan

Fiche de référence : comment une carte est créée, activée, utilisée et gérée.

---

## 1. Ce qu'il y a dans une carte

Chaque carte a **deux codes** :
- un **code secret de 10 caractères** (ex. `QXopA58jdZ`), écrit dans la puce et le QR, imprévisible ;
- un **code court de 6 caractères** à imprimer sur la carte (ex. `K7M-4PX`), en majuscules, sans 0/O ni 1/I, pour relier la carte depuis un ordinateur.

La puce et le QR code contiennent **l'adresse de notre site + ce code**, jamais l'adresse de Google :

| Support | Adresse écrite |
|---|---|
| Puce NFC | `https://insidy-nfc.vercel.app/n/QXopA58jdZ` |
| QR code | `https://insidy-nfc.vercel.app/q/QXopA58jdZ` |

`/n/` ou `/q/` permet de compter séparément les scans NFC et les scans QR.

**Pourquoi passer par notre site :** compter les scans, changer la destination sans reprogrammer la carte, désactiver une carte perdue.

> ⚠️ Le domaine (`insidy-nfc.vercel.app`) est écrit dans chaque carte. S'il cesse de fonctionner, les cartes déjà imprimées ne marchent plus. Il faut fixer le domaine définitif **avant** d'imprimer des cartes clients.

---

## 2. Les 3 états d'une carte

| État | Signification | Ce que voit le client qui la scanne |
|---|---|---|
| **En attente** (`pending`) | Carte vierge, pas encore attribuée à un commerçant | Page « Cette carte n'est pas disponible » |
| **Active** (`active`) | Rattachée à une boutique | Redirection immédiate vers la destination |
| **Désactivée** (`disabled`) | Coupée par le commerçant ou par Insidy (carte perdue, volée…) | Page « Cette carte n'est pas disponible » |

---

## 3. Le parcours complet

### Étape 1 : Insidy fabrique un lot de cartes

1. **Admin Insidy** → `/admin/cartes` → « Créer un lot » (1 à 500 cartes, avec un nom, ex. « Commande Marinade novembre »).
2. **Pour quel client ?** Choisir l'entreprise (cas normal : les cartes arrivent directement dans son espace, « à installer ») ou « Stock » (cartes vierges sans client).
3. Les codes sont générés et enregistrés à l'état **en attente**.
3. Export CSV du lot : la liste des adresses `/n/…` et `/q/…` à envoyer à l'imprimeur, qui encode chaque puce et imprime chaque QR.
4. Chaque action est notée dans le **journal** admin.

### Étape 2 : le commerçant reçoit ses cartes et les relie à sa boutique

**0. Cartes du lot de son entreprise : aucun code.** Mes cartes → « X cartes à installer » → pour chacune : boutique + nom → « Relier la carte ».

Sinon, deux façons :

**A. Sur téléphone, en scannant la carte**
1. Le commerçant approche son téléphone de la carte neuve.
2. Page « Cette carte n'est pas disponible », avec en dessous : « Vous êtes le commerçant et cette carte est neuve ? **Relier cette carte à ma boutique** ».
3. S'il n'est pas connecté : connexion, puis retour automatique.
4. Page **Mes cartes**, code déjà rempli : il choisit la **boutique**, donne un **nom** (ex. « Comptoir », « Table 1 ») et valide.

**B. Sur ordinateur, avec le code court**
Mes cartes → « Relier une carte » → taper le code court imprimé (`K7M-4PX`, avec ou sans tiret), la boutique et le nom.

**Contrôles faits par la base de données :**
- il faut être connecté ;
- il faut être **admin de l'entreprise**, ou **responsable** de la boutique choisie ;
- la carte doit être **en attente**, vierge ou attribuée à **cette** entreprise : une carte d'un autre client ne peut pas être prise ;
- **10 essais ratés par heure** au maximum : impossible de deviner des codes au hasard ;
- le message d'erreur est le même que le code existe ou non (« Code inconnu ou carte déjà activée ») : on ne révèle pas quels codes sont valides.

### Étape 3 : un client scanne la carte

1. Le téléphone ouvre `…/n/<code>` (ou `/q/<code>`).
2. Le site retrouve la carte grâce au code, donc sa boutique et son entreprise.
3. Le scan est enregistré : date, NFC ou QR, type d'appareil (iPhone, Android, ordinateur). **Aucune donnée personnelle** du client.
4. **Redirection immédiate (302)** vers la destination. Aucune page intermédiaire, aucune question « Êtes-vous satisfait ? » (interdit par Google).

### Étape 4 : le commerçant suit et gère

- **Statistiques** : scans par carte, par boutique, par jour, NFC/QR, en temps réel, et bilan mensuel par email.
- Un scan **n'est pas un avis** : les avis Google sont affichés à part.

---

## 4. La destination d'une carte

| Destination | Détail |
|---|---|
| **Avis Google de la boutique** (par défaut) | Lien « Écrire un avis » de la fiche Google, ex. `https://search.google.com/local/writereview?placeid=…` |
| **Une page du site de l'entreprise** (menu, réservation…) | Le site doit d'abord être **validé par Insidy** (`/admin/domaines`) ; cette validation est **revérifiée à chaque scan** |

La destination se change à tout moment depuis la fiche de la carte, sans toucher à la puce.
Le lien est contrôlé 3 fois (formulaire, base, puis juste avant la redirection) : impossible de rediriger vers un site piégé.

---

## 5. Gérer une carte (fiche de la carte, page Mes cartes)

| Action | Effet | Qui peut |
|---|---|---|
| **Renommer** | Change le nom affiché (ex. « Terrasse ») | Admin de l'entreprise, responsable de la boutique |
| **Changer la destination** | Avis Google ↔ page du site | Idem |
| **Attribuer à un collaborateur** | Le serveur voit les stats de « sa » carte | Idem |
| **Désactiver / réactiver** | Coupe la carte (perdue, volée) sans la perdre | Idem |
| **Retirer** | La carte redevient **en attente**, réutilisable ailleurs ; ses réglages sont effacés | Idem |
| **QR code** | Téléchargement PNG (écran) ou SVG (imprimeur), avec ou sans logo au centre | Tous ceux qui voient la carte |

Côté Insidy (`/admin/cartes`) : rechercher n'importe quelle carte, la désactiver, la réactiver ou la retirer.

---

## 6. Qui voit quoi

| Rôle | Cartes visibles |
|---|---|
| **Super admin Insidy** | Toutes, via `/admin` |
| **Admin de l'entreprise** | Toutes les cartes de l'entreprise |
| **Responsable de magasin** | Les cartes de sa boutique |
| **Collaborateur** | Seulement la ou les cartes qui lui sont attribuées, en lecture seule |

Ces règles sont appliquées **par la base de données** (RLS Supabase), pas seulement par l'affichage.

---

## 7. Résumé en une phrase

Insidy crée les cartes pour un client, le commerçant les relie à sa boutique (sans code, ou en scannant la carte, ou avec le code court), et chaque tap d'un client est compté puis renvoyé aussitôt vers son avis Google ou son site.
