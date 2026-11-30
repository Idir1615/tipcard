# Transférer Insidy NFC sur les comptes de Thibault

Guide pas à pas pour que le projet passe des comptes d'Idir à ceux d'Insidy. **Aucune ligne de code à modifier.**
Durée totale : environ 1 h. Faire les étapes **dans l'ordre**.

> ⚠️ **Le piège n° 1 : le domaine des cartes.** L'adresse écrite dans chaque puce NFC et chaque QR code contient le domaine du site (aujourd'hui `insidy-nfc.vercel.app`). Si ce domaine cesse de fonctionner, **toutes les cartes déjà imprimées ne marchent plus**.
> Donc : choisir le domaine définitif (ex. `nfc.insidy.com`) **avant** d'imprimer des cartes pour de vrais clients, et ne jamais supprimer l'ancien domaine tant que des cartes l'utilisent.

## Ce qu'il y a à transférer

| Service | Rôle | Compte actuel |
|---|---|---|
| GitHub | le code | `Idir1615/insidy-nfc` (privé) |
| Supabase | base de données, comptes, emails | organisation « Insidy NFC », projet `insidy-nfc` (offre gratuite) |
| Vercel | héberge le site | compte d'Idir, `insidy-nfc.vercel.app` |
| Brevo | envoi des emails (SMTP) | compte `insidy.nfc@gmail.com` |
| Google Cloud | recherche Google Places, carte Maps | projet « Insidy NFC » |

## 1. GitHub (2 min)

1. Idir : dépôt → **Settings** → en bas, **Transfer ownership** → organisation `vendome-house`.
2. GitHub redirige automatiquement l'ancienne adresse vers la nouvelle.
3. La surveillance (`.github/workflows/surveillance.yml`) suit le dépôt : les alertes iront aux administrateurs de `vendome-house`.

## 2. Supabase (5 min)

Supabase sait **transférer un projet entier** d'une organisation à une autre. Données, comptes utilisateurs, réglages SMTP et modèles d'email sont conservés, et les clés ne changent pas.

1. Thibault invite Idir dans son organisation Supabase, ou Idir invite Thibault comme **Owner** de l'organisation « Insidy NFC ».
2. Projet → **Project Settings → General → Transfer project** → choisir l'organisation de Thibault.
3. Plus simple encore : garder l'organisation « Insidy NFC » et y mettre Thibault Owner. Rien d'autre à faire.

Si un jour il faut **recréer la base ailleurs** : exécuter les fichiers `supabase/migrations/0001` → `0017` dans l'ordre (SQL Editor), puis ajouter l'admin Insidy (voir § 7).

## 3. Vercel (15 min)

Option recommandée : **transférer le projet**, qui garde `insidy-nfc.vercel.app`, donc les cartes déjà écrites continuent de marcher.

1. Idir : projet Vercel → **Settings → General → Transfer Project** → équipe Vercel de Thibault (celle de DecoFlow).
2. Vérifier dans **Settings → Git** que le projet est relié au dépôt transféré (`vendome-house/insidy-nfc`). Sinon, le reconnecter.
3. Vérifier les **variables d'environnement** (Settings → Environment Variables). Elles suivent le transfert. Liste complète dans `.env.example` :

| Variable | Où la trouver | Secrète ? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | non |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | idem | non (protégée par la RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | idem | **OUI**, jamais côté navigateur |
| `NEXT_PUBLIC_SITE_URL` | l'adresse du site, ex. `https://nfc.insidy.com` | non |
| `NEXT_PUBLIC_CONTACT_EMAIL` | ex. `contact@insidy.com` | non |
| `GOOGLE_PLACES_API_KEY` | Google Cloud (§ 5) | **OUI** |
| `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY` | Google Cloud (§ 5), facultatif | non |

Alternative : réimporter le dépôt dans un nouveau projet Vercel et recopier les variables. Mais dans ce cas l'adresse `insidy-nfc.vercel.app` est perdue (voir le piège n° 1).

## 4. Domaine `nfc.insidy.com` (10 min + délai DNS)

1. Vercel → projet → **Settings → Domains → Add** → `nfc.insidy.com`.
2. Chez le registraire d'`insidy.com` : ajouter l'enregistrement **CNAME** que Vercel affiche.
3. Vercel : changer `NEXT_PUBLIC_SITE_URL` en `https://nfc.insidy.com`, puis **Redeploy**.
4. **Supabase → Authentication → URL Configuration** :
   - **Site URL** : `https://nfc.insidy.com`
   - **Redirect URLs** : ajouter `https://nfc.insidy.com/**`. Garder l'ancienne adresse tant que des cartes l'utilisent.
   Sans ce point, les liens des emails (activation, mot de passe oublié) renvoient vers l'ancienne adresse.
5. Dans `.github/workflows/surveillance.yml` : remplacer `SITE: https://insidy-nfc.vercel.app` par la nouvelle adresse (commit).
6. Garder `insidy-nfc.vercel.app` actif : les cartes déjà écrites l'utilisent.

## 5. Google Cloud (2 min)

1. Console Google Cloud → projet « Insidy NFC » → **IAM** → ajouter le compte Google de Thibault avec le rôle **Propriétaire**.
2. **Facturation** : l'usage reste sous les seuils gratuits (plafonds codés dans la base, migration 0013). Le compte de facturation peut être celui d'Insidy.
3. Si le domaine change : mettre à jour la restriction de domaine de la clé Maps Embed (si elle est utilisée).

## 6. Emails (Brevo, 10 min)

État actuel : SMTP Brevo gratuit, expéditeur `insidy.nfc@gmail.com`. Il marche, mais les mails arrivent parfois dans les spams.

1. Donner à Thibault l'accès au compte Brevo (Paramètres → Utilisateurs), ou lui transmettre le compte `insidy.nfc@gmail.com`.
2. **Recommandé** : Brevo → Paramètres → **Expéditeurs, domaines** → **Ajouter un domaine** `insidy.com` → copier les enregistrements DNS (DKIM, DMARC) chez le registraire.
3. Créer l'expéditeur `contact@insidy.com`, puis Supabase → Authentication → Emails → SMTP Settings → **Sender email** = `contact@insidy.com`.
4. Si une nouvelle clé SMTP est créée, la coller dans Supabase (champ Password) et supprimer l'ancienne dans Brevo.

Les modèles d'email en français sont déjà dans Supabase. Copie de secours : `supabase/email-templates/`.

## 7. Accès admin pour Thibault (1 min)

L'espace `/admin` (toutes les entreprises, lots de cartes, validation des sites) n'est visible que pour les super admins.
Thibault crée son compte sur le site, puis dans Supabase → SQL Editor :

```sql
insert into platform_admins (user_id) select id from auth.users where email = '<email de Thibault>';
```

## 8. Vérifications finales

- [ ] `https://<domaine>/sante` répond `ok`
- [ ] Une carte de test redirige bien (NFC et QR)
- [ ] Inscription et mot de passe oublié : l'email arrive, en français, et le lien renvoie vers le bon domaine
- [ ] `/admin` accessible à Thibault
- [ ] Surveillance GitHub au vert (onglet **Actions** du dépôt)
- [ ] Retirer les accès d'Idir s'il ne travaille plus sur le projet (GitHub, Supabase, Vercel, Brevo, Google Cloud)

## À lire ensuite

- `README.md` : fonctionnement, rôles, tests, migrations
- `docs/contexte.md` : historique et décisions
- `docs/decisions/checklist-lancement-commercial.md` : ce qu'il reste à faire avant de vendre (CGV, prix, mentions légales)
